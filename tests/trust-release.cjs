// No live requests: verify customer-visible trust copy and the HKT expiry boundary.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..'), base = 'https://kaisteelkitchen.com';
const mime = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
async function isolate(context) {
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base || route.request().method() !== 'GET') return route.abort();
    const file = path.join(root, url.pathname.endsWith('/') ? url.pathname+'index.html' : url.pathname);
    try {return route.fulfill({body:await fs.readFile(file),contentType:mime[path.extname(file)]||'application/octet-stream'});} catch {return route.abort();}
  });
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome'});
  try {
    for (const [time,closed] of [['2026-12-31T15:59:59Z',false],['2026-12-31T16:00:00Z',true],['2027-01-15T00:00:00Z',true]]) {
      const context=await browser.newContext();await isolate(context);
      await context.addInitScript(t=>{Date.now=()=>Date.parse(t);},time);
      const page=await context.newPage();await page.goto(base+'/');
      assert.equal(await page.locator('[data-sample-credit-promo]').getAttribute('data-window-state'),closed?'closed':null);
      assert.equal(await page.locator('#faq details').count(),5);
      const structured=await page.locator('script[type="application/ld+json"]').allTextContents();
      const faq=structured.map(JSON.parse).find(x=>x['@type']==='FAQPage');
      const visible=await page.locator('#faq details').evaluateAll(items=>items.map(item=>({q:item.querySelector('summary').textContent.trim(),a:item.querySelector('.faq-answer').textContent.replace(/\s+/g,' ').replace(/\s+([.,;:!?])/g,'$1').trim()})));
      assert.deepEqual(faq.mainEntity.map(x=>({q:x.name,a:x.acceptedAnswer.text})),visible);
      for(const route of ['/resources.html','/outdoor-kitchen-sample-credit.html','/pro-vs-max-outdoor-kitchen.html']) {
        await page.goto(base+route);assert.equal(await page.locator('[data-sample-credit-status]').getAttribute('data-window-state'),closed?'closed':null,route);
      }
      await context.close();console.log('PASS sample window',time,closed?'closed':'open','; visible FAQ matches schema');
    }
    const context=await browser.newContext({javaScriptEnabled:false});await isolate(context);
    const page=await context.newPage();await page.goto(base+'/');
    assert.ok(await page.getByRole('link',{name:'sales@kaisteelkitchen.com',exact:true}).first().isVisible());
    assert.equal(await page.locator('#difference figcaption').allTextContents().then(xs=>xs.every(x=>x.includes('Product photograph'))),true);
    assert.equal(await page.locator('a[href^="https://wa.me/"]').count(),2);
    assert.ok(await page.locator('[data-sample-credit-promo]').innerText().then(s=>s.includes('31 December 2026')||s.includes('31 December')||s.includes('31–December')||s.includes('31 December')));
    await context.close();console.log('PASS no-JS email and photograph labels; two dealer WhatsApp entrances');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
