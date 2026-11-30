import os
import glob
import re
from dotenv import load_dotenv
from supabase import create_client, Client
from sentence_transformers import SentenceTransformer

# Load environment variables
load_dotenv(dotenv_path="../.env")
SUPABASE_URL = os.getenv("VITE_SUPABASE_URL")
# We MUST use the service role key for ingestion because we enabled strict RLS.
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Error: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env")
    exit(1)

if SUPABASE_KEY == os.getenv("VITE_SUPABASE_ANON_KEY"):
    print("WARNING: You are using the ANON key. Because RLS is enabled, inserts/deletes will likely fail. Please add SUPABASE_SERVICE_ROLE_KEY to your .env file.")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

print("Loading embedding model (BAAI/bge-m3)... This may take a moment.")
model = SentenceTransformer("BAAI/bge-m3")

def chunk_markdown(content, url, doc_title, source_type="website"):
    """
    Intelligent 3-Phase Semantic Chunker.
    """
    chunks = []
    
    # PHASE 1: Sanitization
    # Strip hidden URL tags
    content = re.sub(r"<!-- URL: .*? -->\n*", "", content)
    # Strip base64 image blobs (e.g. [image1]: <data:image/png;base64,...>)
    content = re.sub(r"\[.*?\]:\s*<data:image.*?\/?>", "", content)
    # Strip standard base64 inline images if any (e.g. ![alt](data:image...))
    content = re.sub(r"!\[.*?\]\(data:image.*?\)", "", content)
    
    # PHASE 2: Structural Normalization
    # Convert bold lines (e.g. **Title**) to real headers (## Title)
    # We look for a newline, maybe some spaces, **, some text, **, maybe spaces, newline
    # To be safe, we just replace `**Text**` on its own line
    content = re.sub(r"(?m)^\s*\*\*(.*?)\*\*\s*$", r"## \1", content)
    
    # PHASE 3: Recursive Semantic Splitting
    MAX_CHUNK_SIZE = 1500
    
    # 3.1: Split by Headers (H1, H2, H3)
    # We use regex to split by any header. We capture the header to keep it.
    header_splits = re.split(r"(?m)^(#+\s+.*)$", content)
    
    sections = []
    current_section = ""
    for piece in header_splits:
        piece = piece.strip()
        if not piece:
            continue
        if re.match(r"^#+\s+", piece):
            # It's a header. Start a new section.
            if current_section:
                sections.append(current_section)
            current_section = piece + "\n\n"
        else:
            current_section += piece + "\n\n"
            
    if current_section:
        sections.append(current_section)
        
    # If the document had no headers at all, it's just one big section.
    if not sections:
        sections = [content]

    chunk_index = 1
    
    def add_chunk(text):
        nonlocal chunk_index
        text = text.strip()
        if not text:
            return
        enriched_text = f"[Source Document: {doc_title}]\n[Source URL: {url}]\n\n{text}"
        chunks.append({
            "source_type": source_type,
            "source_id": f"{url}#chunk{chunk_index}",
            "section_type": "generic",
            "title": f"{doc_title} (Part {chunk_index})",
            "text": enriched_text,
            "url": url
        })
        chunk_index += 1

    # 3.2 & 3.3: Paragraph and Character Splitting
    for sec in sections:
        sec = sec.strip()
        if not sec:
            continue
            
        if len(sec) <= MAX_CHUNK_SIZE:
            add_chunk(sec)
        else:
            # Section is too large. Split by paragraph.
            paragraphs = sec.split('\n\n')
            current_chunk = ""
            for para in paragraphs:
                para = para.strip()
                if not para:
                    continue
                
                # If a single paragraph is too large
                if len(para) > MAX_CHUNK_SIZE:
                    if current_chunk:
                        add_chunk(current_chunk)
                        current_chunk = ""
                    # Chop the massive paragraph by exact chars
                    sub_chunks = [para[i:i+MAX_CHUNK_SIZE] for i in range(0, len(para), MAX_CHUNK_SIZE)]
                    for sub in sub_chunks:
                        add_chunk(sub)
                else:
                    if len(current_chunk) + len(para) + 2 <= MAX_CHUNK_SIZE:
                        current_chunk += para + "\n\n"
                    else:
                        add_chunk(current_chunk)
                        current_chunk = para + "\n\n"
                        
            if current_chunk:
                add_chunk(current_chunk)

    return chunks

def process_files():
    raw_dir = os.path.join(os.path.dirname(__file__), "raw_content")
    files = glob.glob(os.path.join(raw_dir, "*.md"))
    
    if not files:
        print("No markdown files found in raw_content/")
        return

    print(f"Found {len(files)} markdown files. Preparing database...")
    
    try:
        supabase.table("content_chunks").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
    except Exception as e:
        print(f"Warning: Could not truncate table (likely RLS). Make sure to use the SERVICE_ROLE key in production. Error: {e}")

    for filepath in files:
        filename = os.path.basename(filepath)
        print(f"Processing {filename}...")
        
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
        MANUAL_LINKS = {
            "General Information.md": "https://enet-commence.vercel.app/",
            "IDSD.md": "https://docs.google.com/document/d/17yt54kt2gzKDHrVrbwljoGaHFDFg5IwzdMsIgVsut_E/edit?usp=sharing",
            "Filière Génie de Télécommunications.md": "https://docs.google.com/document/d/1DNmYa2YYa_oPtPk3tK_eZ1xUYRodeRRcSQmMqmwIINc/edit?usp=sharing",
            "GII_ Spécialités, plan d'études et les rangs.md": "https://docs.google.com/document/d/1CuPc58jzc9zf-6uLDQ1dteJd0d1XpA3s--QHHZ57v2U/edit?usp=sharing",
            "GEC_ Spécialités, plan d'études et les rangs.md": "https://docs.google.com/document/d/1LhySLnwN7H1R3NL_T9n-9JY0snxum53ETasyyyRQFfQ/edit?usp=sharing",
            "Licence.md": "https://docs.google.com/document/d/1EwpJxfbzdMc-KjUWGH3fdQiBNSBDIihUC47NSBnTOi4/edit?usp=sharing"
        }
        
        # Check if the file is one of the manually curated documents
        if filename in MANUAL_LINKS:
            real_url = MANUAL_LINKS[filename]
        else:
            # Extract the real URL injected by the crawler
            url_match = re.search(r"<!-- URL: (.*?) -->", content)
            if url_match:
                real_url = url_match.group(1).strip()
            else:
                # Reconstruct the URL from the filename for old files
                clean_name = filename.replace('.md', '')
                if clean_name.startswith('www_enetcom_rnu_tn_'):
                    path = clean_name.replace('www_enetcom_rnu_tn_', '').replace('_', '/')
                    real_url = f"https://enetcom.rnu.tn/{path}"
                else:
                    real_url = f"https://enetcom.rnu.tn/{clean_name}"
        
        # Extract the document's main title intelligently from the filename
        def generate_clean_title(fname):
            clean_name = fname.replace('.md', '')
            if clean_name in MANUAL_LINKS.keys() or fname in MANUAL_LINKS.keys():
                return clean_name
            
            # Remove common prefixes
            prefixes = ['www_enetcom_rnu_tn_en_', 'enetcom_rnu_tn_en_']
            for prefix in prefixes:
                if clean_name.startswith(prefix):
                    clean_name = clean_name[len(prefix):]
                    break
                    
            # Replace underscores and hyphens
            clean_name = clean_name.replace('_', ' - ').replace('-', ' ')
            
            # Capitalize each word properly
            parts = clean_name.split()
            capitalized = [p.capitalize() if p.lower() not in ['and', 'or', 'of', 'in', 'the', 'for'] else p.lower() for p in parts]
            if capitalized:
                capitalized[0] = capitalized[0].capitalize() # Ensure first word is always capitalized
                
            return " ".join(capitalized)
            
        doc_title = generate_clean_title(filename)
        
        chunks = chunk_markdown(content, real_url, doc_title)
        print(f"  Created {len(chunks)} chunks. Embedding...")
        
        for c in chunks:
            # Generate the vector embedding using bge-m3
            c['embedding'] = model.encode(c['text'], normalize_embeddings=True).tolist()
            
            # Upsert into Supabase
            try:
                supabase.table("content_chunks").insert(c).execute()
            except Exception as e:
                print(f"  Failed to insert chunk: {e}")
                
        print(f"  Done processing {filename}.")

if __name__ == "__main__":
    process_files()
    print("\nAll files successfully embedded and pushed to Supabase!")
