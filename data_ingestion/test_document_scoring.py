import os
from dotenv import load_dotenv
from supabase import create_client
from sentence_transformers import SentenceTransformer

# Load environment variables
load_dotenv(dotenv_path="../.env")
SUPABASE_URL = os.getenv("VITE_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

print("Loading embedding model...")
model = SentenceTransformer("BAAI/bge-m3")

def test_document_scoring(query):
    print(f"\n--- Testing Query: '{query}' ---")
    
    # 1. Embed query
    embedding = model.encode(query, normalize_embeddings=True).tolist()
    
    # 2. Get top raw chunks (e.g., top 30)
    response = supabase.rpc("match_content_chunks", {
        "query_embedding": embedding,
        "match_threshold": 0.0, # get all positive matches
        "match_count": 30
    }).execute()
    
    chunks = response.data
    results = response.data
    if not results:
        print("No chunks found.")
        return
        
    print(f"Retrieved {len(results)} raw chunks.")
    
    # 3. Fetch chunk texts for reranking
    chunk_ids = [c['id'] for c in results]
    if chunk_ids:
        text_response = supabase.table("content_chunks").select("id, text").in_("id", chunk_ids).execute()
        text_map = {row['id']: row['text'] for row in text_response.data}
        for c in results:
            c['text'] = text_map.get(c['id'], "")

    # Group into documents
    document_scores = {}
    for c in results:
        url = c['url']
        if url not in document_scores:
            document_scores[url] = {
                'title': c['title'].split(' (Part ')[0].strip(),
                'url': url,
                'is_official': 'enetcom.rnu.tn' in url,
                'chunks': []
            }
        document_scores[url]['chunks'].append(c)
        
    print("Loading CrossEncoder Reranker (BAAI/bge-reranker-v2-m3)...")
    try:
        from sentence_transformers import CrossEncoder
        reranker = CrossEncoder('BAAI/bge-reranker-v2-m3')
    except Exception as e:
        print(f"Could not load reranker: {e}")
        return

    # 4. Score documents using Cross-Encoder Reranking
    scored_docs = []
    
    for url, data in document_scores.items():
        # Get the top 3 chunks for this document based on the initial dense vector search
        top_chunks = data['chunks'][:3] 
        chunk_texts = [c['text'] for c in top_chunks if c.get('text')]
        
        if not chunk_texts:
            continue
            
        # Prepare pairs for the cross-encoder: (query, chunk_text)
        pairs = [[query, text] for text in chunk_texts]
        
        # Rerank!
        cross_scores = reranker.predict(pairs)
        best_cross_score = float(max(cross_scores))
        
        data['doc_score'] = best_cross_score
        scored_docs.append(data)
        
    # Sort documents by their new true reranked score
    scored_docs.sort(key=lambda x: x['doc_score'], reverse=True)

    print("\nAll Scored Documents:")
    for d in scored_docs:
        print(f"[{'OFFICIAL' if d['is_official'] else 'MANUAL'}] Score: {d['doc_score']:.4f} | {d['title']}")
        
    # 5. Select Documents (Relative Threshold Drop-off)
    final_docs = []
    has_official = False
    has_manual = False
    
    if len(scored_docs) > 0:
        top_score = scored_docs[0]['doc_score']
        # CrossEncoder scores are logits, usually ranging from -10 to 10.
        # A relative drop-off threshold needs to be careful here. 
        # Instead of 90%, let's use an absolute drop-off (e.g., top_score - 2.0)
        threshold = top_score - 2.0
        
        # First pass: accept documents above threshold, max 3
        for d in scored_docs:
            if len(final_docs) >= 3:
                break
            if d['doc_score'] >= threshold:
                final_docs.append(d)
                if d['is_official']: has_official = True
                else: has_manual = True
                
        # Second pass: ensure diversity if a valid document exists just below the threshold
        diversity_threshold = top_score - 3.5
        if not has_manual:
            top_manual = next((d for d in scored_docs if not d['is_official'] and d['doc_score'] >= diversity_threshold), None)
            if top_manual: final_docs.append(top_manual)
        if not has_official:
            top_official = next((d for d in scored_docs if d['is_official'] and d['doc_score'] >= diversity_threshold), None)
            if top_official: final_docs.append(top_official)
        
    print(f"\n=== SELECTED TOP {len(final_docs)} DOCUMENTS ===")
    for d in final_docs:
        print(f"-> {d['title']} (Score: {d['doc_score']:.4f})")
        print(f"   URL: {d['url']}")
        print(f"   Total chunks in document to fetch: {len(document_scores[d['url']]['chunks'])}")

import sys

if __name__ == "__main__":
    query = sys.argv[1] if len(sys.argv) > 1 else "What are the options of GT"
    test_document_scoring(query)
