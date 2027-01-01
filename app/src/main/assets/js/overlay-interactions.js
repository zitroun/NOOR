/* Reliable controls for NOOR floating WebView windows.
   Native HTML select popups can fail when the WebView is hosted in an
   TYPE_APPLICATION_OVERLAY window. Use an in-page chooser in overlay mode. */
(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('noorOverlay') !== '1') return;

  var activeSelect = null;
  var layer = document.createElement('div');
  layer.id = 'noorOverlaySelectLayer';
  layer.setAttribute('role', 'presentation');
  layer.innerHTML =
    '<div class="noor-select-shade"></div>' +
    '<section class="noor-select-dialog" role="dialog" aria-modal="true" aria-label="اختيار">' +
      '<div class="noor-select-head"><strong class="noor-select-title">اختيار</strong>' +
      '<button type="button" class="noor-select-close" aria-label="إغلاق">×</button></div>' +
      '<input class="noor-select-search" type="search" placeholder="ابحثي في الخيارات…" aria-label="بحث" />' +
      '<div class="noor-select-options" role="listbox"></div>' +
    '</section>';
  var style = document.createElement('style');
  style.textContent = `
    #noorOverlaySelectLayer{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;padding:14px;box-sizing:border-box}
    #noorOverlaySelectLayer.open{display:flex}
    #noorOverlaySelectLayer .noor-select-shade{position:absolute;inset:0;background:rgba(12,28,22,.48)}
    #noorOverlaySelectLayer .noor-select-dialog{position:relative;z-index:1;width:100%;max-width:420px;max-height:82vh;width:min(100%,420px);max-height:min(82vh,680px);display:flex;flex-direction:column;overflow:hidden;background:#fff;color:#183c30;border:1px solid #d4e3db;border-radius:18px;box-shadow:0 18px 55px rgba(0,0,0,.28);padding:12px;box-sizing:border-box}
    #noorOverlaySelectLayer .noor-select-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:2px 2px 10px}
    #noorOverlaySelectLayer .noor-select-title{font-size:15px}
    #noorOverlaySelectLayer .noor-select-close{width:36px;height:36px;border:0;border-radius:10px;background:#edf4f0;color:#176b5b;font-size:25px}
    #noorOverlaySelectLayer .noor-select-search{width:100%;box-sizing:border-box;border:1px solid #cbdcd2;border-radius:11px;padding:11px;margin:0 0 8px;background:#f9fcfa;color:#183c30;font:inherit}
    #noorOverlaySelectLayer .noor-select-options{overflow:auto;overscroll-behavior:contain;min-height:40px}
    #noorOverlaySelectLayer .noor-select-option{display:block;width:100%;text-align:start;border:0;border-bottom:1px solid #edf2ef;background:#fff;color:#23463a;padding:12px 10px;font:inherit;min-height:44px}
    #noorOverlaySelectLayer .noor-select-option[aria-selected=true]{background:#e8f3ed;color:#125b49;font-weight:700}
    #noorOverlaySelectLayer .noor-select-empty{padding:18px;text-align:center;color:#718078}
    .noor-overlay-select-trigger{display:block;width:100%;min-height:42px;margin:0;box-sizing:border-box;border:1px solid #cbdcd2;border-radius:11px;padding:9px 38px 9px 12px;background:#fff;color:#23463a;font:inherit;text-align:start;position:relative;white-space:normal}
    .noor-overlay-select-trigger:after{content:'⌄';position:absolute;inset-inline-end:12px;top:50%;transform:translateY(-55%);font-size:18px;color:#176b5b}
    .noor-overlay-select-trigger:focus-visible{outline:2px solid #176b5b;outline-offset:2px}
  `;
  document.head.appendChild(style);
  document.body.appendChild(layer);

  var title = layer.querySelector('.noor-select-title');
  var search = layer.querySelector('.noor-select-search');
  var optionsBox = layer.querySelector('.noor-select-options');
  function optionLabel(option) { return (option.textContent || '').trim(); }
  function close() {
    layer.classList.remove('open');
    if (activeSelect && activeSelect._noorTrigger) activeSelect._noorTrigger.focus();
    activeSelect = null;
  }
  function renderOptions(filter) {
    if (!activeSelect) return;
    var q = String(filter || '').trim().toLocaleLowerCase();
    optionsBox.textContent = '';
    var count = 0;
    Array.prototype.forEach.call(activeSelect.options, function (option) {
      if (option.disabled) return;
      var label = optionLabel(option);
      if (q && label.toLocaleLowerCase().indexOf(q) < 0) return;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'noor-select-option';
      button.textContent = label || '—';
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', String(option.value === activeSelect.value));
      button.addEventListener('click', function () {
        activeSelect.value = option.value;
        activeSelect.dispatchEvent(new Event('input', { bubbles: true }));
        activeSelect.dispatchEvent(new Event('change', { bubbles: true }));
        syncTrigger(activeSelect);
        close();
      });
      optionsBox.appendChild(button);
      count++;
    });
    if (!count) {
      var empty = document.createElement('div');
      empty.className = 'noor-select-empty';
      empty.textContent = activeSelect && activeSelect.options.length ? 'لا توجد نتائج مطابقة.' : 'لا توجد خيارات متاحة حالياً.';
      optionsBox.appendChild(empty);
    }
  }
  function open(select) {
    activeSelect = select;
    title.textContent = select.getAttribute('aria-label') ||
      (select.closest('label') && select.closest('label').querySelector('span') && select.closest('label').querySelector('span').textContent.trim()) ||
      'اختاري خيارًا';
    search.value = '';
    search.style.display = select.options.length > 8 ? 'block' : 'none';
    renderOptions('');
    layer.classList.add('open');
    var selected = optionsBox.querySelector('[aria-selected=true]');
    if (selected) selected.scrollIntoView({ block: 'nearest' });
    if (search.style.display !== 'none') search.focus();
  }
  function syncTrigger(select) {
    if (select._noorTrigger) {
      var option = select.options[select.selectedIndex];
      select._noorTrigger.textContent = option ? optionLabel(option) : 'اختاري…';
      select._noorTrigger.disabled = select.disabled;
      select._noorTrigger.setAttribute('aria-expanded', String(activeSelect === select && layer.classList.contains('open')));
    }
  }
  function enhance(select) {
    if (!(select instanceof HTMLSelectElement) || select.multiple || select.dataset.noorOverlaySelect === '1') return;
    select.dataset.noorOverlaySelect = '1';
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'noor-overlay-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', function () { if (!select.disabled) open(select); });
    select._noorTrigger = trigger;
    select.insertAdjacentElement('beforebegin', trigger);
    select.style.setProperty('display', 'none', 'important');
    select.addEventListener('change', function () { syncTrigger(select); });
    if (window.MutationObserver) {
      new MutationObserver(function () { syncTrigger(select); }).observe(select, { childList: true, subtree: true, attributes: true });
    }
    syncTrigger(select);
  }
  function enhanceAll(root) {
    (root || document).querySelectorAll('select:not([multiple])').forEach(enhance);
  }

  layer.querySelector('.noor-select-close').addEventListener('click', close);
  layer.querySelector('.noor-select-shade').addEventListener('click', close);
  search.addEventListener('input', function () { renderOptions(search.value); });
  document.addEventListener('keydown', function (event) {
    if (!layer.classList.contains('open')) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
  });
  document.addEventListener('alislah:tab', function () { enhanceAll(document); setTimeout(function () { document.querySelectorAll('select[data-noor-overlay-select="1"]').forEach(syncTrigger); }, 0); });
  enhanceAll(document);
  if (window.MutationObserver) {
    new MutationObserver(function (records) {
      records.forEach(function (record) {
        record.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) enhanceAll(node);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();
