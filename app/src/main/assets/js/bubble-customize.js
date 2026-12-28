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
    if ($('bubbleIconColor')) $('bubbleIconColor').value = /^#[0-9a-f]{6}$/i.test(extra.bubbleIconColor || '') ? extra.bubbleIconColor : DEFAULT_COLOR;
    if ($('bubbleIconColorChoices')) $('bubbleIconColorChoices').querySelectorAll('[data-icon-color]').forEach(function(b){b.classList.toggle('active',String(b.dataset.iconColor).toLowerCase()===String(extra.bubbleIconColor||DEFAULT_COLOR).toLowerCase())});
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
    call('setBubbleIconColor', $('bubbleIconColor') ? $('bubbleIconColor').value : DEFAULT_COLOR);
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
  var VECTOR_ICON_PATHS = {
    "prayer": ["M18 82 H82","M24 76 V48 C24 31 35 20 50 16 C65 20 76 31 76 48 V76","M34 76 V49 C34 38 41 31 50 28 C59 31 66 38 66 49 V76","M41 60 L50 51 L59 60 M50 51 V72"],
    "quran": ["M14 27 C27 22 40 25 50 34 C60 25 73 22 86 27 V76 C72 71 60 74 50 83 C40 74 28 71 14 76 Z","M50 34 V83","M22 40 C31 37 39 40 45 45 M22 53 C31 50 39 53 45 58","M55 45 C61 40 69 37 78 40 M55 58 C61 53 69 50 78 53"],
    "qibla": ["M50 12 C29 12 12 29 12 50 C12 71 29 88 50 88 C71 88 88 71 88 50 C88 29 71 12 50 12 Z","M50 24 L63 53 L50 76 L37 53 Z","M50 24 V15 M50 85 V76 M15 50 H24 M76 50 H85"],
    "adhkar": ["M50 16 C69 16 84 31 84 50 C84 69 69 84 50 84 C31 84 16 69 16 50 C16 31 31 16 50 16 Z","M50 27 C63 27 73 37 73 50 C73 63 63 73 50 73 C37 73 27 63 27 50 C27 37 37 27 50 27 Z","M50 16 V8 M50 84 V92 M16 50 H8 M84 50 H92","M38 48 C42 42 48 40 54 42 C59 44 62 49 62 54"],
    "events": ["M65 15 C48 16 36 31 36 49 C36 66 49 80 67 82 C55 90 37 87 25 74 C11 59 14 34 30 21 C40 13 54 11 65 15 Z","M73 21 L77 32 L89 36 L77 41 L73 53 L69 41 L57 36 L69 32 Z"],
    "calendar": ["M23 23 H77 C81 23 84 26 84 30 V78 C84 82 81 85 77 85 H23 C19 85 16 82 16 78 V30 C16 26 19 23 23 23 Z","M16 39 H84 M32 15 V31 M68 15 V31","M29 52 H38 M47 52 H56 M65 52 H72 M29 67 H38 M47 67 H56"],
    "khatma": ["M20 26 C31 21 42 23 50 31 C58 23 69 21 80 26 V75 C68 71 58 74 50 82 C42 74 32 71 20 75 Z","M50 31 V82","M33 46 L42 55 L60 37 M58 66 L66 74 L80 58"],
    "wird": ["M28 17 H72 V86 L50 72 L28 86 Z","M50 62 C39 54 39 42 48 34 C59 39 62 51 50 62 Z","M50 61 C52 49 58 43 67 40"],
    "bookmark": ["M28 16 H72 C75 16 77 18 77 21 V85 L50 69 L23 85 V21 C23 18 25 16 28 16 Z","M36 34 H64 M36 46 H58"],
    "search": ["M45 17 C29 17 17 29 17 45 C17 61 29 73 45 73 C61 73 73 61 73 45 C73 29 61 17 45 17 Z","M66 66 L86 86","M35 45 C35 39 39 35 45 35"],
    "favorite": ["M50 82 L19 53 C5 39 15 17 33 17 C42 17 48 22 50 29 C54 22 60 17 69 17 C87 17 95 39 81 53 Z","M29 39 C30 31 36 27 42 29"],
    "notes": ["M26 16 H62 L78 32 V80 C78 84 75 87 71 87 H26 C22 87 20 84 20 80 V23 C20 19 22 16 26 16 Z","M62 16 V33 H78","M32 47 H66 M32 59 H66 M32 71 H55","M63 75 L78 60 L84 66 L69 81 L60 84 Z"],
    "tasks": ["M25 22 H75 C79 22 82 25 82 29 V77 C82 81 79 84 75 84 H25 C21 84 18 81 18 77 V29 C18 25 21 22 25 22 Z","M30 39 L35 44 L43 34 M50 40 H70 M30 61 L35 66 L43 56 M50 62 H70"],
    "family": ["M50 38 C41 38 35 31 35 23 C35 15 41 10 50 10 C59 10 65 15 65 23 C65 31 59 38 50 38 Z","M18 48 C18 39 25 34 33 34 C39 34 44 37 46 43 M82 48 C82 39 75 34 67 34 C61 34 56 37 54 43","M19 84 C20 62 31 51 50 51 C69 51 80 62 81 84","M8 82 C9 66 16 58 29 56 M92 82 C91 66 84 58 71 56"],
    "analytics": ["M16 82 H86 M20 78 V56 H34 V78 M43 78 V40 H57 V78 M66 78 V22 H80 V78","M20 43 L43 29 L60 36 L82 15 M70 15 H82 V27"],
    "assistant": ["M18 22 C18 18 21 15 25 15 H75 C79 15 82 18 82 22 V62 C82 66 79 69 75 69 H48 L31 83 V69 H25 C21 69 18 66 18 62 Z","M50 25 L54 36 L65 40 L54 44 L50 55 L46 44 L35 40 L46 36 Z","M69 76 L72 82 L79 85 L72 88 L69 94 L66 88 L59 85 L66 82 Z"],
    "downloads": ["M50 13 V62 M32 45 L50 63 L68 45","M18 63 V79 C18 83 21 86 25 86 H75 C79 86 82 83 82 79 V63","M35 74 H65"],
    "audio": ["M18 43 H31 L49 28 V72 L31 57 H18 Z","M60 38 C68 45 68 55 60 62 M69 27 C84 39 84 61 69 73","M31 57 L37 76"],
    "customize": ["M18 27 H82 M18 50 H82 M18 73 H82","M35 18 V36 M64 41 V59 M45 64 V82","M28 27 C28 23 31 20 35 20 C39 20 42 23 42 27 C42 31 39 34 35 34 C31 34 28 31 28 27 Z","M57 50 C57 46 60 43 64 43 C68 43 71 46 71 50 C71 54 68 57 64 57 C60 57 57 54 57 50 Z"],
    "themes": ["M50 15 C29 15 15 29 15 49 C15 69 30 84 50 84 H61 C67 84 70 77 66 72 C62 67 66 62 73 62 C82 62 86 55 84 46 C81 27 67 15 50 15 Z","M34 37 C37 33 43 33 46 37 C49 41 47 47 42 49 C36 51 30 43 34 37 Z","M57 31 C60 27 66 27 69 31 C72 35 70 41 65 43 C59 45 53 37 57 31 Z","M59 57 C62 53 68 53 71 57"],
    "backup": ["M28 70 C16 70 11 62 13 52 C14 42 22 36 32 36 C36 22 48 15 61 19 C71 21 77 29 78 39 C88 40 92 47 91 56 C90 65 83 70 73 70 Z","M50 37 V62 M39 51 L50 62 L61 51","M28 80 H72"],
    "settings": ["M50 14 V24 M50 76 V86 M14 50 H24 M76 50 H86","M25 25 L32 32 M68 68 L75 75 M75 25 L68 32 M32 68 L25 75","M50 29 C38 29 29 38 29 50 C29 62 38 71 50 71 C62 71 71 62 71 50 C71 38 62 29 50 29 Z","M50 41 C45 41 41 45 41 50 C41 55 45 59 50 59 C55 59 59 55 59 50 C59 45 55 41 50 41 Z"],
    "more": ["M20 20 H38 V38 H20 Z M44 20 H62 V38 H44 Z M68 20 H86 V38 H68 Z","M20 44 H38 V62 H20 Z M44 44 H62 V62 H44 Z M68 44 H86 V62 H68 Z","M20 68 H38 V86 H20 Z M44 68 H62 V86 H44 Z M68 68 H86 V86 H68 Z"],
    "about": ["M50 12 C29 12 12 29 12 50 C12 71 29 88 50 88 C71 88 88 71 88 50 C88 29 71 12 50 12 Z","M50 43 V70 M50 29 V31"],
    "tafsir": ["M13 29 C26 24 39 27 50 36 C61 27 74 24 87 29 V76 C74 72 61 75 50 84 C39 75 26 72 13 76 Z","M50 36 V84","M68 40 C59 40 53 46 53 55 C53 64 59 70 68 70 C77 70 83 64 83 55 C83 46 77 40 68 40 Z","M78 66 L90 79"],
    "prayer-times": ["M50 13 C30 13 14 29 14 49 C14 69 30 85 50 85 C70 85 86 69 86 49 C86 29 70 13 50 13 Z","M50 28 V50 L67 60","M50 8 V14 M92 49 H86"]
  };
  // Five genuinely different vector silhouettes, not five recolors of one glyph.
  function iconVariantFrame(choice) {
    if (choice === 2) return ["M50 5 C25 5 5 25 5 50 C5 75 25 95 50 95 C75 95 95 75 95 50 C95 25 75 5 50 5 Z"];
    if (choice === 3) return ["M50 4 L96 50 L50 96 L4 50 Z"];
    if (choice === 4) return ["M24 5 H76 L95 50 L76 95 H24 L5 50 Z"];
    if (choice === 5) return ["M50 4 C61 17 75 15 84 25 C83 39 96 44 96 50 C96 61 83 67 84 78 C75 86 61 84 50 96 C39 84 25 86 16 78 C17 67 4 61 4 50 C4 44 17 39 16 25 C25 15 39 17 50 4 Z"];
    return [];
  }
  function iconVariantAccent(choice) {
    if(choice===2)return ["M72 14 L75 22 L83 25 L75 28 L72 36 L69 28 L61 25 L69 22 Z"];
    if(choice===3)return ["M50 65 L59 74 L50 83 L41 74 Z"];
    if(choice===4)return ["M18 50 H29 M71 50 H82 M50 18 V29"];
    if(choice===5)return ["M70 18 C61 18 55 25 55 34 C55 43 62 49 71 48 C66 54 58 58 49 58 C36 58 26 48 26 35 C26 22 36 12 49 12 C57 12 65 14 70 18 Z"];
    return [];
  }
  function iconVariantTransform(choice){return choice===2?"translate(16 16) scale(.68)":choice===3?"rotate(45 50 50) translate(14 14) scale(.72)":choice===4?"translate(100 0) scale(-.72 .72) translate(14 14)":choice===5?"skewX(9) translate(16 16) scale(.68)":""}
  function iconVariantPaths(iconName, choice) {
    var base = (VECTOR_ICON_PATHS[iconName] || []).slice();
    if (choice <= 1) return base;
    return base.concat(iconVariantAccent(choice),iconVariantFrame(choice));
  }
  window.NOOR_BUBBLE_VECTORS = VECTOR_ICON_PATHS;
  window.NOOR_BUBBLE_ICON_VARIANTS = iconVariantPaths;
  var ICON_GROUPS_1 = [{"id":"p1-1","name":"الصلاة","icon":"prayer"},{"id":"p1-2","name":"المصحف","icon":"quran"},{"id":"p1-3","name":"الذكر","icon":"adhkar"},{"id":"p1-4","name":"التقويم","icon":"calendar"},{"id":"p1-5","name":"القبلة","icon":"qibla"},{"id":"p1-6","name":"الإعدادات","icon":"settings"},{"id":"p1-7","name":"المزيد","icon":"more"},{"id":"p1-8","name":"المصحف","icon":"quran"},{"id":"p1-9","name":"التلاوة","icon":"audio"},{"id":"p1-10","name":"التفسير","icon":"tafsir"},{"id":"p1-11","name":"المظهر","icon":"themes"},{"id":"p1-12","name":"مواقيت الصلاة","icon":"prayer-times"}];
  var ICON_GROUPS_2 = [{"id":"p2-1","name":"الصلاة والمواقيت","icon":"prayer"},{"id":"p2-2","name":"المصحف","icon":"quran"},{"id":"p2-3","name":"القبلة والاتجاهات","icon":"qibla"},{"id":"p2-4","name":"الأذكار والأدعية","icon":"adhkar"},{"id":"p2-5","name":"المناسبات الإسلامية","icon":"events"},{"id":"p2-6","name":"التقويم","icon":"calendar"},{"id":"p2-7","name":"الختمة","icon":"khatma"},{"id":"p2-8","name":"الورد اليومي","icon":"wird"},{"id":"p2-9","name":"العلامات المرجعية","icon":"bookmark"},{"id":"p2-10","name":"البحث","icon":"search"},{"id":"p2-11","name":"المفضلة","icon":"favorite"},{"id":"p2-12","name":"الملاحظات","icon":"notes"},{"id":"p2-13","name":"المهام والعادات","icon":"tasks"},{"id":"p2-14","name":"الأسرة","icon":"family"},{"id":"p2-15","name":"التحليل والإحصاءات","icon":"analytics"},{"id":"p2-16","name":"المساعد الذكي","icon":"assistant"},{"id":"p2-17","name":"التحميلات","icon":"downloads"},{"id":"p2-18","name":"الصوتيات والتلاوات","icon":"audio"},{"id":"p2-19","name":"تخصيص الفقاعات","icon":"customize"},{"id":"p2-20","name":"الثيمات والألوان","icon":"themes"},{"id":"p2-21","name":"النسخ الاحتياطي","icon":"backup"},{"id":"p2-22","name":"الإعدادات","icon":"settings"},{"id":"p2-23","name":"المزيد","icon":"more"},{"id":"p2-24","name":"حول التطبيق","icon":"about"}];
  var iconAliases={
    'p2-1':['p2-1','p1-1','p1-12'],'p1-1':['p2-1','p1-1','p1-12'],'p1-12':['p2-1','p1-1','p1-12'],
    'p2-2':['p2-2','p1-2','p1-8'],'p1-2':['p2-2','p1-2','p1-8'],'p1-8':['p2-2','p1-2','p1-8'],
    'p2-3':['p2-3','p1-5'],'p1-5':['p2-3','p1-5'],'p2-4':['p2-4','p1-3'],'p1-3':['p2-4','p1-3'],
    'p2-5':['p2-5'],'p2-6':['p2-6','p1-4'],'p1-4':['p2-6','p1-4'],
    'p2-7':['p2-7','p2-8'],'p2-8':['p2-7','p2-8'],'p2-9':['p2-9'],'p2-10':['p2-10'],
    'p2-11':['p2-11'],'p2-12':['p2-12'],'p2-13':['p2-13'],'p2-14':['p2-14'],'p2-15':['p2-15'],
    'p2-16':['p2-16'],'p2-17':['p2-17'],'p2-18':['p2-18','p1-9'],'p1-9':['p2-18','p1-9'],
    'p2-19':['p2-19'],'p2-20':['p2-20','p1-11'],'p1-11':['p2-20','p1-11'],
    'p2-21':['p2-21'],'p2-22':['p2-22','p1-6'],'p1-6':['p2-22','p1-6'],
    'p2-23':['p2-23','p1-7'],'p1-7':['p2-23','p1-7'],'p2-24':['p2-24'],'p1-10':['p1-10']
  };
  var iconPack = 2, iconSelections = {};
  function renderIconGallery() {
    var host = $('bubbleIconGroups'); if (!host) return;
    var groups = iconPack === 1 ? ICON_GROUPS_1 : ICON_GROUPS_2; host.innerHTML = '';
    groups.forEach(function (g) {
      var row=document.createElement('div'); row.className='bubble-icon-group';
      var title=document.createElement('strong'); title.textContent=g.name; row.appendChild(title);
      var opts=document.createElement('div'); opts.className='bubble-icon-options';
      for (var n=0;n<5;n++) {
        var choice=n+1, b=document.createElement('button'); b.type='button'; b.className='bubble-icon-option';
        b.dataset.pack=String(iconPack); b.dataset.group=g.id; b.dataset.option=String(choice);
        b.setAttribute('aria-label',g.name+' — تصميم '+choice);
        var holder=document.createElement('span'); holder.className='atlas-icon-vector';
        var svg=document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox','0 0 100 100'); svg.setAttribute('aria-hidden','true');
        var glyph=document.createElementNS('http://www.w3.org/2000/svg','g');
        if(choice>1) glyph.setAttribute('transform',iconVariantTransform(choice));
        (VECTOR_ICON_PATHS[g.icon]||[]).forEach(function(d){var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',($('bubbleIconColor')&&$('bubbleIconColor').value)||'#176B5B');p.setAttribute('stroke-width','5.5');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');glyph.appendChild(p);});
        svg.appendChild(glyph);
        iconVariantAccent(choice).forEach(function(d){var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',($('bubbleIconColor')&&$('bubbleIconColor').value)||'#176B5B');p.setAttribute('stroke-width','4.2');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.appendChild(p);});
        iconVariantFrame(choice).forEach(function(d){var p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',($('bubbleIconColor')&&$('bubbleIconColor').value)||'#176B5B');p.setAttribute('stroke-width','4.2');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.appendChild(p);});
        holder.appendChild(svg);
        var ck=document.createElement('span'); ck.className='chosen'; ck.textContent='✓';
        var num=document.createElement('em'); num.textContent=String(choice);
        b.appendChild(ck); b.appendChild(holder); b.appendChild(num);
        if(iconSelections[g.id]===choice)b.classList.add('selected'); opts.appendChild(b);
      }
      row.appendChild(opts); host.appendChild(row);
    });
  }
  function loadIconSelections(){var saved=readJson('getBubbleIconSelectionsJson');if(saved&&typeof saved==='object')iconSelections=saved;try{iconSelections=Object.assign({},JSON.parse(localStorage.getItem('noorBubbleIconSelections')||'{}'),iconSelections);}catch(_){}renderIconGallery();}
  function sameIconSelections(a,b){var ak=Object.keys(a||{}).sort(),bk=Object.keys(b||{}).sort();if(ak.length!==bk.length)return false;for(var i=0;i<ak.length;i++){if(ak[i]!==bk[i]||Number(a[ak[i]])!==Number(b[bk[i]]))return false;}return true;}
  function saveIconSelections(){
    var payload=JSON.stringify(iconSelections), result=call('setBubbleIconSelectionsJson',payload), e=$('bubbleIconStatus');
    if(result==='saved'){
      try{localStorage.setItem('noorBubbleIconSelections',payload);}catch(_){}
      var verified=readJson('getBubbleIconSelectionsJson');
      if(sameIconSelections(verified,iconSelections)){if(e)e.textContent='تم الحفظ وتطبيق الأيقونة على الفقاعة. ستظهر فور فتح قائمة الفقاعات.';}
      else if(e)e.textContent='تم إرسال الاختيار للهاتف؛ تعذر التحقق من المزامنة، أعيدي فتح صفحة التخصيص.';
    } else {
      if(e)e.textContent='لم يُحفظ الاختيار في Android. افتحي صفحة التخصيص من تطبيق نور ثم حاولي مجدداً.';
    }
  }

  function bind() {
    ['bubbleScale', 'bubbleAlpha'].forEach(function (id) {
      var el = $(id); if (el) el.addEventListener('input', outputs);
    });
    var iconColor=$('bubbleIconColor');if(iconColor)iconColor.addEventListener('input',function(){call('setBubbleIconColor',iconColor.value);renderIconGallery();});var colorChoices=$('bubbleIconColorChoices');if(colorChoices)colorChoices.addEventListener('click',function(e){var b=e.target.closest('[data-icon-color]');if(!b)return;var color=b.dataset.iconColor;if(iconColor)iconColor.value=color;colorChoices.querySelectorAll('[data-icon-color]').forEach(function(x){x.classList.toggle('active',x===b)});call('setBubbleIconColor',color);renderIconGallery();});
    var gallery=$('bubbleIconGroups');if(gallery)gallery.addEventListener('click',function(e){var b=e.target.closest('.bubble-icon-option');if(!b)return;(iconAliases[b.dataset.group]||[b.dataset.group]).forEach(function(key){delete iconSelections[key]});iconSelections[b.dataset.group]=Number(b.dataset.option);renderIconGallery();saveIconSelections();});document.querySelectorAll('[data-icon-pack]').forEach(function(b){b.addEventListener('click',function(){iconPack=Number(b.dataset.iconPack);document.querySelectorAll('[data-icon-pack]').forEach(function(x){x.classList.toggle('active',x===b);});renderIconGallery();});});
    var restoreIcons=$('bubbleIconRestoreOriginal');if(restoreIcons)restoreIcons.addEventListener('click',function(){var result=call('setBubbleIconSelectionsJson','{}');if(result==='saved'){iconSelections={};try{localStorage.setItem('noorBubbleIconSelections','{}')}catch(_){}renderIconGallery();var e=$('bubbleIconStatus');if(e)e.textContent='عادت الأيقونات الأصلية القديمة لكل الفقاعات؛ ويمكنك اختيار تصميم مستقل لكل خدمة لاحقاً.';}else{var e=$('bubbleIconStatus');if(e)e.textContent='تعذر استعادة الأيقونات الأصلية؛ افتحي التخصيص من تطبيق نور ثم حاولي مجدداً.';}});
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
