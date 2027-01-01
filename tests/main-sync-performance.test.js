'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'app/src/main/assets/js/main.js'), 'utf8');

assert.ok(source.includes('setInterval(syncActiveTab,5000)'), 'Navigation/data sync polling must use the lighter 5-second visible-page fallback');
assert.ok(source.includes('if(!OVERLAY_MODE&&!document.hidden&&!activeSyncTimer)') && source.includes('function stopActiveSync()'), 'Hidden pages and overlay WebViews must not poll navigation state');
assert.ok(source.includes("e.key==='noor_active_tab'"), 'Cross-window tab changes must sync immediately through storage events');
assert.ok(source.includes("document.addEventListener('visibilitychange'"), 'Returning to the foreground must refresh the selected tab immediately');
assert.ok(source.includes("window.addEventListener('focus',syncActiveTab)"), 'Refocusing the app must refresh navigation without waiting for the polling timer');

console.log('Main navigation sync performance guards passed.');
