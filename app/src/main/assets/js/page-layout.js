/* NOOR page layout: accessible, persistent collapsible secondary panels. */
(function () {
  'use strict';
  const STORAGE_KEY = 'noor_panel_state_v1';
  const SKIP_IDS = new Set(['ramadanCard', 'fridayCard', 'nativePanel']);
  const readState = () => {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (_) { return {}; }
  };
  let savedState = readState();
  const writeState = () => {
    try {
      const keys = Object.keys(savedState);
      while (keys.length > 160) delete savedState[keys.shift()];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedState));
    } catch (_) { /* Storage may be disabled; folding still works in memory. */ }
  };
  const titleOf = (panel) => {
    const h = panel.querySelector(':scope > h3, :scope > .row h3, :scope > div.row h3');
    return h ? h.textContent.trim().replace(/\s+/g, ' ') : '';
  };
  const safeId = (value) => String(value).replace(/[^\w\u0600-\u06FF-]/g, '-').replace(/-+/g, '-').slice(0, 80);
  function enhance(panel) {
    if (!panel || panel.dataset.foldReady === '1' || panel.closest('#settings') || panel.classList.contains('chat')) return;
    if (SKIP_IDS.has(panel.id) || panel.closest('#bubbleAction')) return;
    if (panel.querySelector('form#taskForm, form#habitForm, form#chatForm, form#behaviorForm, form#childSiteForm')) return;
    const title = titleOf(panel);
    if (!title) return;
    const view = panel.closest('.view');
    if (!view) return;
    const siblingPanels = Array.from((panel.parentElement || view).children).filter(el => el.classList && el.classList.contains('panel') && titleOf(el));
    if (siblingPanels[0] === panel) return; // Keep the primary working card visible.
    const header = panel.firstElementChild && panel.firstElementChild.matches('.row') && panel.firstElementChild.querySelector('h3')
      ? panel.firstElementChild
      : panel.querySelector(':scope > h3');
    if (!header) return;
    const stablePart = panel.id || ('panel-' + Math.max(0, siblingPanels.indexOf(panel)));
    const key = [view.id || 'view', stablePart, title].join('|');
    const bodyId = 'fold-' + safeId(key);
    const body = document.createElement('div');
    body.className = 'panel-fold-content';
    body.id = bodyId;
    let node = header.nextSibling;
    while (node) {
      const next = node.nextSibling;
      body.appendChild(node);
      node = next;
    }
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'panel-fold-toggle';
    toggle.setAttribute('aria-controls', bodyId);
    toggle.textContent = 'عرض';
    const apply = (open, persist) => {
      panel.classList.toggle('panel-expanded', open);
      body.hidden = !open;
      toggle.textContent = open ? 'طي القسم' : 'عرض القسم';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', (open ? 'طي' : 'عرض') + ' قسم ' + title);
      if (persist) { savedState[key] = open; writeState(); }
    };
    toggle.addEventListener('click', () => apply(!panel.classList.contains('panel-expanded'), true));
    header.appendChild(toggle);
    panel.appendChild(body);
    panel.classList.add('panel-collapsible');
    panel.dataset.foldReady = '1';
    apply(savedState[key] === true, false);
  }
  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches('.view .panel')) enhance(root);
    root.querySelectorAll('.view .panel').forEach(enhance);
  }
  function init() {
    scan(document);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.target && record.target.nodeType === 1) scan(record.target);
        for (const node of record.addedNodes) if (node.nodeType === 1) scan(node);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
