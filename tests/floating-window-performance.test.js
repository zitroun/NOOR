const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const servicePath = path.join(
  __dirname,
  '..',
  'app',
  'src',
  'main',
  'java',
  'dz',
  'alislah',
  'app',
  'FloatingBubbleService.kt'
);
const source = fs.readFileSync(servicePath, 'utf8');

// The bubble service should warm the real app shell before the first window tap.
assert.match(source, /private fun scheduleMiniOverlayPrewarm\(\)/);
assert.match(source, /scheduleMiniOverlayPrewarm\(\)/);
assert.match(source, /private fun prewarmMiniOverlayWebView\(\)/);
assert.match(source, /web\.loadUrl\("file:\/\/\/android_asset\/index\.html\?noorOverlay=1"\)/);

// The first new window must consume the preloaded engine instead of always creating
// a cold WebView and reloading the full HTML/JavaScript application.
assert.match(source, /val warmWeb = prewarmedMiniWebView/);
assert.match(source, /warmWeb != null && warmWasReady -> miniPageClient\.onPageFinished/);
assert.match(source, /warmWeb != null && warmWasLoading && !warmHadFailed -> Unit/);

// Reopening the most recently closed, fully loaded page should reattach the same
// live WebView and preserve its DOM state instead of constructing/reloading it.
assert.match(source, /cachedMiniWindow\?\.let \{ cached ->[\s\S]*?if \(cached\.id == key\)/);
assert.match(source, /if \(item\.pageReady\)[\s\S]*?cachedMiniWindow = item/);
assert.match(source, /private fun destroyCachedMiniWindow\(\)/);

// The prewarm path also runs when the user enables overlays after the service has started.
assert.match(source, /The overlay may have been enabled after this service was already running/);
assert.match(source, /ACTION_REFRESH_BUBBLE_CONFIG ->[\s\S]*?prewarmMiniOverlayWebView\(\)/);

// Pending warmup must not create a detached WebView after the service has shut down.
assert.match(source, /private val prewarmMiniOverlayRunnable = Runnable/);
assert.match(source, /serviceDestroying = true[\s\S]*?handler\.removeCallbacks\(prewarmMiniOverlayRunnable\)/);

// Reattached pages pull newer app data from the shared native NOOR store.
assert.ok(source.includes('cached.web.evaluateJavascript("window.__alislahSync&&window.__alislahSync();", null)'));

// A detached cached page must not burn CPU in background timers and must resume when reopened.
assert.match(source, /cached\.web\.onResume\(\)/);
assert.match(source, /item\.web\.onPause\(\)/);

// Keep the cache bounded and release all WebViews when the overlay service is torn down.
assert.match(source, /private fun closeAllMiniWindows\(clearSaved:Boolean=true\)[\s\S]*?destroyCachedMiniWindow\(\)[\s\S]*?destroyPrewarmedMiniOverlayWebView\(\)/);

console.log('Floating window prewarm/reuse lifecycle checks passed.');
