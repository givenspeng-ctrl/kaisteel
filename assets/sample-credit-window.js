(function () {
  'use strict';
  // The approved deposit window ends at midnight HKT on 1 January 2027.
  // Closing new applications does not cancel credit rights under eligible orders.
  var end = Date.parse('2026-12-31T16:00:00Z');
  if (Date.now() < end) return;
  document.querySelectorAll('[data-sample-credit-status]').forEach(function (notice) {
    notice.textContent = 'The 2026 sample-credit deposit window closed on 31 December 2026 (HKT). Ask for current sample terms. Previously eligible orders remain governed by their agreed credit conditions; no extension is announced here.';
    notice.setAttribute('data-window-state', 'closed');
  });
  document.querySelectorAll('[data-sample-credit-promo]').forEach(function (promo) {
    var title = promo.querySelector('.sample-copy strong');
    var copy = promo.querySelector('.sample-copy span');
    var button = promo.querySelector('a.btn');
    if (title) title.textContent = '2026 sample-credit deposit window closed';
    if (copy) copy.textContent = 'The deposit window ended on 31 December 2026 (HKT). Previously eligible orders retain their agreed credit conditions. Contact KAISTEEL for current sample terms; a new enquiry does not establish eligibility or an extension.';
    if (button) button.textContent = 'Request Current Sample Terms';
    promo.setAttribute('data-window-state', 'closed');
  });
}());
