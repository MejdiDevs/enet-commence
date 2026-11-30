import os
from dotenv import load_dotenv
from supabase import create_client, Client
from sentence_transformers import SentenceTransformer

# 1. Load Environment Variables
load_dotenv(dotenv_path="../.env")
SUPABASE_URL = os.getenv("VITE_SUPABASE_URL")
SUPABASE_KEY = os.getenv("VITE_SUPABASE_ANON_KEY")  # We can use the read-only anon key for searching

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Error: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in .env")
    exit(1)

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# 2. Load the Embedding Model
print("Loading the BAAI/bge-m3 embedding model (this will be instant since it's cached)...")
model = SentenceTransformer('BAAI/bge-m3')

def search_vector_db(query, match_count=3):
    print(f"\n[?] Generating vector for your query: '{query}'")
    
    # Generate a 1024-dimensional vector for the user's search query
    query_embedding = model.encode(query, normalize_embeddings=True).tolist()
    
    print("[?] Asking Postgres/pgvector to find the closest matches using Cosine Distance...")
    
    # Call the custom Postgres function we created earlier
    response = supabase.rpc(
        "match_content_chunks",
        {
            "query_embedding": query_embedding,
            "match_threshold": 0.3, # Adjust this to filter out bad matches
            "match_count": match_count
        }
    ).execute()
    
    results = response.data
    
    if not results:
        print("\n[!] No relevant matches found in the database.")
        return
        
    print(f"\n--- TOP {len(results)} MATCHES ---\n")
    for i, match in enumerate(results, 1):
        similarity = match.get("similarity", 0) * 100
        print(f"MATCH #{i} (Similarity Score: {similarity:.1f}%)")
        print(f"Source Document: {match.get('url', 'Unknown')}")
        print("-" * 40)
        # Print a snippet of the text (first 300 characters)
        text = match.get('text', '')
        snippet = text[:300] + "..." if len(text) > 300 else text
        print(snippet)
        print("\n" + "=" * 60 + "\n")

if __name__ == "__main__":
    print("\n" + "=" * 50)
    print("   ENET'Commence Vector Search Tester")
    print("=" * 50)
    
    while True:
        try:
            user_query = input("Enter a search query (or press Ctrl+C to quit): ")
            if not user_query.strip():
                continue
            search_vector_db(user_query)
        except KeyboardInterrupt:
            print("\nExiting search tester.")
            break
