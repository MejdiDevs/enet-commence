import requests
from bs4 import BeautifulSoup
from markdownify import markdownify as md

def clean_html(html_content):
    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Existing tag removals
    for element in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        element.extract()
        
    # Find the containerPage
    main_content = soup.find(class_='containerPage')
    
    if not main_content:
        print("containerPage not found!")
        return ""
        
    return str(main_content)

url = "https://enetcom.rnu.tn/en/the-school/overview"
response = requests.get(url, verify=False)
cleaned_html = clean_html(response.text)
markdown_content = md(cleaned_html, heading_style="ATX").strip()

with open('test_output.md', 'w', encoding='utf-8') as f:
    f.write(markdown_content)

print("Saved output to test_output.md")