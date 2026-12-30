const fs = require('fs');
const assert = require('assert');

const html = fs.readFileSync('app/src/main/assets/index.html', 'utf8');
const main = fs.readFileSync('app/src/main/assets/js/main.js', 'utf8');

assert.match(html, /<body data-view="more">/, 'The main app must start on More.');
assert.match(html, /<section class="view active" id="more">/, 'More must be the initially visible view.');
assert.match(html, /<section class="view" id="prayer">/, 'Prayer must not override the initial More view.');
assert.match(html, /data-tab="more"/, 'The bottom navigation must include More.');
assert.match(html, /body\[data-view="quran"\] \.tabs\s*\{display:none!important\}/, 'The global bottom navigation must hide during full-screen Quran reading.');
assert.doesNotMatch(html, /\.hero,\.stats,\.tabs,\.top-actions\s*\{display:none!important\}/, 'The shell must not globally hide the bottom navigation.');
assert.match(html, /\.tabs\s*\{[^}]*position:fixed[^}]*bottom:0/s, 'The bottom navigation must remain fixed at the bottom.');

assert.match(main, /if\(!OVERLAY_MODE\)\{try\{localStorage\.setItem\('noor_active_tab','more'\)\}catch\(_\)\{\}\}/,
  'Only the main app WebView should reset the launch destination to More.');
assert.match(main, /let lastSyncedTab='more'/, 'Initial tab sync must agree with the More launch destination.');

console.log('NOOR review navigation tests passed.');
