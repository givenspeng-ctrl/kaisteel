(function(){'use strict';
var ATTRIBUTION_KEYS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
var partnerQuery=new URLSearchParams(window.location.search);
var source=partnerQuery.get('partner_source');
var partnerSource=['dealer-program','retail-partnership'].indexOf(source)!==-1?source:'';
var approvedPartnerCampaign={utm_source:['email','linkedin','instagram','facebook'],utm_medium:['email','organic_social','referral'],utm_campaign:['b2b_acquisition'],utm_content:['dealer_program','retail_partnership','bio','customer_reply']};
if(partnerSource==='retail-partnership'){
 var dealerForm=document.getElementById('dealer-form');
 if(dealerForm){
  Array.from(dealerForm.elements.business_type.options).forEach(function(option){option.defaultSelected=option.value==='Online retailer / Direct delivery';});
  dealerForm.elements.business_type.value='Online retailer / Direct delivery';
  dealerForm.querySelectorAll('[data-retail-field]').forEach(function(label){label.hidden=false;label.querySelector('input,select').disabled=false;});
  dealerForm.elements.request_type.defaultValue='Request Retail Partner Information';
  dealerForm.elements.request_type.value='Request Retail Partner Information';
  dealerForm.querySelector('[type=submit]').textContent='Request Retail Partner Information';
  var heading=document.querySelector('#dealer-pack h2');
  if(heading)heading.textContent='Request Retail Partner Information';
 }
}
// First-touch attribution saved by the homepage (session only); falls back to this page's URL.
function attribution(){var out={},saved=null,query;try{saved=JSON.parse(window.sessionStorage.getItem('kaisteel_attribution')||'null');}catch(_error){saved=null;}
try{query=new URLSearchParams(window.location.search);}catch(_error){query=null;}
ATTRIBUTION_KEYS.forEach(function(key){var value=saved&&typeof saved[key]==='string'?saved[key]:'';if(partnerSource){var candidate=query&&query.get(key);var campaign=approvedPartnerCampaign[key]||[];var legacy={utm_source:['linkedin','facebook','instagram'],utm_medium:['organic_social'],utm_campaign:['au_dealer_pack'],utm_content:['week1_production_fitout','week1_structural_fabrication','week1_appliance_ready']}[key]||[];var first=campaign.concat(legacy).indexOf(value)!==-1?value:'';var current=campaign.indexOf(candidate)!==-1?candidate:'';value=first||current;if(current&&first&&current!==first)out['partner_'+key]=current;}else if(!value&&query)value=query.get(key)||'';if(value)out[key]=String(value).slice(0,200);});
if(partnerSource)out.partner_source=partnerSource;out.page_path=window.location.pathname;return out;}
function withAttribution(form){var data=new FormData(form),extra=attribution();Object.keys(extra).forEach(function(key){if(extra[key]&&!data.has(key))data.append(key,extra[key]);});return data;}
document.querySelectorAll('.product-enquiry').forEach(function(form){var busy=false;var button=form.querySelector('[type=submit]'),status=form.querySelector('.status'),label=button.textContent;
// Mail/copy fallback text uses only the visible form fields (no consent flag or attribution internals).
function compose(data){var parts=[];data.forEach(function(v,k){if(k!=='consent'&&k!=='page_path'&&k!=='partner_source'&&ATTRIBUTION_KEYS.indexOf(k)===-1&&k.indexOf('partner_utm_')!==0)parts.push(k+': '+v);});return {subject:encodeURIComponent('KAISTEEL '+data.get('request_type')),body:encodeURIComponent(parts.join('\n'))};}
form.addEventListener('submit',async function(event){event.preventDefault();if(busy||!form.reportValidity())return;busy=true;button.disabled=true;button.textContent='Sending…';status.textContent='';
try{const data=withAttribution(form);await window.KAISTEELInquiry.request(form.action,data);
if(typeof window.gtag==='function'){window.gtag('event',form.id==='dealer-form'?'dealer_pack_submit':'rfq_submit');}
status.className='status';status.textContent=label==='Request Dealer Pack'?'Your Dealer Pack request has been received by the form service. This is not an order confirmation.':'Your enquiry has been received by the form service for review. This is not an order confirmation.';form.reset();}
catch(error){window.KAISTEELInquiry.recover(status,form,compose,window.KAISTEELInquiry.errorMessage(error));}
finally{busy=false;button.disabled=false;button.textContent=label;}});});}());
