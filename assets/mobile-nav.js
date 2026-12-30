(function () {
  const menu = document.getElementById('primary-navigation');
  const button = document.querySelector('button[aria-controls="primary-navigation"]');
  if (!menu || !button) return;
  const nav = menu.parentElement;
  const actions = nav.querySelector('.nav-actions');
  const media = window.matchMedia('(max-width: 1000px)');

  function setOpen(open, restoreFocus = false) {
    menu.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    if (restoreFocus) button.focus();
  }

  function layout() {
    setOpen(false);
    if (!actions) return;
    if (media.matches) {
      nav.insertBefore(button, menu);
      menu.append(actions);
    } else {
      nav.append(button);
      nav.insertBefore(actions, button);
    }
  }

  button.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || !media.matches) return;
    setOpen(false);
    if (event.detail === 0 && link.getAttribute('href').startsWith('#')) {
      const target = document.getElementById(link.hash.slice(1));
      if (target) requestAnimationFrame(() => {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({preventScroll: true});
      });
    }
  });
  function dismissOutside(event) {
    if (menu.classList.contains('open') && !nav.contains(event.target)) setOpen(false);
  }
  // Capture touch before click synthesis; also support mouse, stylus and assistive clicks.
  document.addEventListener('pointerdown', dismissOutside, true);
  document.addEventListener('touchstart', dismissOutside, {capture: true, passive: true});
  document.addEventListener('click', dismissOutside, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('open')) setOpen(false, true);
  });
  media.addEventListener('change', layout);
  layout();
})();
