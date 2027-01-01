from pathlib import Path
import xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
html=(ROOT/'app/src/main/assets/index.html').read_text(encoding='utf-8')
js=(ROOT/'app/src/main/assets/js/main.js').read_text(encoding='utf-8')
bubble=(ROOT/'app/src/main/java/dz/alislah/app/FloatingBubbleService.kt').read_text(encoding='utf-8')
main=(ROOT/'app/src/main/java/dz/alislah/app/MainActivity.kt').read_text(encoding='utf-8')
manifest=(ROOT/'app/src/main/AndroidManifest.xml').read_text(encoding='utf-8')
gradle=(ROOT/'app/build.gradle').read_text(encoding='utf-8')
workflow=(ROOT/'.github/workflows/build-noor.yml').read_text(encoding='utf-8')
atlas=(ROOT/'app/src/main/assets/bubble_icons/gallery/atlas.js').read_text(encoding='utf-8')
router=(ROOT/'app/src/main/java/dz/alislah/app/OfflineCommandRouter.kt').read_text(encoding='utf-8')
reminders=(ROOT/'app/src/main/java/dz/alislah/app/ReminderStore.kt').read_text(encoding='utf-8')
adhkar=(ROOT/'app/src/main/assets/js/adhkar.js').read_text(encoding='utf-8')
quran=(ROOT/'app/src/main/assets/js/quran-reader.js').read_text(encoding='utf-8')
worship=(ROOT/'app/src/main/assets/js/worship.js').read_text(encoding='utf-8')
prayerJs=(ROOT/'app/src/main/assets/js/prayer.js').read_text(encoding='utf-8')
prayerService=(ROOT/'app/src/main/java/dz/alislah/app/PrayerVoiceService.kt').read_text(encoding='utf-8')
ET.fromstring(manifest)
checks={
 'NOOR 1.4.3 visual system is present': 'NOOR 1.4.4 — unified visual language' in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8'),
 'printed Mushaf-style page has parchment frame and folio ornaments':all(x in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8') for x in ['#quranReader .quran-page:before','#quranReader .quran-page-head:after','#quranReader .quran-page-foot:before','Printed Mushaf-inspired reading page']),
 'Mushaf themes retain separate paper white green and night treatments':all(x in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8') for x in ['quran-theme-white .quran-page','quran-theme-green .quran-page','quran-theme-night .quran-page']),
 'responsive premium cards and bottom navigation are styled':all(x in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8') for x in ['.more-card::after','.tabs{max-width:820px','@media(max-width:380px)','@media(prefers-reduced-motion:reduce)']),
 'Mushaf page themes remain individually styled':all(x in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8') for x in ['.quran-theme-white .quran-page','.quran-theme-green .quran-page','.quran-theme-night .quran-page']),

 'Mushaf line layout recalculates after viewport changes':'ResizeObserver' in quran and 'orientationchange' in quran and 'lastReaderWidth' in quran,
 'Mushaf reflow uses bound animation scheduling':'window.requestAnimationFrame(refresh)' in quran and 'window.cancelAnimationFrame(responsiveLayoutFrame)' in quran and 'window.setTimeout(refresh,16)' in quran,
 'Quran download immediately opens selected edition':'await openEdition(e)' in quran and "quranSettings').open=false" in quran,
 'offline Hafs and Warsh Quran downloads and reading':'quran-reader.js' in html and 'id="quranReader"' in html and 'hafsData_v18.json' in quran and 'warshData_v10.json' in quran and 'hafs.18.woff2' in quran and 'warsh.10.woff2' in quran and 'indexedDB' in quran and 'noor_quran_bookmarks_v1' in quran and 'speakDisplayedAyah' in quran and 'KFGQPC' in quran,

 'Warsh reader keeps QTE and supplied rules isolated':"state.edition==='hafs'||(state.edition==='warsh'&&state.tajweedPalette==='given')" in quran and "state.tajweedPalette==='qte'||state.tajweedPalette==='given'" in quran and 'applyWarshAnnotationMap(text,surah,ayah,marks);' in quran and "var data=state.tajweedPalette==='given'?givenWarshTajweed:warshTajweed" in quran and "state.edition==='warsh'&&state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA" in quran and 'initialWarshQte=true' in quran and "noor_quran_warsh_qte_v1')!=='0'" in quran and 'js/given-warsh-tajweed-data.js' in html,
 'QTE and supplied palette colors stay independent':all(x in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8') for x in ['--warsh-khilaf:#d94c9b','--warsh-idgham:#264b8f','--warsh-taqlil:#d83c3c','--warsh-badal:#22a9c7','--warsh-raa:#27945b','--warsh-lam:#2878bd','--warsh-leen:#9caf32','--warsh-meem:#e58a24']) and "R+='#quranReader.quran-palette-given .quran-tajweed.quran-tajweed-'" in (ROOT/'app/src/main/assets/js/quran-tajweed-extra.js').read_text(encoding='utf-8') and "return window.NOOR_TAJWEED_EXTRA.legendHtml('warsh')" in quran,
 'Warsh tajweed coloring uses only verified Warsh data':'js/warsh-tajweed-data.js' in html and 'window.NOOR_WARSH_TAJWEED' in (ROOT/'app/src/main/assets/js/warsh-tajweed-data.js').read_text(encoding='utf-8') and 'renderWarshText' in quran and 'quranTajweedToggle' in quran and (ROOT/'app/src/main/assets/licenses/quran-tajweed-engine-MIT.txt').is_file() and 'warsh-tajweed' in (ROOT/'.github/workflows/build-noor.yml').read_text(encoding='utf-8').lower(),
 'Islamic PNG bubble artwork':'assets.open("bubble_icons/$safeName")' in bubble and all((ROOT/'app/src/main/assets/bubble_icons'/x).is_file() for x in ['prayer.png','adhkar.png','quran.png','calendar.png','qibla.png','assistant.png','events.png','settings.png','close.png']),
 'scalable 56dp side bubbles':'val item = (56 * d * bubbleScale()).toInt()' in bubble and 'ImageView(this)' in bubble,
 'Islamic quick center searchable and local':'noor-center.js' in html and 'noorCenterSearch' in html and 'noorCenter' in (ROOT/'app/src/main/assets/js/noor-center.js').read_text(encoding='utf-8'),
 'collapsible secondary page panels':'page-layout.js' in html and 'noor_panel_state_v1' in (ROOT/'app/src/main/assets/js/page-layout.js').read_text(encoding='utf-8'),
 'accessibility choices stay local':'noor_accessibility_v1' in (ROOT/'app/src/main/assets/js/accessibility.js').read_text(encoding='utf-8') and 'noorLargeTargets' in html,
 'Zakat and fitra estimator':'data-go="zakat"' in html and 'zakat and fitra estimate' in (ROOT/'app/src/main/assets/js/zakat.js').read_text(encoding='utf-8'),
 'Ramadan and Friday Islamic cards':'ramadanCard' in html and 'fridayCard' in html and 'friday.js' in html,
 'prayer regularity map uses NOOR storage':"localStorage.getItem('noor_v1')" in (ROOT/'app/src/main/assets/js/regularity.js').read_text(encoding='utf-8'),
 'prayer regularity section is collapsed by default':'<details class="panel fold" id="regularityMap"' in html and 'id="regularityMapContent"' in html and "getElementById('regularityMapContent')" in (ROOT/'app/src/main/assets/js/regularity.js').read_text(encoding='utf-8'),
 'collapsed prayer regularity panel is made visible after rendering':"box.parentElement.style.display = ''" in (ROOT/'app/src/main/assets/js/regularity.js').read_text(encoding='utf-8'),
 'side bubble tap opens its matching interactive floating page':'else -> openMiniWindow(a.command)' in bubble and 'web.loadUrl("file:///android_asset/index.html?noorOverlay=1")' in bubble and 'overlayTargetFor(command)' in bubble,
 'initial side-bubble overlay uses its dedicated page':'val target = overlayTargetFor(command)' in bubble and 'private fun overlayTargetFor(command: String)' in bubble,
 'floating service windows are independently movable resizable and minimizable':'private fun createMiniOverlayWebView(closeAction: () -> Unit)' in bubble and 'createMiniOverlayWebView { closeMiniWindow(key) }' in bubble and 'lp.width=(originW+event.rawX-downX).toInt()' in bubble and 'lp.x=(originX+event.rawX-downX).toInt()' in bubble and 'val minimize=miniButton' in bubble and 'private fun destroyMiniOverlayWindow(item: MiniOverlayWindow)' in bubble,
 'assistant bubble page retains native overlay bridge':'"ask" -> openMiniWindow("ask")' in bubble and 'OverlayNativeBridge(this, closeAction)' in bubble and 'createMiniOverlayWebView { closeMiniWindow(key) }' in bubble,
 'More page is reachable from the app header':'id="openMore"' in html and "var om=$('#openMore');if(om)om.onclick=function(){A.tab('more')}" in (ROOT/'app/src/main/assets/js/more.js').read_text(encoding='utf-8'),
 'bubble customization opens its own dedicated page':'bubbleCustomize' in bubble and '<section class="view" id="bubbleCustomize">' in html and 'bubbleCustomizationPanel' in html and 'id="openBubbleCustomization"' in html and "A.tab('bubbleCustomize')" in (ROOT/'app/src/main/assets/js/more.js').read_text(encoding='utf-8'),
 'bubble customization controls are connected to the native bridge':'js/bubble-customize.js' in html and 'setMainBubbleColor' in (ROOT/'app/src/main/assets/js/bubble-customize.js').read_text(encoding='utf-8') and 'setBubbleAppearance' in (ROOT/'app/src/main/assets/js/bubble-customize.js').read_text(encoding='utf-8'),
  'static illustration gallery and floating bubbles share packaged artwork':(ROOT/'app/src/main/assets/bubble_icons/gallery/atlas.js').is_file() and all(f'\"p{pack}-{i}-v{variant}\":' in atlas for pack in range(1,3) for i in range(1, (13 if pack==1 else 25)) for variant in range(1,6)) and 'window.NOOR_STATIC_ICON_ASSETS[g.id+\'-v\'+choice]' in (ROOT/'app/src/main/assets/js/bubble-customize.js').read_text(encoding='utf-8') and 'ensureIconAtlas' in (ROOT/'app/src/main/assets/js/bubble-customize.js').read_text(encoding='utf-8') and 'bubble_icons/gallery/atlas.js' in (ROOT/'app/src/main/assets/js/bubble-customize.js').read_text(encoding='utf-8') and 'SVG.getFromString(applyArtworkStyle(artwork, style, accent))' in (ROOT/'app/src/main/java/dz/alislah/app/BubbleVectorIcons.kt').read_text(encoding='utf-8') and '"prayer" -> listOf("p2-1"' in bubble and '"quran" -> listOf("p2-2"' in bubble and '"qibla" -> listOf("p2-3"' in bubble and 'BubbleVectorIcons.render(this, iconName, option, selectedIconTint ?: tintColor, prefs().getInt("bubbleIconArtStyle"' in bubble,
 'bubble icon choices persist in native storage and trigger live overlay refresh':'setBubbleIconSelectionsJson' in main and 'getBubbleIconSelectionsJson' in main and 'ACTION_REFRESH_BUBBLE_CONFIG' in main[main.find('setBubbleIconSelectionsJson'):main.find('getBubbleBehaviorJson')] and 'setBubbleIconSelectionsJson' in bubble and 'refreshSavedBubbleIcons()' in bubble and 'bubbleIconCache.clear()' in bubble and "result==='saved'" in (ROOT/'app/src/main/assets/js/bubble-customize.js').read_text(encoding='utf-8'),
 'overlay dropdown controls are loaded only as a dedicated compatibility layer':'js/overlay-interactions.js' in html and 'js/overlay-interactions.js' in (ROOT/'app/src/main/assets/index.html').read_text(encoding='utf-8'),
 'overlay dropdown selection emits native input events':'dispatchEvent(new Event(\'change\', { bubbles: true }))' in (ROOT/'app/src/main/assets/js/overlay-interactions.js').read_text(encoding='utf-8') and 'noorOverlaySelectLayer' in (ROOT/'app/src/main/assets/js/overlay-interactions.js').read_text(encoding='utf-8'),
 'floating-window action ribbon refreshes when changing bubble':'private fun createOverlayTools(command: String' in bubble and 'panel.removeViewAt(1)' in bubble and 'panel.addView(createOverlayTools(command' in bubble,
 'Islamic content side bubble opens its own page':'"content" -> "content"' in bubble and '<section class="view" id="content">' in html,
 'prayer progress track is visible on both bubbles':'Color.argb(75, 170, 205, 190)' in bubble and 'drawArc(ringRect, -90f, 360f' in bubble,
 'side-bubble window title follows the selected service':'text = overlayTitleFor(command)' in bubble and '(bar.getChildAt(0) as? TextView)?.text = overlayTitleFor(command)' in bubble,
 'bubble size opacity and free movement are persisted':'setBubbleAppearance(scalePercent: Int, alphaPercent: Int, freeMove: Boolean)' in main and all(x in main for x in ['bubbleScalePercent','bubbleAlphaPercent','bubbleFreeMove']),
 'bubble appearance controls are visible and wired':all(x in html for x in ['id="bubbleScale"','id="bubbleAlpha"','id="bubbleFree"']) and 'AndroidUsage.setBubbleAppearance' in (ROOT/'app/src/main/assets/js/dashboard.js').read_text(encoding='utf-8'),
 'prayer regularity uses a compact seven-column grid':'grid-template-columns:repeat(7,minmax(0,1fr))' in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8'),
 'unknown bubble commands do not fall back to assistant':'لا يوجد مسار مخصص لهذا الاختصار' in bubble and 'window.ALI.tab(\'bubbleAction\')' in bubble,
 'WebView file access stays disabled':'webView.settings.allowFileAccess = false' in main and 'webView.settings.allowContentAccess = false' in main and 'settings.allowFileAccess = false' in bubble and 'settings.allowContentAccess = false' in bubble,
 'WebView blocks mixed content and enables Safe Browsing':main.count('safeBrowsingEnabled = true') >= 1 and main.count('MIXED_CONTENT_NEVER_ALLOW') >= 1 and bubble.count('safeBrowsingEnabled = true') >= 1 and bubble.count('MIXED_CONTENT_NEVER_ALLOW') >= 1,
 'deprecated file-origin WebView switches removed':'allowFileAccessFromFileURLs' not in main+bubble and 'allowUniversalAccessFromFileURLs' not in main+bubble,
 'assistant endpoint is validated before storage':'AssistantRules.sanitizeEndpoint(url)' in main and 'AssistantRules.isAllowedEndpoint(clean)' in main,
 'Android cleartext traffic disabled':'android:usesCleartextTraffic="false"' in manifest,
 'version bumped independently for in-place updates':"versionCode 51" in gradle and "versionName '1.5.8'" in gradle,
 'release artifact names and package version match the current release':'NOOR-1.5.8-debug-validation' in workflow and 'NOOR-1.5.8-stable-signed-release' in workflow and "versionCode='51'" in workflow,
 '17 side icon styles with three new vector icon packs':'bubbleSideIconStyle' in main and 'setBubbleSideIconStyle' in main and 'coerceIn(0, 16)' in main and all(x in html for x in ['الطابع الإسلامي','الطبيعة الهادئة','الوضع الليلي','الخطوط الملكية','الأيقونات العصرية','الزجاج الملوّن']) and 'NoorSideIconDrawable' not in bubble and 'loadSelectedBubbleIcon(a.command, a.iconFile, themeIconTint)' in bubble and all(x in bubble for x in ['"prayer"','"adhkar"','"quran"','"calendar"','"qibla"','"assistant"','"events"','"settings"']) and 'activeSideIconStyle' in bubble,
 'stable NOOR release signing reads only environment secrets':all(x in gradle for x in ["NOOR_KEYSTORE_PATH","NOOR_KEYSTORE_PASSWORD","NOOR_KEY_ALIAS","NOOR_KEY_PASSWORD","signingConfigs.noorRelease"]),
 'independent Android package':"applicationId 'dz.noor.islamic'" in gradle,
 'Android 8.1 minimum':'minSdk = 26' in gradle,
 'Islamic bubble orbit':'BubbleAction("prayer.png", "الصلاة والأذان", "prayer"' in bubble and 'BubbleAction("adhkar.png", "الأذكار", "adhkar"' in bubble,
 'Quran opens as fullscreen immersive reader with collapsible settings':'val quranFullscreen = command == "quran"' in bubble and 'if (quranFullscreen) screenHeight else' in bubble and 'FLAG_LAYOUT_NO_LIMITS else 0' in bubble and 'SYSTEM_UI_FLAG_IMMERSIVE_STICKY' in bubble and 'quran-settings' in (ROOT/'app/src/main/assets/js/quran-reader.js').read_text(encoding='utf-8') and 'quran-settings>summary' in (ROOT/'app/src/main/assets/app.css').read_text(encoding='utf-8'),
 'Quran download progress and completion synchronize across app and bubble':all(x in (ROOT/'app/src/main/assets/js/quran-reader.js').read_text(encoding='utf-8') for x in ['BroadcastChannel','noor-quran-sync-v1',"type:'progress'","type:'done'",'متاح في التطبيق والفقاعة']),
 'Quran has its own dedicated side bubble and reader route':'BubbleAction("quran.png", "المصحف الشريف", "quran"' in bubble and '"quran" -> "quran"' in bubble and '"quran" -> "نور · المصحف الشريف"' in bubble and 'id="quran"' in html and 'data-go="quran"' in html,
 'Wird and khatma remain separate':'BubbleAction("wird.png", "الورد والختمة", "worship"' in bubble and '"worship" -> "worship"' in bubble,
 'Quran calendar and Qibla bubbles':all(x in bubble for x in ['"worship"','"calendar"','"qibla"']),
 'no tasbih or rosary action':'مسبحة' not in bubble and 'مسبحة' not in html and 'عداد التسبيح' not in html,
 'no productivity orbit actions':all(x not in bubble[bubble.find('val baseActions'):bubble.find('val usage') ] for x in ['"plan"','"behavior"','"family"','"habits"','"quickComplete"','"testcenter"']),
 'floating-bubble-first UI':'.hero,.stats,.top-actions {display:none!important}' in html and 'body[data-view="quran"] .tabs {display:none!important}' in html,
 'legacy productivity views hidden':all(x in html for x in ['#tasks','#habits','#family','#dashboard','#report','#focustimer']),
 'Islamic assistant source rules':'لا تختلق آية أو حديثًا' in js and 'بذكر الكتاب ورقم الحديث' in js,
 'assistant does not receive activity context':"'+getAutoContext()+'" not in js,
 'ALISLAH cloud worker is not embedded':"ENDPOINT=''" in js and 'getString("assistantEndpoint", "")' in bubble and 'getString("assistantEndpoint", "")' in (ROOT/'app/src/main/java/dz/alislah/app/ChatBubbleActivity.kt').read_text(encoding='utf-8'),
 'upgraded NOOR clears legacy worker URL':'sanitizeEndpoint' in (ROOT/'app/src/main/java/dz/alislah/app/AssistantRules.kt').read_text(encoding='utf-8') and "data.settings.worker='';" in js,
 'legacy productivity check-in removed':'checkin.js' not in html and 'alislahCheckin' not in html and not (ROOT/'app/src/main/assets/js/checkin.js').exists() and 'alislah_checkins_v1' not in js,
 'native assistant has Islamic source guardrails':'لا تختلق آية أو حديثًا' in (ROOT/'app/src/main/java/dz/alislah/app/AssistantClient.kt').read_text(encoding='utf-8'),
 'Ramadan notice distinguishes Fajr as fast start':'بداية الصوم' in (ROOT/'app/src/main/assets/js/ramadan.js').read_text(encoding='utf-8'),
 'legacy voice routes removed':'return Command(Type.OPEN_TAB, "tasks")' not in router and 'return Command(Type.OPEN_TAB, "family")' not in router,
 'prayer reminder receiver retained':'TaskReminderReceiver' in manifest,
 'user-selected Adhan audio is available through Android document picker':'prayerChooseAdhan' in html and 'AndroidUsage.chooseAdhanAudio' in prayerJs and 'Intent.ACTION_OPEN_DOCUMENT' in main and 'type = \"audio/*\"' in main and 'takePersistableUriPermission' in main and 'customAdhanUri' in main,
 'custom Adhan playback falls back to bundled NOOR recording':'startCustomAdhan' in prayerService and 'prepareAsync()' in prayerService and 'playBundledAdhan(attrs)' in prayerService and 'MediaPlayer.create(this, R.raw.adhan' in prayerService,
 'nearby mosque lookup requests current location on tap and opens Maps with validated coordinates':'prayerNearbyMosques' in html and 'getCurrentPosition(function(position)' in prayerJs and 'AndroidUsage.openNearbyMosquesAt(lat,lon)' in prayerJs and 'fun openNearbyMosquesAt(latitude: Double, longitude: Double)' in main and 'latitude !in -90.0..90.0' in main and 'longitude !in -180.0..180.0' in main and 'GEOLOCATION_PERMISSION_REQUEST' in main and 'google.com/maps/search/?api=1&query=' in main,
 'daily reminders survive reboot':'scheduleDaily' in reminders and 'rescheduleAll' in reminders and 'ReminderStore.rescheduleAll(context)' in (ROOT/'app/src/main/java/dz/alislah/app/BackgroundEventsReceiver.kt').read_text(encoding='utf-8'),
 'adhkar daily reminders wired':'scheduleDailyReminder' in adhkar and 'noor-adhkar-' in adhkar,
 'Quran daily wird reminder wired':'scheduleDailyReminder' in worship and 'noor-quran-wird' in worship,
 'child protection service not registered':'ChildProtectionService' not in manifest,
 'long press opens Islamic assistant, not task creation':'showAssistantOverlay("ask")' in bubble and 'startVoiceTaskFromBubble()' not in bubble[bubble.find('val longPress = Runnable'):bubble.find('mainLongPressRunnable = longPress')],
 'no Mixer-TTS assets loaded':'neural-voice.js' not in html,
 'backup format isolated from ALISLAH':"_format:'noor-backup'" in js and "x._format!=='noor-backup'" in js and 'noor-enc-v1' in (ROOT/'app/src/main/java/dz/alislah/app/BackupCrypto.kt').read_text(encoding='utf-8'),
 'native and web storage namespaces isolated':'noor_app_data' in (ROOT/'app/src/main/java/dz/alislah/app/MainActivity.kt').read_text(encoding='utf-8') and "KEY='noor_v1'" in js,
}
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+': '+name)
if not all(checks.values()): raise SystemExit(1)
print('NOOR product contract checks: PASS')

live = (ROOT/'app/src/main/java/dz/alislah/app/LiveCountdown.kt').read_text(encoding='utf-8')
service = (ROOT/'app/src/main/java/dz/alislah/app/FloatingBubbleService.kt').read_text(encoding='utf-8')
html = (ROOT/'app/src/main/assets/index.html').read_text(encoding='utf-8')
assert 'Notification.Builder' not in live and 'notify(' not in live
assert 'bubbleLiveCountdown' not in html
assert 'prayerCountdownTicker' in service and 'PrayerOrbitBubbleView' in service
rules = (ROOT/'app/src/main/java/dz/alislah/app/BubbleOrbitRules.kt').read_text(encoding='utf-8')
assert 'fun countdownText' in rules and 'fun ringFraction' in rules
assert 'PrayerOrbitBubbleView' in bubble and 'prayerCountdownTicker' in bubble
assert 'bubbleMainColor' in html and 'bubbleMainColorReset' in html
assert 'setMainBubbleColor' in main and 'mainBubbleColor' in main
