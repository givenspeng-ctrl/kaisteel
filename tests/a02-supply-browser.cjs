// A02 configuration UI; no real network or enquiry submission.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const base='https://kaisteelkitchen.com';
const standard=['Appliance-Ready','Full Package'];
const exception='System Shell is a non-standard CUSTOM option subject to written approval.';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.pdf':'application/pdf'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
   let posts=0;
   await context.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(req.method()!=='GET'){posts++;return route.abort();}
    if(u.origin!==base)return route.abort();
    const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
    try{return route.fulfill({body:await fs.readFile(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}catch{return route.abort();}
   });
   const page=await context.newPage();
   for(const name of ['pro-2300','max-2900','custom','pro-vs-max']){
    await page.goto(base+'/'+name+'-outdoor-kitchen.html');
    const grid=page.locator('.boundary-list.standard-supply');
    assert.deepEqual(await grid.locator('h3').allTextContents(),standard);
    const boxes=await grid.locator('.card').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right};}));
    assert.ok(boxes.every(b=>b.x>=0&&b.right<=width+1));
    if(width===390) assert.ok(boxes[1].y>boxes[0].y);
    else assert.ok(boxes[1].x>boxes[0].x&&Math.abs(boxes[1].y-boxes[0].y)<1);
    if(name==='custom'||name==='pro-vs-max')assert.ok(await page.getByText(exception,{exact:false}).first().isVisible());
    else assert.equal(await page.getByText('System Shell',{exact:false}).count(),0);
   }
   const rfq=page.locator('#rfq-form');
   for (const model of ['PRO (2300 mm)','MAX (2900 mm)','CUSTOM']) {
    await rfq.locator('[name=model]').selectOption(model);
    const scope=rfq.locator('[name=supply_scope]');
    assert.deepEqual(await scope.locator('option').allTextContents(),['Help me choose',...standard]);
    for(const choice of standard){await scope.selectOption(choice);assert.equal(await scope.inputValue(),choice);}
   }
   await rfq.locator('[name=supply_scope]').selectOption('Help me choose');
   await rfq.locator('[name=project_notes]').fill('Non-standard CUSTOM System Shell request; written approval required.');
   assert.equal(await rfq.locator('[name=consent]').isChecked(),false);
   assert.equal(await rfq.locator('[name=consent]').getAttribute('required'),'');
   assert.equal(posts,0,'No real or simulated form submission');
   await context.close();
   console.log('PASS A02 browser '+width+'px: 4 pages, two standard cards, responsive columns, 3 RFQ model choices, CUSTOM exception, consent, 0 POSTs');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
