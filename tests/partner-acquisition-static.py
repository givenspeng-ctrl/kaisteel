#!/usr/bin/env python3
"""First two partnership pages, policy, crawl/discovery, no tracking bypass."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,parse_qs
import json,re,subprocess
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1]
names={'outdoor-kitchen-dealer-program.html':'dealer-program','outdoor-kitchen-retail-partnership.html':'retail-partnership'}
urls={e.text for e in ET.parse(root/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
class Page(HTMLParser):
 def __init__(self,s):super().__init__();self.links=[];self.ctas=[];self.images=[];self.feed(s)
 def handle_starttag(self,t,a):
  x=dict(a)
  if t=='a':
   self.links.append(x['href'])
   if 'data-partner-cta' in x:self.ctas.append(x['href'])
  if t=='img':self.images.append(x['src'])
  assert t!='form','Do not duplicate existing lead forms'
for name,source in names.items():
 s=(root/name).read_text()
 page=Page(s)
 url='https://kaisteelkitchen.com/'+name
 assert url in urls and f'rel="canonical" href="{url}"' in s
 assert len(re.findall(r'<h1\b',s))==1
 for source_page in ['index.html','resources.html','llms.txt']:assert name in (root/source_page).read_text(),source_page
 for href in page.ctas:
  u=urlsplit(href);assert u.path=='pro-vs-max-outdoor-kitchen.html' and u.fragment=='dealer-pack'
  assert parse_qs(u.query)=={'partner_source':[source]}
 assert len(page.ctas)==2
 assert all((root/x).is_file() for x in page.images)
 assert '2300 × 880 mm' in s and '2900 × 880 mm' in s
 assert re.findall(r'<h3>(Appliance-Ready|Full Package|System Shell)</h3>',s)==['Appliance-Ready','Full Package']
 for expected in ['System Shell is a non-standard CUSTOM option subject to written approval.','For Australia, DDP may be quoted on a case-by-case basis for a named destination address, subject to written confirmation. Please provide the destination address or postal code. EXW remains the default.','EXW (Incoterms® 2020)','importer-of-record (IOR)','Unless expressly included in writing','Component certification does not certify the whole kitchen.','Voltage configurable by market, subject to approved project specifications.','Castors are optional.']:
  assert expected in s,(name,expected)
 assert 'no overseas' in s.lower() or 'do not hold overseas inventory' in s.lower()
 assert not re.search(r'(?:USD|AUD|GBP|EUR|CNY|RMB|NZD|CAD|HKD|AU\$|US\$|NZ\$|[$€£¥￥])\s*\d|\b\d[\d,.]*\s*(USD|CNY|RMB|EUR|GBP)\b|\b1\.40625\b|target\s+margin',s,re.I)
 assert 'movable outdoor social kitchen' in s.lower() and not re.search(r'\bmobile\b|\bmovable social kitchen\b',s,re.I)
 schema=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',s,re.S)[1])
 assert schema['@type']=='WebPage' and schema['url']==url
 assert 'assets/analytics-consent.js' in s and 'assets/partner-links.js' in s
 assert 'gtag(' not in s and 'analytics.js' not in s
 if source=='retail-partnership':
  assert 'Estimated total lead time: 10–12 weeks' in s and 'not a guaranteed arrival date' in s and 'after receipt of the agreed deposit and written Technical Freeze' in s
 else: assert 'paid sample' in s and '1 January–31 December 2027' in s
for name in ['index.html','pro-vs-max-outdoor-kitchen.html','pro-2300-outdoor-kitchen.html','max-2900-outdoor-kitchen.html','commercial-terms.html']:
 s=(root/name).read_text()
 assert 'Voltage configurable by market, subject to approved project specifications.' in s
 assert not re.search(r'\b(?:110V|220V|50Hz|60Hz)\b',s)
tech='outdoor-kitchen-utility-interface-drawing.html'
assert (root/tech).read_bytes()==subprocess.check_output(['git','show','4cde37a540fa6ea3aa8bb9184f2fdb310a50bef8:'+tech],cwd=root)
for file in ['assets/partner-links.js','assets/product-enquiries.js','tests/partner-acquisition-browser.cjs']:
 subprocess.run(['node','--check',str(root/file)],check=True)
s=(root/'assets/product-enquiries.js').read_text()
assert 'partner_source' in s and 'Online retailer / Direct delivery' in s and 'form.reportValidity()' in s
assert "window.KAISTEELInquiry.request(form.action,data)" in s
print('PASS partner acquisition: two canonical pages, source-tagged CTAs, policy, no public pricing, unchanged technical reference, JS syntax. Browser not covered.')

# Australia change approved 31 Dec; current public materials must agree exactly.
from pypdf import PdfReader
au = "For Australia, DDP may be quoted on a case-by-case basis for a named destination address, subject to written confirmation. Please provide the destination address or postal code. EXW remains the default."
for file in [*names, 'commercial-terms.html','pro-vs-max-outdoor-kitchen.html','outdoor-kitchen-sample-credit.html','llms.txt']:
 assert au in (root/file).read_text(),file
ban=re.compile(r'DDP is (?:not available|not offered) for Australia|Australia is never offered DDP',re.I)
for file in [*root.glob('*.html'),root/'llms.txt']:
 assert not ban.search(file.read_text()),file.name
guide=' '.join(' '.join(page.extract_text() or '' for page in PdfReader(root/'assets/KAISTEEL-Procurement-Guide-2026-11.pdf').pages).split())
assert au in guide and not ban.search(guide)
print('PASS approved Australia wording in current HTML, llms.txt and procurement PDF.')
