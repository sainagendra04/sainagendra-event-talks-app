import re
import html as html_lib
import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def get_plain_text(html_content):
    # Convert link tag <a href="url">text</a> to "text (url)" if url is absolute
    # If it's a relative URL, we prefix with google cloud docs domain
    def link_replacer(match):
        url = match.group(1)
        text = match.group(2)
        if url.startswith('/'):
            url = 'https://cloud.google.com' + url
        return f"{text} ({url})"
        
    text = re.sub(r'<a\s+(?:[^>]*?\s+)?href="([^"]*)"[^>]*>(.*?)</a>', link_replacer, html_content)
    # Strip all other HTML tags
    text = re.compile(r'<[^>]+>').sub('', text)
    # Unescape HTML entities
    text = html_lib.unescape(text)
    # Replace multiple spaces/newlines with single ones
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_html_content(html_content, date_str, alternate_link):
    # Split content by <h3> headers
    pattern = r'<h3>(.*?)</h3>'
    parts = re.split(pattern, html_content)
    
    items = []
    if len(parts) > 1:
        for i in range(1, len(parts), 2):
            category = parts[i].strip()
            content = parts[i+1].strip() if i+1 < len(parts) else ""
            plain_text = get_plain_text(content)
            
            items.append({
                'category': category,
                'content': content,
                'plain_text': plain_text,
                'date': date_str,
                'link': alternate_link
            })
    else:
        plain_text = get_plain_text(html_content)
        items.append({
            'category': 'Update',
            'content': html_content,
            'plain_text': plain_text,
            'date': date_str,
            'link': alternate_link
        })
    return items

def fetch_and_parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        
        # Parse XML with Atom namespace
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        root = ET.fromstring(response.content)
        
        all_updates = []
        
        for entry in root.findall('atom:entry', ns):
            title = entry.find('atom:title', ns)
            updated = entry.find('atom:updated', ns)
            content = entry.find('atom:content', ns)
            
            # Find alternate link
            alternate_link = ""
            for link in entry.findall('atom:link', ns):
                if link.get('rel') == 'alternate':
                    alternate_link = link.get('href', '')
                    break
            
            title_text = title.text if title is not None else "No Date"
            content_html = content.text if content is not None else ""
            
            # Split the entry html content into separate individual updates
            updates = parse_html_content(content_html, title_text, alternate_link)
            all_updates.extend(updates)
            
        return all_updates, None
    except Exception as e:
        return None, str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    updates, error = fetch_and_parse_feed()
    if error:
        return jsonify({'error': error}), 500
    return jsonify({'releases': updates})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
