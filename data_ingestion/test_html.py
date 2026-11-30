import requests
from bs4 import BeautifulSoup

urls = [
    "https://enetcom.rnu.tn/en/academics/engineering-training/telecommunications-engineering",
    "https://enetcom.rnu.tn/en/the-school/overview"
]

def analyze_structure(url):
    response = requests.get(url, verify=False)
    soup = BeautifulSoup(response.text, 'html.parser')
    
    # We want to find the main content container.
    # Let's list the classes of the body and major div containers
    print(f"\n--- Analyzing {url} ---")
    
    # Print out potential main containers
    candidates = soup.find_all('div', class_=True)
    for c in candidates:
        classes = c.get('class', [])
        # Only print major structural classes that might hold content
        if any(cls in ['container', 'content', 'main', 'page', 'body', 'wrapper', 'region-content', 'main-container', 'containerPage'] for cls in classes) or 'id' in c.attrs:
            id_attr = c.get('id', 'N/A')
            print(f"Div - ID: {id_attr}, Classes: {classes}")

for url in urls:
    analyze_structure(url)
