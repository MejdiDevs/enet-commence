import os
from dotenv import load_dotenv
from supabase import create_client, Client
from sentence_transformers import SentenceTransformer

load_dotenv(dotenv_path="../.env")
SUPABASE_URL = os.getenv("VITE_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
model = SentenceTransformer("BAAI/bge-m3")

res = supabase.table("content_chunks").select("url").eq("url", "https://enetcom.rnu.tn/en/training/internships-progress").execute()
if res.data:
    print(f"FOUND {len(res.data)} chunks for internships page!")
else:
    print("INTERNSHIPS PAGE IS MISSING FROM DATABASE!")
