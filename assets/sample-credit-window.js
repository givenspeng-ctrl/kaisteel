(function () {
  'use strict';
  var start = Date.parse('2026-12-31T16:00:00Z');
  var end = Date.parse('2027-12-31T16:00:00Z');
  var now = Date.now();
  var state = now < start ? 'upcoming' : now < end ? 'open' : 'closed';
  var notice = state === 'upcoming' ? '2027 Dealer Launch Program opens 1 January 2027, 00:00 HKT. Enquiries welcome now; eligible first-order deposits are received 1 January–31 December 2027 (HKT). Subject to written terms.' : state === 'open' ? '2027 Dealer Launch Program: eligible first-order deposits received 1 January–31 December 2027 (HKT). Subject to written quotation and program terms.' : 'The 2027 first-order deposit window closed on 31 December 2027 (HKT). Ask for current sample terms. No automatic renewal; agreed terms and applicable rights remain unaffected.';
  document.querySelectorAll('[data-sample-credit-status]').forEach(function (el) {
    el.textContent = notice;
    el.setAttribute('data-window-state', state);
  });
  document.querySelectorAll('[data-sample-credit-promo]').forEach(function (promo) {
    var message = promo.querySelector('[data-sample-window-message]');
    var button = promo.querySelector('a.btn');
    if (message) message.textContent = state === 'upcoming' ? 'Program opens 1 January 2027, 00:00 HKT; first-order deposits through 31 December 2027.' : state === 'open' ? 'Eligible first-order deposits: 1 January–31 December 2027 (HKT).' : 'The 2027 deposit window is closed. Ask for current sample terms; no automatic renewal.';
    if (button && state === 'closed') button.textContent = 'Request Current Sample Terms';
    promo.setAttribute('data-window-state', state);
  });
}());
