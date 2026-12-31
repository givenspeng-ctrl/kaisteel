// Isolated mobile UX regression: every request is fulfilled from this checkout or mocked.
// Run: CHROMIUM_PATH=/path/to/chromium node tests/mobile-ux.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');
const base = 'https://kaisteelkitchen.com';
const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2'};
const dims = [320,375,390,430,1440];
const artifacts = process.env.QA_ARTIFACTS || '/tmp/kaisteel-mobile-screenshots';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome'});
 try {
  await fs.mkdir(artifacts,{recursive:true});
  for (const width of dims) {
   const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
   let posts=0, mode=500;
   await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if (u.hostname==='formspree.io' && r.request().method()==='POST'){posts++;return r.fulfill({status:mode,contentType:'application/json',body:'{}'});}
    if (u.origin!==base||r.request().method()!=='GET')return r.abort();
    const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
    try{return r.fulfill({body:await fs.readFile(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}catch{return r.abort();}
   });
   const page=await ctx.newPage();
   const dismiss=async()=>{const b=page.locator('[data-consent="denied"]');if(await b.isVisible())await b.click();};
   const overflow=async()=>{const report=await page.evaluate(w=>({scrollWidth:document.documentElement.scrollWidth,url:location.pathname,overflowing:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0 && r.right>w+0.5 && !e.closest('.compare-table,.econ-table,.mat-table')}).slice(0,30).map(e=>({tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:'svg',right:Math.round(e.getBoundingClientRect().right)}))}),width);assert.equal(report.scrollWidth,width,JSON.stringify(report));};
   await page.goto(base);await dismiss();await overflow();
   await page.screenshot({path:path.join(artifacts,`home-${width}.png`)});
   if(width<500){
    const b=page.locator('.hamburger');const m=page.locator('#primary-navigation');
    await b.focus();await page.keyboard.press('Enter');assert.equal(await b.getAttribute('aria-expanded'),'true');
    await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#experience');
    const links=await m.locator('a').evaluateAll(as=>as.map(a=>({h:a.getBoundingClientRect().height,right:a.getBoundingClientRect().right})));
    assert.ok(links.every(r=>r.h>=44&&r.right<=width));
    await page.keyboard.press('Escape');assert.equal(await b.getAttribute('aria-expanded'),'false');assert.ok(await b.evaluate(e=>document.activeElement===e));
    await b.tap();await m.locator('a[href="#models"]').tap();await page.waitForURL(base+'/#models');assert.equal(await b.getAttribute('aria-expanded'),'false');
    await b.tap();
    assert.equal(await b.getAttribute('aria-expanded'),'true');
    await page.screenshot({path:path.join(artifacts,`menu-${width}.png`)});
    const outside = await page.evaluate(() => {
      const nav = document.querySelector('nav');
      const menu = document.querySelector('#primary-navigation').getBoundingClientRect();
      const y = Math.min(innerHeight - 24, Math.ceil(menu.bottom) + 24);
      const x = Math.floor(innerWidth / 2);
      return {x,y,isOutside:!nav.contains(document.elementFromPoint(x,y))};
    });
    assert.ok(outside.isOutside,'Test tap must land outside navigation: '+JSON.stringify(outside));
    await page.touchscreen.tap(outside.x,outside.y);
    await page.waitForFunction(()=>document.querySelector('.hamburger').getAttribute('aria-expanded')==='false',null,{timeout:3000});
    const columns=await page.locator('.lean-doc-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' '));
    assert.equal(columns.length,1);assert.ok(parseInt(columns[0],10)>=width-32);
    await page.setViewportSize({width,height:360});await b.tap();
    const last=m.locator('a[href^="https://wa.me/"]');await last.scrollIntoViewIfNeeded();assert.ok(await last.evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
    await page.setViewportSize({width,height:844});await b.tap();
   } else assert.equal(await page.locator('.lean-doc-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),4);
   await page.goto(base+'/resources.html');await dismiss();await overflow();
   assert.ok(await page.locator('nav .navlinks a[href="/"]').isVisible());
   await page.locator('a[href="pro-vs-max-outdoor-kitchen.html"]').first().click();
   await page.waitForURL(base+'/pro-vs-max-outdoor-kitchen.html');await overflow();
   assert.ok(await page.locator('nav a[href="index.html#contact"]').isVisible());
   const btn=page.locator('a[href="#quotation"]').first();await btn.click();
   const form=page.locator('#rfq-form');const submit=form.locator('[type=submit]');const status=form.locator('.status');
   await submit.click();assert.equal(posts,0);
   for(const [name,value] of Object.entries({company:'X'.repeat(254),name:'Test buyer',email:'invalid',country:'Testland',city:'Test city',quantity:'1',delivery_timing:'To be confirmed',project_notes:'中文长内容 '.repeat(500)}))await form.locator('[name="'+name+'"]').fill(value);
   await form.locator('[name=model]').selectOption('MAX (2900 mm)');await form.locator('[name=supply_scope]').selectOption('Appliance-Ready');
   await form.locator('[name=consent]').check();await submit.click();assert.equal(posts,0);
   await form.locator('[name=email]').fill('buyer@example.invalid');await form.locator('[name=country]').fill('United Kingdom');await submit.click();await status.waitFor();await page.waitForFunction(()=>document.querySelector('#rfq-form .status').textContent.length>0);assert.equal(posts,1);await overflow();
   assert.equal(await form.locator('[name=company]').inputValue(),'X'.repeat(254));mode=200;await submit.click();await page.waitForFunction(()=>document.querySelector('#rfq-form .status').textContent.includes('received'));assert.equal(posts,2);
   await ctx.close();console.log('PASS',width,'navigation, document grid, product selection, invalid input, mocked RFQ 500/retry 200, no overflow');
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
