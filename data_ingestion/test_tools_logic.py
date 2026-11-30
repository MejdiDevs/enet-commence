import os
import re
from dotenv import load_dotenv
from supabase import create_client
from sentence_transformers import SentenceTransformer

load_dotenv(dotenv_path="../.env")
supabase = create_client(os.getenv("VITE_SUPABASE_URL"), os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY"))

query = "GII PT"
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

print("\n--- KEYWORD RESULTS ---")
knownAbbrevs = ['GT', 'GL', 'GEC', 'GII', 'IDSD', 'IEEE', 'TST', 'RIC', 'ACE', 'CS', 'MP', 'PC', 'PT', 'SE', 'RS', 'TR', 'IM', '4C', 'STIC', 'IAA', 'TIC', 'ISI', 'SGT', 'PSI', 'PFE', 'PAQ']
queryWords = [w.upper() for w in re.split(r'[\s,.\'\"-]+', query)]
acronymsInQuery = [w for w in queryWords if w in knownAbbrevs]
print("Acronyms in Query:", acronymsInQuery)

keyword_results = []
if acronymsInQuery:
    for w in acronymsInQuery:
        pattern = f"title.ilike.%{w}%,text.ilike.% {w} %"
        print(f"Executing OR for: {w}")
        res2 = supabase.table('content_chunks').select('id, title, url').or_(pattern).limit(5).execute()
        data = res2.data or []
        for m in data:
            print(f"[{w}] {m['title']}")
        keyword_results.extend(data)
