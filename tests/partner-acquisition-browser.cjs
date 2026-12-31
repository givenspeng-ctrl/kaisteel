const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base='https://kaisteelkitchen.com';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'};
const entries=[['outdoor-kitchen-dealer-program.html','dealer-program','dealer_program'],['outdoor-kitchen-retail-partnership.html','retail-partnership','retail_partnership']];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
  for(const width of [320,390,1440]){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
   let posted=[];
   await context.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(req.method()==='POST'&&u.origin==='https://formspree.io'){posted.push(req.postData());return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':base},body:'{"ok":true}'});}
    if(req.method()!=='GET'||u.origin!==base)return route.abort();
    const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
    try{return route.fulfill({body:await fs.readFile(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}catch{return route.abort();}
   });
   const page=await context.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=au_dealer_pack&utm_content=week1_production_fitout');
   for(const [name,source,content] of entries){
    await page.goto(base+'/'+name+'?utm_source=email&utm_medium=email&utm_campaign=b2b_acquisition&utm_content='+content+'&utm_term=ignored_private_test');
    const reject=page.getByRole('button',{name:'Reject analytics'});if(await reject.isVisible())await reject.click();
    assert.ok(await page.locator('h1').isVisible());
    assert.ok(await page.locator('nav .navlinks').isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow at '+width);
    await page.waitForFunction(()=>Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0));
    const cta=page.locator('[data-partner-cta]').first();
    const second=page.locator('[data-partner-cta]').nth(1); assert.equal(await second.getAttribute('href'),await cta.getAttribute('href'));
    const compare=page.locator('[data-partner-compare]'); assert.ok((await compare.getAttribute('href')).includes('partner_source='+source));
    const href=await cta.getAttribute('href');assert.ok(href.includes('partner_source='+source)&&href.includes('utm_campaign=b2b_acquisition')&&!href.includes('utm_term'));
    if(width===320)await second.click();else if(width===390)await compare.click();else await cta.click();
    const rejectForm=page.getByRole('button',{name:'Reject analytics'});if(await rejectForm.isVisible())await rejectForm.click();
    const form=page.locator('#dealer-form');assert.ok(await form.isVisible());
    if(source==='retail-partnership'){assert.equal(await form.locator('[name=business_type]').inputValue(),'Online retailer / Direct delivery');assert.equal(await form.locator('[name=request_type]').inputValue(),'Request Retail Partner Information');}
    for(const field of ['postal_code','model']){const control=form.locator('[name='+field+']');assert.equal(await control.isVisible(),source==='retail-partnership',field+' visibility');assert.equal(await control.isEnabled(),source==='retail-partnership',field+' enabled state');}
    await form.locator('[name=email]').fill('test@example.invalid');
    const button=form.locator('[type=submit]');const before=posted.length;
    await button.click();assert.equal(posted.length,before,'Consent required');
    await form.locator('[name=consent]').check();
    await button.click();assert.equal(posted.length,before,'Country required');
    await form.locator('[name=country]').fill('United Kingdom');
    if(source==='retail-partnership'){await form.locator('[name=postal_code]').fill('SW1A 1AA');await form.locator('[name=model]').selectOption('MAX 2900');}
    await button.click();
    await form.locator('.status').filter({hasText:'received by the form service'}).waitFor();
    assert.equal(posted.length,before+1);
    const data=posted.at(-1);
    assert.ok(data.includes('name="partner_source"')&&data.includes(source)&&data.includes('b2b_acquisition')&&!data.includes('ignored_private_test'));
    assert.ok(data.includes('au_dealer_pack')&&data.includes('name="partner_utm_campaign"'));
    if(source==='retail-partnership'){assert.ok(data.includes('SW1A 1AA'));assert.equal(await form.locator('[name=business_type]').inputValue(),'Online retailer / Direct delivery');assert.equal(await form.locator('[name=request_type]').inputValue(),'Request Retail Partner Information');assert.equal(await form.locator('[name=postal_code]').inputValue(),'');}
    assert.deepEqual(errors,[]);
   }
   console.log('PASS B2B acquisition '+width+'px: two pages, attribution, consent, mocked enquiry only');
   await context.close();
  }
   const noJs=await browser.newContext({javaScriptEnabled:false});
  await noJs.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();try{const p=path.join(root,u.pathname);return route.fulfill({body:await fs.readFile(p),contentType:mime[path.extname(p)]||'application/octet-stream'});}catch{return route.abort();}});
  const fallback=await noJs.newPage();for(const [name] of entries){await fallback.goto(base+'/'+name);assert.ok(await fallback.locator('noscript').isVisible());await fallback.locator('[data-partner-cta]').first().click();assert.ok(await fallback.locator('#dealer-form noscript').isVisible());}await noJs.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
