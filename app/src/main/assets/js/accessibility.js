/* NOOR accessibility preferences: local-only, no external data. */
(function () {
  'use strict';
  const KEY = 'noor_accessibility_v1';
  const ids = { large: 'noorLargeTargets', contrast: 'noorHighContrast', oneHand: 'noorOneHanded' };
  const classes = { large: 'noor-large-targets', contrast: 'noor-high-contrast', oneHand: 'noor-one-handed' };
  function read() { try { const x = JSON.parse(localStorage.getItem(KEY) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (_) { return {}; } }
  function apply(state) {
    Object.keys(classes).forEach((k) => document.body.classList.toggle(classes[k], state[k] === true));
    Object.keys(ids).forEach((k) => { const el = document.getElementById(ids[k]); if (el) el.checked = state[k] === true; });
  }
  function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} }
  document.addEventListener('DOMContentLoaded', () => {
    const state = read(); apply(state);
    Object.keys(ids).forEach((k) => {
      const el = document.getElementById(ids[k]);
      if (!el) return;
      el.addEventListener('change', () => { state[k] = el.checked; save(state); apply(state); });
    });
  }, { once: true });
})();
