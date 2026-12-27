/* NOOR: direct, native-backed bubble customization page. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var bridge = window.AndroidUsage;
  var DEFAULT_COLOR = '#176B5B';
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
  var ICON_GROUPS_1=[{"id":"p1-1","name":"الصلاة","row":0},{"id":"p1-2","name":"المصحف","row":1},{"id":"p1-3","name":"الذكر","row":2},{"id":"p1-4","name":"التقويم","row":3},{"id":"p1-5","name":"القبلة","row":4},{"id":"p1-6","name":"الإعدادات","row":5},{"id":"p1-7","name":"المزيد","row":6},{"id":"p1-8","name":"المصحف","row":7},{"id":"p1-9","name":"التلاوة","row":8},{"id":"p1-10","name":"التفسير","row":9},{"id":"p1-11","name":"المظهر","row":10},{"id":"p1-12","name":"مواقيت الصلاة","row":11}], ICON_GROUPS_2=[{"id":"p2-1","name":"الصلاة والمواقيت","row":0},{"id":"p2-2","name":"المصحف","row":1},{"id":"p2-3","name":"القبلة والاتجاهات","row":2},{"id":"p2-4","name":"الأذكار والأدعية","row":3},{"id":"p2-5","name":"المناسبات الإسلامية","row":4},{"id":"p2-6","name":"التقويم","row":5},{"id":"p2-7","name":"الختمة","row":6},{"id":"p2-8","name":"الورد اليومي","row":7},{"id":"p2-9","name":"العلامات المرجعية","row":8},{"id":"p2-10","name":"البحث","row":9},{"id":"p2-11","name":"المفضلة","row":10},{"id":"p2-12","name":"الملاحظات","row":11},{"id":"p2-13","name":"المهام والعادات","row":12},{"id":"p2-14","name":"الأسرة","row":13},{"id":"p2-15","name":"التحليل والإحصاءات","row":14},{"id":"p2-16","name":"المساعد الذكي","row":15},{"id":"p2-17","name":"التحميلات","row":16},{"id":"p2-18","name":"الصوتيات والتلاوات","row":17},{"id":"p2-19","name":"تخصيص الفقاعات","row":18},{"id":"p2-20","name":"الثيمات والألوان","row":19},{"id":"p2-21","name":"النسخ الاحتياطي","row":20},{"id":"p2-22","name":"الإعدادات","row":21},{"id":"p2-23","name":"المزيد","row":22},{"id":"p2-24","name":"حول التطبيق","row":23}], iconPack=2, iconSelections={};
  function renderIconGallery(){var host=$('bubbleIconGroups');if(!host)return;var groups=iconPack===1?ICON_GROUPS_1:ICON_GROUPS_2;host.innerHTML='';groups.forEach(function(g){var row=document.createElement('div');row.className='bubble-icon-group';var title=document.createElement('strong');title.textContent=g.name;row.appendChild(title);var opts=document.createElement('div');opts.className='bubble-icon-options';for(var n=0;n<5;n++){var b=document.createElement('button');b.type='button';b.className='bubble-icon-option';b.dataset.pack=String(iconPack);b.dataset.group=g.id;b.dataset.option=String(n+1);var icon=document.createElement('span');icon.className='atlas-icon';icon.style.backgroundPosition=(n*25)+'% '+(g.row/(groups.length-1||1)*100)+'%';var ck=document.createElement('span');ck.className='chosen';ck.textContent='✓';var num=document.createElement('em');num.textContent=String(n+1);b.appendChild(ck);b.appendChild(icon);b.appendChild(num);if(iconSelections[g.id]===n+1)b.classList.add('selected');opts.appendChild(b);}row.appendChild(opts);host.appendChild(row);});}
  function loadIconSelections(){var saved=readJson('getBubbleIconSelectionsJson');if(saved&&typeof saved==='object')iconSelections=saved;try{iconSelections=Object.assign({},JSON.parse(localStorage.getItem('noorBubbleIconSelections')||'{}'),iconSelections);}catch(_){}renderIconGallery();}
  function saveIconSelections(){
    var payload=JSON.stringify(iconSelections), result=call('setBubbleIconSelectionsJson',payload), e=$('bubbleIconStatus');
    if(result==='saved'){
      try{localStorage.setItem('noorBubbleIconSelections',payload);}catch(_){}
      var verified=readJson('getBubbleIconSelectionsJson');
      if(JSON.stringify(verified)===JSON.stringify(iconSelections)){if(e)e.textContent='تم الحفظ وتطبيق الأيقونة على الفقاعة. ستظهر فور فتح قائمة الفقاعات.';}
      else if(e)e.textContent='تم إرسال الاختيار للهاتف؛ تعذر التحقق من المزامنة، أعيدي فتح صفحة التخصيص.';
    } else {
      if(e)e.textContent='لم يُحفظ الاختيار في Android. افتحي صفحة التخصيص من تطبيق نور ثم حاولي مجدداً.';
    }
  }

  function bind() {
    ['bubbleScale', 'bubbleAlpha'].forEach(function (id) {
      var el = $(id); if (el) el.addEventListener('input', outputs);
    });
    var gallery=$('bubbleIconGroups');if(gallery)gallery.addEventListener('click',function(e){var b=e.target.closest('.bubble-icon-option');if(!b)return;iconSelections[b.dataset.group]=Number(b.dataset.option);renderIconGallery();saveIconSelections();});document.querySelectorAll('[data-icon-pack]').forEach(function(b){b.addEventListener('click',function(){iconPack=Number(b.dataset.iconPack);document.querySelectorAll('[data-icon-pack]').forEach(function(x){x.classList.toggle('active',x===b);});renderIconGallery();});});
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
    loadIconSelections();
    load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
})();
