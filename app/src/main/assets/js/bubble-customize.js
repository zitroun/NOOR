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
    iconArtStyle = Number(extra.iconArtStyle); if (![0,1,2].includes(iconArtStyle)) iconArtStyle = 1;
    if ($('bubbleIconArtStyle')) $('bubbleIconArtStyle').value = String(iconArtStyle);
    if ($('bubbleIconColorChoices')) $('bubbleIconColorChoices').querySelectorAll('[data-icon-color]').forEach(function(b){b.classList.toggle('active',String(b.dataset.iconColor).toLowerCase()===String(extra.bubbleIconColor||DEFAULT_COLOR).toLowerCase())});
    if ($('bubbleSideIconStyle')) $('bubbleSideIconStyle').value = String(Number(extra.sideIconStyle) || 0); if (window.NOORBubbleStyles) window.NOORBubbleStyles.sync();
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
    call('setBubbleIconArtStyle', iconArtStyle);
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
  var ICON_GROUPS_1 = [{"id":"p1-1","name":"الصلاة","icon":"prayer"},{"id":"p1-2","name":"المصحف","icon":"quran"},{"id":"p1-3","name":"الذكر","icon":"adhkar"},{"id":"p1-4","name":"التقويم","icon":"calendar"},{"id":"p1-5","name":"القبلة","icon":"qibla"},{"id":"p1-6","name":"الإعدادات","icon":"settings"},{"id":"p1-7","name":"تخصيص الفقاعات","icon":"customize"},{"id":"p1-8","name":"الختمة","icon":"khatma"},{"id":"p1-9","name":"التلاوة","icon":"audio"},{"id":"p1-10","name":"التفسير","icon":"tafsir"},{"id":"p1-11","name":"المظهر","icon":"themes"},{"id":"p1-12","name":"المساعد الإسلامي","icon":"assistant"}];
  var ICON_GROUPS_2 = [{"id":"p2-1","name":"الصلاة والمواقيت","icon":"prayer"},{"id":"p2-2","name":"المصحف","icon":"quran"},{"id":"p2-3","name":"القبلة والاتجاهات","icon":"qibla"},{"id":"p2-4","name":"الأذكار والأدعية","icon":"adhkar"},{"id":"p2-5","name":"المناسبات الإسلامية","icon":"events"},{"id":"p2-6","name":"التقويم","icon":"calendar"},{"id":"p2-7","name":"الختمة","icon":"khatma"},{"id":"p2-8","name":"الورد اليومي","icon":"wird"},{"id":"p2-9","name":"العلامات المرجعية","icon":"bookmark"},{"id":"p2-10","name":"البحث","icon":"search"},{"id":"p2-11","name":"المفضلة","icon":"favorite"},{"id":"p2-12","name":"الملاحظات","icon":"notes"},{"id":"p2-13","name":"المهام والعادات","icon":"tasks"},{"id":"p2-14","name":"الأسرة","icon":"family"},{"id":"p2-15","name":"التحليل والإحصاءات","icon":"analytics"},{"id":"p2-16","name":"المساعد الذكي","icon":"assistant"},{"id":"p2-17","name":"التحميلات","icon":"downloads"},{"id":"p2-18","name":"الصوتيات والتلاوات","icon":"audio"},{"id":"p2-19","name":"تخصيص الفقاعات","icon":"customize"},{"id":"p2-20","name":"الثيمات والألوان","icon":"themes"},{"id":"p2-21","name":"النسخ الاحتياطي","icon":"backup"},{"id":"p2-22","name":"الإعدادات","icon":"settings"},{"id":"p2-23","name":"المزيد","icon":"more"},{"id":"p2-24","name":"حول التطبيق","icon":"about"}];
  // Every gallery position owns an independent selection key.

  var iconPack = 2, iconSelections = {}, iconArtStyle = 1, atlasLoading = false, atlasCallbacks = [];
  function ensureIconAtlas(done) {
    if (window.NOOR_STATIC_ICON_ASSETS) { if (done) done(); return; }
    if (done) atlasCallbacks.push(done);
    if (atlasLoading) return;
    atlasLoading = true;
    var script = document.createElement('script');
    script.src = 'bubble_icons/gallery/atlas.js'; script.async = true;
    script.onload = function () { atlasLoading = false; var callbacks = atlasCallbacks.splice(0); callbacks.forEach(function (fn) { try { fn(); } catch (_) {} }); };
    script.onerror = function () { atlasLoading = false; atlasCallbacks = []; var e = $('bubbleIconStatus'); if (e) e.textContent = 'تعذر تحميل رسومات الأيقونات؛ تحققي من مساحة التطبيق ثم أعيدي فتح المعرض.'; };
    document.head.appendChild(script);
  }
  function styleArtwork(svg, style, accent) {
    style = Number(style); if (style !== 0 && style !== 2) return svg;
    var marker = '</defs>', split = svg.indexOf(marker); if (split < 0) return svg;
    var head = svg.slice(0, split + marker.length), body = svg.slice(split + marker.length);
    body = body.replace(/<(path|circle|rect|ellipse|polygon|polyline)\b[^>]*>/g, function (tag) {
      var clean = tag.replace(/\s(?:fill(?:-opacity)?|stroke(?:-opacity|-width|-linecap|-linejoin)?)=\"[^\"]*\"/g, '').replace(/\s*\/>$/, '');
      if (style === 0) return clean + ' fill=\"none\" stroke=\"' + accent + '\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>';
      return clean + ' fill-opacity=\".78\" stroke=\"#FFFFFF\" stroke-opacity=\".55\" stroke-width=\"2.2\"/>';
    });
    return head + body;
  }
  function renderIconGallery() {
    var host = $('bubbleIconGroups'); if (!host) return;
    if (!window.NOOR_STATIC_ICON_ASSETS) { host.textContent = 'جارٍ تحميل رسومات الأيقونات…'; ensureIconAtlas(renderIconGallery); return; }
    var groups = iconPack === 1 ? ICON_GROUPS_1 : ICON_GROUPS_2;
    var accent = ($('bubbleIconColor') && $('bubbleIconColor').value) || '#B87916';
    host.innerHTML = '';
    groups.forEach(function (g) {
      var row=document.createElement('div'); row.className='bubble-icon-group';
      var title=document.createElement('strong'); title.textContent=g.name; row.appendChild(title);
      var opts=document.createElement('div'); opts.className='bubble-icon-options';
      for (var n=0;n<5;n++) {
        var choice=n+1, btn=document.createElement('button'); btn.type='button'; btn.className='bubble-icon-option';
        btn.dataset.pack=String(iconPack); btn.dataset.group=g.id; btn.dataset.option=String(choice);
        btn.setAttribute('aria-label',g.name+' — '+['الشكل الدائري','الشكل الماسي','الشكل السداسي','الشكل الزخرفي','الشكل الأصلي'][choice-1]);
        var holder=document.createElement('span'); holder.className='atlas-icon-vector';
        var image=document.createElement('img');
        var artwork=window.NOOR_STATIC_ICON_ASSETS && window.NOOR_STATIC_ICON_ASSETS[g.id+'-v'+choice];
        image.alt=g.name+' — تصميم '+choice; image.loading='lazy'; image.decoding='async';
        if (artwork) image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(styleArtwork(artwork.replace(/__NOOR_ACCENT__/g,accent),iconArtStyle,accent));
        else image.alt='تعذر تحميل الشكل '+choice+' لخدمة '+g.name;
        holder.appendChild(image);
        var ck=document.createElement('span'); ck.className='chosen'; ck.textContent='✓';
        var num=document.createElement('em'); num.textContent=['دائري','ماسي','سداسي','زخرفي','أصلي'][choice-1];
        btn.appendChild(ck); btn.appendChild(holder); btn.appendChild(num);
        if(iconSelections[g.id]===choice)btn.classList.add('selected'); opts.appendChild(btn);
      }
      row.appendChild(opts); host.appendChild(row);
    });
  }
  function renderIconGalleryIfOpen(){var gallery=$('bubbleIconGallery');if(gallery&&gallery.open)renderIconGallery();}
  var galleryPreviewTimer = 0;
  function scheduleIconGalleryPreview(){
    if(galleryPreviewTimer)clearTimeout(galleryPreviewTimer);
    galleryPreviewTimer=setTimeout(function(){galleryPreviewTimer=0;renderIconGalleryIfOpen();},120);
  }
  function loadIconSelections(){var saved=readJson('getBubbleIconSelectionsJson');if(saved&&typeof saved==='object')iconSelections=saved;try{iconSelections=Object.assign({},JSON.parse(localStorage.getItem('noorBubbleIconSelections')||'{}'),iconSelections);}catch(_){}delete iconSelections['p1-7'];delete iconSelections['p1-8'];delete iconSelections['p1-12'];try{localStorage.setItem('noorBubbleIconSelections',JSON.stringify(iconSelections));}catch(_){}renderIconGalleryIfOpen();}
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
    var iconColor=$('bubbleIconColor');if(iconColor)iconColor.addEventListener('input',function(){call('setBubbleIconColor',iconColor.value);scheduleIconGalleryPreview();});
    var artStyle=$('bubbleIconArtStyle');if(artStyle)artStyle.addEventListener('change',function(){iconArtStyle=Math.max(0,Math.min(2,Number(artStyle.value)||0));call('setBubbleIconArtStyle',iconArtStyle);renderIconGalleryIfOpen();var e=$('bubbleIconStatus');if(e)e.textContent='تم تطبيق أسلوب الرسم على المعرض والفقاعات مع الإبقاء على الشكل واللون المختارين.';});
    var sideStyle=$('bubbleSideIconStyle');if(sideStyle)sideStyle.addEventListener('change',function(){var selected=Number(sideStyle.value);if(selected>=6&&selected<=8){iconArtStyle=selected-6;if(artStyle)artStyle.value=String(iconArtStyle);call('setBubbleIconArtStyle',iconArtStyle);renderIconGalleryIfOpen();}});var colorChoices=$('bubbleIconColorChoices');if(colorChoices)colorChoices.addEventListener('click',function(e){var b=e.target.closest('[data-icon-color]');if(!b)return;var color=b.dataset.iconColor;if(iconColor)iconColor.value=color;colorChoices.querySelectorAll('[data-icon-color]').forEach(function(x){x.classList.toggle('active',x===b)});call('setBubbleIconColor',color);scheduleIconGalleryPreview();});
    var styleSelect=$('bubbleSideIconStyle');if(styleSelect)styleSelect.addEventListener('change',function(){var style=Number(styleSelect.value);if(!isFinite(style)||style<0||style>16){status('اختاري نمطاً من الأنماط السبعة عشر.',false);return;}call('setBubbleSideIconStyle',style);if(window.NOORBubbleStyles)window.NOORBubbleStyles.sync();status('تم تطبيق النمط '+(style+1)+' على الفقاعات الجانبية مباشرةً.',false);});
    var gallery=$('bubbleIconGroups');if(gallery)gallery.addEventListener('click',function(e){var b=e.target.closest('.bubble-icon-option');if(!b)return;iconSelections[b.dataset.group]=Number(b.dataset.option);renderIconGallery();saveIconSelections();});document.querySelectorAll('[data-icon-pack]').forEach(function(b){b.addEventListener('click',function(){iconPack=Number(b.dataset.iconPack);document.querySelectorAll('[data-icon-pack]').forEach(function(x){x.classList.toggle('active',x===b);});renderIconGallery();});});
    var restoreIcons=$('bubbleIconRestoreOriginal');if(restoreIcons)restoreIcons.addEventListener('click',function(){var result=call('setBubbleIconSelectionsJson','{}');if(result==='saved'){iconSelections={};try{localStorage.setItem('noorBubbleIconSelections','{}')}catch(_){}renderIconGalleryIfOpen();var e=$('bubbleIconStatus');if(e)e.textContent='عادت التصاميم الافتراضية المصوّرة لكل الفقاعات؛ ويمكنك اختيار تصميم مستقل لكل خدمة.';}else{var e=$('bubbleIconStatus');if(e)e.textContent='تعذر استعادة الأيقونات الأصلية؛ افتحي التخصيص من تطبيق نور ثم حاولي مجدداً.';}});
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
      if (event.detail === 'bubbleCustomize') { load(); var gallery=$('bubbleIconGallery'); if(gallery&&gallery.open)renderIconGallery(); }
    });
    var iconGallery=$('bubbleIconGallery');if(iconGallery)iconGallery.addEventListener('toggle',function(){if(iconGallery.open)renderIconGallery()});
    loadIconSelections();
    load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
})();
