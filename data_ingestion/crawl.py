import os
import requests
import urllib3
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup
from markdownify import markdownify as md

# Suppress the SSL insecure warnings
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

BASE_URL = "http://www.enetcom.rnu.tn/en"
MAX_PAGES = 100  # Limit to prevent crawling forever

def clean_html(html_content):
    """
    Remove headers, footers, navbars, and scripts to get just the core text.
    """
    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Aggressively remove unwanted structural tags
    for element in soup(["script", "style", "nav", "footer", "header", "noscript", "aside", "iframe"]):
        element.extract()
        
    # Remove common noisy classes (social buttons, sidebars, breadcrumbs)
    noise_classes = ['sharethis-inline-share-buttons', 'breadcrumb', 'breadcrumbs', 'social-share', 'sidebar', 'widget', 'menu']
    for cls in noise_classes:
        for element in soup.find_all(class_=cls):
            element.extract()
            
    # Try to isolate the pure content container
    main_content = soup.find(class_='containerPage') or soup.find('main') or soup.find(id='content') or soup.find(class_='main-content') or soup.body
    
    if not main_content:
        return ""
        
    return str(main_content)

def get_internal_links(soup, current_url):
    """
    Extracts all valid internal links from the page.
    """
    internal_links = set()
    for a_tag in soup.find_all('a', href=True):
        href = a_tag['href']
        
        # Skip empty or anchor links
        if not href or href.startswith('#') or href.startswith('mailto:') or href.startswith('tel:'):
            continue
            
        full_url = urljoin(current_url, href)
        
        # Check if it's an internal link (ignoring 'www.' prefix differences)
        link_domain = urlparse(full_url).netloc.replace('www.', '')
        base_domain = urlparse(BASE_URL).netloc.replace('www.', '')
        
        if link_domain == base_domain:
            # Remove trailing slashes for consistency
            full_url = full_url.rstrip('/')
            internal_links.add(full_url)
            
    return internal_links

def discover_links_from_sitemap(sitemap_url):
    all_links = set([sitemap_url])
    
    print(f"Phase 1: Discovering links directly from sitemap: {sitemap_url}")
    
    try:
        response = requests.get(sitemap_url, timeout=15, verify=False)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        new_links = get_internal_links(soup, sitemap_url)
        
        for link in new_links:
            all_links.add(link)
                
    except Exception as e:
        print(f"     Failed to fetch sitemap {sitemap_url}: {e}")
        
    return sorted(list(all_links))

def scrape_approved_links(links_to_scrape):
    raw_dir = os.path.join(os.path.dirname(__file__), "raw_content")
    if not os.path.exists(raw_dir):
        os.makedirs(raw_dir)
        
    print(f"\nPhase 2: Scraping {len(links_to_scrape)} approved links...")
    
    for i, url in enumerate(links_to_scrape, 1):
        print(f"\n[{i}/{len(links_to_scrape)}] Scraping: {url}")
        try:
            response = requests.get(url, timeout=15, verify=False)
            response.raise_for_status()
            
            html_text = response.text
            soup = BeautifulSoup(html_text, 'html.parser')
            
            cleaned_html = clean_html(html_text)
            markdown_content = md(cleaned_html, heading_style="ATX").strip()
            
            title_tag = soup.title
            title_text = title_tag.string if title_tag else "ENET'Com Page"
            
            preamble = f"<!-- URL: {url} -->\n# {title_text.strip()}\n\n"
            
            if markdown_content.startswith("# "):
                markdown_content = "\n".join(markdown_content.split("\n")[1:]).strip()
                
            markdown_content = preamble + markdown_content
                
            filename = url.replace("http://", "").replace("https://", "").replace("/", "_").replace(".", "_") + ".md"
            if filename.startswith("_"): filename = filename[1:]
            if not filename.endswith(".md"): filename += ".md"
            
            filepath = os.path.join(raw_dir, filename)
            
            with open(filepath, "w", encoding="utf-8") as f:
                f.write(markdown_content)
                
            print(f"  -> Saved as {filename}")
            
        except Exception as e:
            print(f"  -> Failed to scrape {url}: {e}")

if __name__ == "__main__":
    links_file = os.path.join(os.path.dirname(__file__), "selected_links.txt")
    sitemap_url = "http://www.enetcom.rnu.tn/en/sitemap"
    
    # Check if the user already has a curated links file they want to use directly
    if os.path.exists(links_file):
        use_existing = input(f"Found existing {links_file}.\nDo you want to skip discovery and just scrape the links in this file? (y/n): ").strip().lower()
        if use_existing == 'y':
            with open(links_file, "r", encoding="utf-8") as f:
                approved_links = [line.strip() for line in f if line.strip() and not line.startswith('#')]
            scrape_approved_links(approved_links)
            print("\nCrawling complete! You can now run ingest.py to push these to Supabase.")
            exit()
            
    # Phase 1: Discover from Sitemap
    discovered_links = discover_links_from_sitemap(sitemap_url)
    
    # Write to file
    with open(links_file, "w", encoding="utf-8") as f:
        f.write("# Remove the lines (URLs) you do NOT want to scrape. Keep the ones you want.\n")
        for link in discovered_links:
            f.write(link + "\n")
            
    print(f"\n========================================================")
    print(f"✅ Discovered {len(discovered_links)} unique links.")
    print(f"✅ They have been saved to: {links_file}")
    print(f"========================================================")
    print(f"ACTION REQUIRED:")
    print(f"1. Open the 'selected_links.txt' file in your editor.")
    print(f"2. Review the list and delete any URLs you don't want to scrape.")
    print(f"3. Save the text file.")
    input(f"4. Press ENTER here in the terminal when you are ready to scrape...")
    
    # Phase 2: Read back the curated list and scrape
    with open(links_file, "r", encoding="utf-8") as f:
        approved_links = [line.strip() for line in f if line.strip() and not line.startswith('#')]
        
    if not approved_links:
        print("No links left to scrape! Exiting.")
    else:
        scrape_approved_links(approved_links)
        print("\nCrawling complete! You can now run ingest.py to push these to Supabase.")
