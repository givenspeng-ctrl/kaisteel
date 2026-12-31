#!/usr/bin/env python3
"""Check the product/evidence page contracts and public internal links."""
from pathlib import Path
import json,re
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1]
files={'pro-2300-outdoor-kitchen.html':2300,'max-2900-outdoor-kitchen.html':2900,'custom-outdoor-kitchen.html':None,'product-evidence.html':None}
class Doc(HTMLParser):
 def __init__(self):super().__init__();self.links=[];self.ids=set();self.forms=0;self.canonical=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.add(a['id'])
  if tag=='form':self.forms+=1
  if tag=='link' and a.get('rel')=='canonical':self.canonical.append(a['href'])
  for k in ('href','src','srcset','poster'):
   if k in a and tag in ('a','img','source','link','script','video'):self.links.append(a[k])
docs={}
for p in root.rglob('*.html'):
 d=Doc();d.feed(p.read_text());docs[p.resolve()]=d
sitemap=ET.parse(root/'sitemap.xml')
urls=[u.text for u in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
for f,width in files.items():
 p=root/f;s=p.read_text();d=docs[p.resolve()];url='https://kaisteelkitchen.com/'+f
 assert d.canonical==[url] and urls.count(url)==1 and url in (root/'llms.txt').read_text(), f
 assert len(re.findall(r'<h1\b',s))==1 and d.forms==0, f
 schema=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',s,re.S)[1])
 assert schema['url']==url
 if width:
  assert schema['width']['value']==width and schema['depth']['value']==880
 if f.startswith('pro-2300'):
  assert 'All non-standard depths' in s and 'CUSTOM 2300 projects' in s
 if f.startswith('max'):
  assert schema['depth']['value']==880 and 'CUSTOM 2900, not a standard MAX option' in s
 if f.startswith('custom'):
  assert 'width' not in schema and 'CUSTOM 3500' in s
 if f!='product-evidence.html':
  assert 'AI concept' in s and 'product-evidence.html' in d.links
 else:
  assert 'not identified with a specific model, customer, install location or delivery' in s
 assert 'pro-vs-max-outdoor-kitchen.html#quotation' in d.links
 assert 'pro-vs-max-outdoor-kitchen.html#dealer-pack' in d.links
 for h in d.links:
  u=urlsplit(h)
  if u.scheme or u.netloc:continue
  target=(root/u.path.lstrip('/') if u.path else p).resolve()
  if target.is_dir():target=target/'index.html'
  assert target.is_file(),(f,h)
  if u.fragment and target in docs:assert unquote(u.fragment) in docs[target].ids,(f,h)
 assert f in (root/'index.html').read_text() and f in (root/'resources.html').read_text()
print('PASS four public pages: canonical, schema, sitemap, local assets/anchors, model specifications, evidence labels, links to existing enquiry forms; no new forms. NOT browser QA.')
