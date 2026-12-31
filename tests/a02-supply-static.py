#!/usr/bin/env python3
"""A02: standard options and CUSTOM-only written exception (offline, no submissions)."""
from pathlib import Path
from html.parser import HTMLParser
from pypdf import PdfReader
import json, re, shutil, subprocess

ROOT=Path(__file__).resolve().parents[1]
STANDARD=['Appliance-Ready','Full Package']
EXCEPTION='System Shell is a non-standard CUSTOM option subject to written approval.'
def read(name): return (ROOT/name).read_text()
class Doc(HTMLParser):
    def __init__(self, html):
        super().__init__(); self.select=None; self.option=False; self.options=[]; self.form=False
        self.action=None; self.consent=False; self.notes=False; self.feed(html)
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='form' and a.get('id')=='rfq-form': self.form=True;self.action=a.get('action')
        if tag=='select': self.select=a.get('name') if self.form else None
        if tag=='option' and self.select=='supply_scope':
            self.option=True; self.options.append('')
        if self.form and tag=='input' and a.get('name')=='consent':
            self.consent='required' in a
        if self.form and tag=='textarea' and a.get('name')=='project_notes': self.notes=True
    def handle_endtag(self,tag):
        if tag=='select': self.select=None
        if tag=='option': self.option=False
        if tag=='form': self.form=False
    def handle_data(self,data):
        if self.option:self.options[-1]+=data

def standard_cards(s):
    block=re.search(r'<div class="boundary-list standard-supply">(.*?)</div>',s,re.S)
    assert block, 'missing explicit two-standard-configurations group'
    return re.findall(r'<h3>(.*?)</h3>',block[1])

for fn in ['pro-2300-outdoor-kitchen.html','max-2900-outdoor-kitchen.html','custom-outdoor-kitchen.html','pro-vs-max-outdoor-kitchen.html']:
    s=read(fn);assert standard_cards(s)==STANDARD, fn
    assert 'Appliances are excluded.' in s and 'expressly listed appliances and agreed factory integration' in s,fn
    assert 'Component certification does not certify the whole kitchen.' in s,fn
    if fn.startswith(('pro-2300','max-2900')): assert 'System Shell' not in s,fn
    else: assert EXCEPTION in s,fn
    assert '<h3>System Shell</h3>' not in s,fn
home=read('index.html')
cards=re.search(r'<div class="path-grid standard-supply">(.*?)</div>\s*<p class="lead">',home,re.S)
assert cards and re.findall(r'<strong>(.*?)</strong>', cards[1])==STANDARD
assert EXCEPTION in home
faq=[json.loads(x) for x in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>',home,re.S)]
assert any(EXCEPTION in json.dumps(x) for x in faq if x.get('@type')=='FAQPage')
supply=read('outdoor-kitchen-supply-paths.html')
assert re.findall(r'<tr><td><strong>(.*?)</strong>',supply)==STANDARD
assert EXCEPTION in supply
for fn in ['outdoor-kitchen-rfq-checklist.html','llms.txt']:
    assert EXCEPTION in read(fn),fn
for fn in ['resources.html','index.html','pro-vs-max-outdoor-kitchen.html']:
    assert 'Procurement Guide v1.4' in read(fn),fn
for p in list(ROOT.rglob('*.html'))+[ROOT/'llms.txt']:
    s=p.read_text()
    for old in ['three supply options','three supply paths','System Shell vs Appliance-Ready','System Shell, Appliance-Ready or Full Package','System Shell plus','<option>System Shell</option>','<h3>System Shell</h3>','<strong>System Shell</strong>','Appliances are not automatically included']:
        assert old.lower() not in s.lower(),(p.name,old)
    if 'System Shell' in s:
        assert s.count('System Shell')==s.count(EXCEPTION), (p.name,'ungated mention')
rfq=Doc(read('pro-vs-max-outdoor-kitchen.html'))
assert rfq.options==['Help me choose']+STANDARD,rfq.options
assert rfq.action=='https://formspree.io/f/xwlkoeel' and rfq.consent and rfq.notes
assert 'select CUSTOM and Help me choose' in read('pro-vs-max-outdoor-kitchen.html')
def pdf_text(path):
    if shutil.which('pdftotext'):return subprocess.check_output(['pdftotext',str(path),'-'],text=True)
    return '\n'.join(p.extract_text() or '' for p in PdfReader(path).pages)
proc=pdf_text(ROOT/'assets/KAISTEEL-Procurement-Guide-2026-11.pdf')
cut=pdf_text(ROOT/'assets/KAISTEEL_Global_Product_Cut_Sheet-2026-11-26.pdf')
for s in [proc,cut]:
    t=' '.join(s.split())
    assert 'Appliance-Ready' in t and 'Full Package' in t
    assert 'non-standard custom' in t.lower() and 'written approval' in t.lower()
    assert 'agreed factory integration' in t and ('Appliances excluded' in t or 'Appliances are excluded' in t)
    assert 'Appliances are not automatically included' not in t
assert 'Version 1.4' in proc and '2027 Dealer Launch Program' in proc
assert 'Two standard supply configurations' in cut
# A05 procurement data and RFQ label: standard depths, with no change to posted model value.
assert 'PRO 2300 × 880 mm' in proc and 'MAX 2900 × 880 mm' in proc
assert 'Any non-standard depth is CUSTOM.' in proc
assert '2300 × 880 mm (W × D)' in cut and 'Other depths are CUSTOM 2300.' in cut
assert '<option value="PRO (2300 mm)">PRO (2300 × 880 mm)</option>' in read('pro-vs-max-outdoor-kitchen.html')
print('PASS A02: standard cards/table, CUSTOM exception, homepage FAQ JSON-LD, resources, RFQ options/consent, llms.txt, current PDFs.')
