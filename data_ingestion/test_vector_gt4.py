import os
import re
from dotenv import load_dotenv
from supabase import create_client
from sentence_transformers import SentenceTransformer

load_dotenv(dotenv_path="../.env")
supabase = create_client(os.getenv("VITE_SUPABASE_URL"), os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY"))

query = "GT rangs d'admission"
print("Original Query:", query)

expansions = {
    'GT': 'Génie de Télécommunications',
    'GEC': 'Génie Electronique et des Communications',
    'IDSD': 'Ingénierie des Données et Systèmes Décisionnels',
    'GL': 'Génie Logiciel',
    'GII': 'Génie Informatique Industrielle',
    'PT': 'Physique et Technologie',
    'ranks': "rangs d'admission"
}

vectorQuery = query
for acronym, fullText in expansions.items():
    vectorQuery = re.sub(rf'\b{acronym}\b', f"{acronym} {fullText}", vectorQuery, flags=re.IGNORECASE)

print("Vector Query:", vectorQuery)

model = SentenceTransformer('BAAI/bge-m3')
emb = model.encode(vectorQuery, normalize_embeddings=True).tolist()

res = supabase.rpc("match_content_chunks", {
    "query_embedding": emb,
    "match_threshold": 0.25,
    "match_count": 20
}).execute()

print("\n--- VECTOR RESULTS ---")
vector_results = res.data or []
for m in vector_results:
    print(f"[{m['id']}] {m['title']} ({m['similarity']:.3f})")
