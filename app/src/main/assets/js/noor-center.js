/* NOOR searchable Islamic quick center: local-only, accessible focus management. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const sheet = $('noorCenter');
  if (!sheet) return;
  const search = $('noorCenterSearch');
  const empty = $('noorCenterEmpty');
  let returnFocus = null;
  const focusable = () => Array.from(sheet.querySelectorAll('button:not([disabled]),input:not([disabled]),[href],[tabindex]:not([tabindex="-1"])'))
    .filter((el) => !el.hidden && el.getClientRects().length);
  const open = () => {
    returnFocus = document.activeElement;
    sheet.classList.add('open');
    if (search) { search.value = ''; filter(''); search.focus(); }
  };
  const close = () => {
    sheet.classList.remove('open');
    (returnFocus && typeof returnFocus.focus === 'function' ? returnFocus : $('openNoorCenter'))?.focus();
  };
  function filter(value) {
    const query = String(value || '').trim().toLocaleLowerCase('ar');
    let shown = 0;
    sheet.querySelectorAll('.noor-center-link').forEach((button) => {
      const haystack = ((button.dataset.noorKey || '') + ' ' + button.textContent).toLocaleLowerCase('ar');
      const match = !query || haystack.includes(query);
      button.hidden = !match;
      if (match) shown++;
    });
    if (empty) empty.hidden = shown > 0;
    const group = $('noorCenterLinks');
    if (group) group.hidden = shown === 0;
  }
  $('openNoorCenter')?.addEventListener('click', open);
  $('noorCenterClose')?.addEventListener('click', close);
  $('noorCenterDone')?.addEventListener('click', close);
  search?.addEventListener('input', () => filter(search.value));
  sheet.addEventListener('click', (event) => { if (event.target === sheet) close(); });
  sheet.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const items = focusable();
    if (!items.length) { event.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sheet.classList.contains('open')) close();
  });
  sheet.querySelectorAll('[data-noor-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      const destination = button.getAttribute('data-noor-tab');
      if (!destination || !window.ALI || typeof window.ALI.tab !== 'function') return;
      close();
      window.ALI.tab(destination);
    });
  });
})();
