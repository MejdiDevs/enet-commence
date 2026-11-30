import os
from ingest import chunk_markdown

def test_chunking():
    filepath = os.path.join(os.path.dirname(__file__), "raw_content", "General Information.md")
    
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
        
    print(f"Original file size: {len(content)} bytes")
    
    chunks = chunk_markdown(content, "https://enetcom.rnu.tn/general-info", "General Information")
    
    print(f"Generated {len(chunks)} chunks.")
    
    for i, c in enumerate(chunks):
        text_len = len(c['text'])
        print(f"Chunk {i+1} size: {text_len} chars")
        if text_len > 2000:
            print(f"WARNING: Chunk {i+1} is too large!")
            
    print("Verification complete.")

if __name__ == "__main__":
    test_chunking()
