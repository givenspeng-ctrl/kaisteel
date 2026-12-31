(function(){
 'use strict';
 // Campaign attribution travels only through internal CTA links, no cookies/storage/network.
 var allowed={utm_source:['email','linkedin','instagram','facebook'],utm_medium:['email','organic_social','referral'],utm_campaign:['b2b_acquisition'],utm_content:['dealer_program','retail_partnership','bio','customer_reply']};
 var query=new URLSearchParams(window.location.search);
 document.querySelectorAll('a[data-partner-cta],a[data-partner-compare]').forEach(function(link){
  var url=new URL(link.href,window.location.href);
  if(url.origin!==window.location.origin)return;
  Object.keys(allowed).forEach(function(k){var v=query.get(k);if(allowed[k].indexOf(v)!==-1)url.searchParams.set(k,v);});
  link.href=url.pathname+url.search+url.hash;
 });
}());
