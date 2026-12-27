/* NOOR: direct, native-backed bubble customization page. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var bridge = window.AndroidUsage;
  var DEFAULT_COLOR = '#176B5B';
  var ICON_GROUPS = [
    ['prayer','الصلاة والمواقيت',['🕌','📿','🧎','🕋','⏰','🔔','🌙','☀️','🕰️','✨']],
    ['quran','المصحف الشريف',['📗','📖','📘','📚','🕋','🌿','✨','🪶','🔖','🟩']],
    ['adhkar','الأذكار والأدعية',['📿','🤲','☪️','🌙','📜','🌿','💚','✨','🕌','🪷']],
    ['calendar','التقويم',['🗓️','📅','🌙','⭐','✅','🕰️','📆','🎯','🕌','🌟']],
    ['qibla','القبلة والاتجاهات',['🧭','🕋','📍','🗺️','🌍','📌','🌐','🕌','⭐','🧭']],
    ['worship','الورد والختمة',['📖','📋','🔄','📚','🎯','🏅','🌿','✅','🕋','📗']],
    ['ask','المساعد الإسلامي',['🤖','💬','🧠','🎧','🗣️','✨','📚','💡','🕌','🌟']],
    ['content','إسلاميات ومناسبات',['🌙','🏮','🕌','⭐','🎁','📜','☪️','🌟','🕯️','🌿']],
    ['settings','الإعدادات',['⚙️','🛠️','🎚️','🔧','🧩','🔩','🎛️','🖌️','🔒','⚙️']],
    ['bubbleCustomize','تخصيص الفقاعات',['🎚️','🎨','🧩','🫧','⚙️','🖌️','🔘','🛠️','🌈','✨']],
    ['closeWindows','إغلاق النوافذ',['✖️','🚪','⬅️','🔚','⏹️','❎','🛑','↩️','🔻','➖']]
  ];
  var iconChoices = {};
  function readJson(method) {
    try {
      if (!bridge || typeof bridge[method] !== 'function') return {};
      var value = JSON.parse(bridge[method]() || '{}');
      return value && typeof value === 'object' ? value : {};
    } catch (_) { return {}; }
  }
  function call(method) {
    if (!bridge || typeof bridge[method] !== 'function') return undefined;
    try { return bridge[method].apply(bridge, Array.prototype.slice.call(arguments, 1)); }
    catch (_) { return undefined; }
  }
  function status(message, advanced) {
    var el = $(advanced ? 'bubbleAdvancedStatus' : 'bubbleConfigStatus');
    if (el) el.textContent = message;
  }
  function outputs() {
    if ($('bubbleScaleValue') && $('bubbleScale')) $('bubbleScaleValue').textContent = $('bubbleScale').value + '%';
    if ($('bubbleAlphaValue') && $('bubbleAlpha')) $('bubbleAlphaValue').textContent = $('bubbleAlpha').value + '%';
  }
  function load() {
    var extra = readJson('getBubbleExtrasJson');
    var behavior = readJson('getBubbleBehaviorJson');
    if ($('bubbleMainColor')) $('bubbleMainColor').value = /^#[0-9a-f]{6}$/i.test(extra.mainBubbleColor || '') ? extra.mainBubbleColor : DEFAULT_COLOR;
    if ($('bubbleSideIconStyle')) $('bubbleSideIconStyle').value = String(Number(extra.sideIconStyle) || 0);
    iconChoices = readJson('getBubbleIconChoicesJson'); renderIconGroups();
    if ($('bubbleScale')) $('bubbleScale').value = Number(extra.scalePercent) || 100;
    if ($('bubbleAlpha')) $('bubbleAlpha').value = Number(extra.alphaPercent) || 100;
    if ($('bubbleFree')) $('bubbleFree').checked = !!extra.freeMove;
    if ($('bubbleSingleTap')) $('bubbleSingleTap').value = behavior.singleTap || 'menu';
    if ($('bubbleDoubleTap')) $('bubbleDoubleTap').value = behavior.doubleTap || 'app';
    if ($('bubbleLongPress')) $('bubbleLongPress').value = behavior.longPress || 'voice';
    if ($('bubbleOrbitRadius')) $('bubbleOrbitRadius').value = Number(behavior.orbitRadiusDp) || 116;
    if ($('bubbleSideRotation')) $('bubbleSideRotation').checked = behavior.sideRotation !== false;
    if ($('bubbleSwipeAction')) $('bubbleSwipeAction').value = behavior.swipeAction || 'menu';
    if ($('bubbleHideGames')) $('bubbleHideGames').checked = !!behavior.hideGames;
    if ($('bubbleHideFullscreen')) $('bubbleHideFullscreen').checked = !!extra.hideFullscreen;
    if ($('bubbleHintsEnabled')) $('bubbleHintsEnabled').checked = extra.hintsEnabled !== false;
    if ($('bubbleMode')) $('bubbleMode').value = extra.mode || 'custom';
    var native = readJson('getNativeStatus');
    if ($('dashboardDrivingToggle')) $('dashboardDrivingToggle').checked = !!native.drivingMode;
    outputs();
    status('تم تحميل الإعدادات الحالية من الهاتف.', false);
    status(extra.status || (extra.accessibility ? 'إذن إمكانية الوصول مفعّل.' : 'إذن إمكانية الوصول غير مفعّل.'), true);
  }
  function save() {
    if (!bridge) { status('تعذر الاتصال بإعدادات Android. افتحي الصفحة من تطبيق نور.', false); return; }
    call('setMainBubbleColor', $('bubbleMainColor') ? $('bubbleMainColor').value : DEFAULT_COLOR);
    call('setBubbleSideIconStyle', Number($('bubbleSideIconStyle') ? $('bubbleSideIconStyle').value : 0));
    call('setBubbleIconChoicesJson', JSON.stringify(iconChoices));
    call('setBubbleAppearance',
      Number($('bubbleScale') && $('bubbleScale').value) || 100,
      Number($('bubbleAlpha') && $('bubbleAlpha').value) || 100,
      !!($('bubbleFree') && $('bubbleFree').checked));
    call('setBubbleBehavior',
      $('bubbleSingleTap') ? $('bubbleSingleTap').value : 'menu',
      $('bubbleDoubleTap') ? $('bubbleDoubleTap').value : 'app',
      $('bubbleLongPress') ? $('bubbleLongPress').value : 'voice',
      Number($('bubbleOrbitRadius') && $('bubbleOrbitRadius').value) || 116,
      !!($('bubbleSideRotation') && $('bubbleSideRotation').checked));
    call('setBubbleSwipeAction', $('bubbleSwipeAction') ? $('bubbleSwipeAction').value : 'menu');
    call('setBubbleHintsEnabled', !!($('bubbleHintsEnabled') && $('bubbleHintsEnabled').checked));
    call('setHideBubbleInFullscreen', !!($('bubbleHideGames') && $('bubbleHideGames').checked));
    var hideResult = call('setHideFullscreen', !!($('bubbleHideFullscreen') && $('bubbleHideFullscreen').checked));
    call('setDrivingMode', !!($('dashboardDrivingToggle') && $('dashboardDrivingToggle').checked));
    var modeResult = call('setBubbleMode', $('bubbleMode') ? $('bubbleMode').value : 'custom');
    if (hideResult === 'needs-access') status('تم حفظ الخيار، لكن يلزم تفعيل إذن إمكانية الوصول لإخفاء الفقاعة بملء الشاشة.', false);
    else if (modeResult === 'unsupported') status('فقاعات Android الرسمية غير مدعومة على هذا الإصدار؛ اختاري الفقاعة المخصصة.', false);
    else if (modeResult === 'needs-settings') status('أكملي إعداد فقاعات Android من نافذة الإعدادات التي فُتحت.', false);
    else status('تم حفظ تخصيص الفقاعة وتطبيق الإعدادات على الهاتف.', false);
  }
  function renderIconGroups() {
    var host = $('bubbleIconGroups'); if (!host) return;
    host.innerHTML = '';
    ICON_GROUPS.forEach(function (group) {
      var section=document.createElement('section'); section.className='bubble-icon-group';
      var title=document.createElement('h4'); title.textContent=group[1]; section.appendChild(title);
      var grid=document.createElement('div'); grid.className='bubble-icon-options';
      group[2].forEach(function(glyph,index){
        var button=document.createElement('button'); button.type='button'; button.className='bubble-icon-option';
        button.setAttribute('aria-pressed',String(Number(iconChoices[group[0]])===index));
        button.innerHTML='<span class="bubble-icon-glyph"></span><small>'+(index+1)+'</small><span class="bubble-icon-check">✓</span>';
        button.querySelector('.bubble-icon-glyph').textContent=glyph;
        if(Number(iconChoices[group[0]])===index)button.classList.add('selected');
        button.addEventListener('click',function(){
          iconChoices[group[0]]=index;
          Array.prototype.forEach.call(grid.children,function(item,n){item.classList.toggle('selected',n===index);item.setAttribute('aria-pressed',String(n===index));});
          var note=$('bubbleIconStatus');if(note)note.textContent='تم اختيار الشكل '+(index+1)+' لـ '+group[1]+'. اضغط حفظ لتطبيقه.';
        });
        grid.appendChild(button);
      });
      section.appendChild(grid);host.appendChild(section);
    });
  }
  function bind() {
    ['bubbleScale', 'bubbleAlpha'].forEach(function (id) {
      var el = $(id); if (el) el.addEventListener('input', outputs);
    });
    var saveButton = $('bubbleConfigSave');
    if (saveButton) saveButton.addEventListener('click', save);
    var resetButton = $('bubbleMainColorReset');
    if (resetButton) resetButton.addEventListener('click', function () {
      if ($('bubbleMainColor')) $('bubbleMainColor').value = DEFAULT_COLOR;
      call('setMainBubbleColor', DEFAULT_COLOR);
      status('أُعيد لون الفقاعة إلى اللون الأخضر الافتراضي. اضغطي حفظ لتطبيق بقية التغييرات.', false);
    });
    var full = $('bubbleFullscreenPermission');
    if (full) full.addEventListener('click', function () { call('openFullscreenAccessibilitySettings'); });
    var usage = $('bubbleUsagePermission');
    if (usage) usage.addEventListener('click', function () { call('requestUsagePermission'); });
    var system = $('bubbleSystemSettings');
    if (system) system.addEventListener('click', function () { call('openSystemBubbleSettings'); });
    document.addEventListener('alislah:tab', function (event) {
      if (event.detail === 'bubbleCustomize') load();
    });
    load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
})();
