const fs = require('fs');
const assert = require('assert');

const html = fs.readFileSync('app/src/main/assets/index.html', 'utf8');
const appCss = fs.readFileSync('app/src/main/assets/app.css', 'utf8');
const polish = fs.readFileSync('app/src/main/assets/noor-polish.css', 'utf8');
const main = fs.readFileSync('app/src/main/assets/js/main.js', 'utf8');
const bubble = fs.readFileSync('app/src/main/java/dz/alislah/app/FloatingBubbleService.kt', 'utf8');
const tools = fs.readFileSync('app/src/main/assets/js/tools.js', 'utf8');
const prayerScheduler = fs.readFileSync('app/src/main/java/dz/alislah/app/PrayerScheduler.kt', 'utf8');
const snapshot = fs.readFileSync('app/src/main/java/dz/alislah/app/Snapshot.kt', 'utf8');
const foregroundTracker = fs.readFileSync('app/src/main/java/dz/alislah/app/ForegroundTracker.kt', 'utf8');

assert.match(tools, /var setChecked=function\(sel,v\)\{var e=\$\(sel\);if\(e\)e\.checked=!!v\}/, 'Optional settings checkboxes must be null-safe.');
assert.match(tools, /var setValue=function\(sel,v\)\{var e=\$\(sel\);if\(e\)e\.value=v\}/, 'Optional settings values must be null-safe.');
assert.match(tools, /if\(!mOn\|\|!eOn\|\|!mT\|\|!eT\)return;/, 'Missing daily-digest controls must not crash settings initialization.');
assert.match(html, /href="noor-polish\.css"/, 'The additive UI polish stylesheet must load after app.css.');
assert.match(polish, /\.btn\{[^}]*min-height:48px/, 'Polished controls must retain accessible touch targets.');
assert.match(polish, /backdrop-filter:none!important/, 'Fixed UI surfaces must avoid costly live blur effects.');
assert.match(html, /<body data-view="more">/, 'The main app must start on More.');
assert.match(html, /<section class="view active" id="more">/, 'More must be the initially visible view.');
assert.match(html, /<section class="view" id="prayer">/, 'Prayer must not override the initial More view.');
assert.match(html, /data-tab="more"/, 'The bottom navigation must include More.');
assert.match(html, /body\[data-view="quran"\] \.tabs\s*\{display:none!important\}/, 'The global bottom navigation must hide during full-screen Quran reading.');
assert.doesNotMatch(html, /\.hero,\.stats,\.tabs,\.top-actions\s*\{display:none!important\}/, 'The shell must not globally hide the bottom navigation.');
assert.match(appCss, /\.tabs\s*\{[^}]*position:fixed[^}]*bottom:0/s, 'The bottom navigation must remain fixed at the bottom.');

assert.match(main, /if\(!OVERLAY_MODE\)\{try\{localStorage\.setItem\('noor_active_tab','more'\)\}catch\(_\)\{\}\}/,
  'Only the main app WebView should reset the launch destination to More.');
assert.match(main, /let lastSyncedTab='more'/, 'Initial tab sync must agree with the More launch destination.');

assert.match(bubble, /"quran"\s*->\s*\{[\s\S]{0,350}launchMainAppToTab\("quran"\)/,
  'The Quran bubble must launch the full-screen app reader instead of a floating mini-window.');
assert.match(bubble, /private fun launchMainAppToTab\(tab: String\)[\s\S]{0,260}putExtra\("openTab", tab\)/,
  'The native Quran launcher must route the main activity to the requested real app tab.');

assert.match(bubble, /val close = TextView\(this\)\.apply[\s\S]{0,700}GradientDrawable\.OVAL[\s\S]{0,700}closeMiniWindow\(key\)/,
  'Floating service windows must expose a clear circular close control at the header edge.');
assert.match(bubble, /header\.layoutDirection = View\.LAYOUT_DIRECTION_LTR[\s\S]{0,180}header\.addView\(close\); header\.addView\(title\)/,
  'The close control must be the first physical-left header item in RTL Arabic UI.');

const activity = fs.readFileSync('app/src/main/java/dz/alislah/app/MainActivity.kt', 'utf8');
assert.match(activity, /"quran"[,\s\S]{0,100}"adhkar"/,
  'The native intent router must allow opening the Quran tab.');
assert.match(activity, /val tab = currentIntent\.getStringExtra\("openTab"\)[\s\S]{0,700}ALI\.tab\(/,
  'The main activity must consume openTab intents and route them into the actual app view.');

assert.match(prayerScheduler, /private class AdhanIndex\(val at: LongArray, val names: Array<String>\)/,
  'The annual adhan plan must have a sorted in-memory index.');
assert.match(prayerScheduler, /if \(key == KEY_PLAN\) adhanIndex = null/,
  'Updating the annual prayer plan must invalidate its cached index.');
assert.match(prayerScheduler, /while \(lo < hi\)[\s\S]{0,220}index\.at\[mid\] > now/,
  'Next-prayer lookup must use binary search instead of scanning the full annual plan.');
assert.match(foregroundTracker, /ConcurrentHashMap<String, Boolean>/, 'Foreground app category caching must be safe across worker threads.');
assert.match(snapshot, /if \(raw == cachedRaw\) return cachedJson/,
  'Unchanged daily snapshots must reuse their parsed JSON.');
assert.match(bubble, /foregroundQueryRunning = true[\s\S]{0,500}Thread \{[\s\S]{0,700}handler\.post \{/,
  'UsageStats foreground checks must run off the UI thread and post results back safely.');

console.log('NOOR review navigation tests passed.');


// Each named side bubble must route to its matching real app section, not a generic More/settings page.
const bubbleRoutes = { prayer:'prayer', adhkar:'adhkar', quran:'quran', worship:'worship', calendar:'calendar', qibla:'qibla', habits:'habits', family:'family', behavior:'behavior', plan:'tasks', bubbleCustomize:'bubbleCustomize', voice:'assistant' };
for (const [command, tab] of Object.entries(bubbleRoutes)) {
  if (command === 'voice') assert.match(bubble, /"voice", "question", "followup", "ask"\s*->\s*"assistant"/, 'Voice and question bubbles must target the assistant');
  else assert.match(bubble, new RegExp('"'+command+'"\\s*->\\s*"'+tab+'"'), 'Bubble '+command+' must target '+tab);
  if (command !== 'quran') assert.ok(bubble.includes("ALI.tab('"+tab+"')"), 'Bubble '+command+' must activate the real '+tab+' section');
}
assert.match(bubble, /"quran"\s*->\s*\{[\s\S]{0,350}launchMainAppToTab\("quran"\)/, 'Quran must open the full-screen reader, not a floating duplicate');
console.log('NOOR side-bubble destination mapping contracts passed');
