// Offline clock-state regression for 2027 program. No DOM/browser or live requests.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../assets/sample-credit-window.js'),'utf8');
for(const [time,want] of [['2026-12-31T15:59:59Z','upcoming'],['2026-12-31T16:00:00Z','open'],['2027-01-15T00:00:00Z','open'],['2027-12-31T15:59:59Z','open'],['2027-12-31T16:00:00Z','closed']]){
 const status={textContent:'',setAttribute(k,v){this[k]=v;}};
 const message={textContent:''},button={textContent:'Request Sample Terms'};
 const promo={setAttribute(k,v){this[k]=v;},querySelector(s){return s==='[data-sample-window-message]'?message:s==='a.btn'?button:null;}};
 vm.runInNewContext(source,{Date:{parse:Date.parse,now:()=>Date.parse(time)},document:{querySelectorAll(s){return s==='[data-sample-credit-status]'?[status]:[promo];}}});
 assert.equal(status['data-window-state'],want);
 assert.equal(promo['data-window-state'],want);
 assert.match(status.textContent,/2027/);
 assert.match(message.textContent,/2027/);
 assert.equal(button.textContent,want==='closed'?'Request Current Sample Terms':'Request Sample Terms');
 console.log('PASS',time,want);
}
