#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
global.window = {};
require("../app/src/main/assets/js/dar-almaarifah-warsh-catalog.js");
const catalog = global.window.NOOR_DAR_ALMAARIFAH_WARSH_CATALOG;
assert.ok(catalog, "Dar Al-Maarifah catalogue must load");
assert.equal(catalog.rules.length, 28, "The official wheel has 28 rules");
assert.equal(new Set(catalog.rules.map(x => x.id)).size, 28, "Rule IDs must be unique");
assert.deepEqual(
  Object.fromEntries(Object.entries(catalog.rules.reduce((a, x) => (a[x.colorKey] = (a[x.colorKey] || 0) + 1, a), {})).sort()),
  Object.fromEntries(Object.entries({madd_2_4_6_jaiz:2,madd_wajib_4_5:3,madd_6_lazim:3,madd_2:2,idgham_silent:6,ikhfa_ghunna:5,qalqalah:1,tafkhim:1,default_ink:5}).sort()),
  "Each rule must use its verified colour family"
);
assert.ok(catalog.rules.every(x => x.name && x.color && catalog.colors[x.colorKey]));
assert.equal(catalog.occurrenceMapStatus, "reference_only_not_complete");
assert.equal(catalog.verifiedLetterSpans, 0, "Never mark the location map complete before per-letter verification");
console.log("Dar Al-Maarifah Warsh catalogue PASS: 28 rules, 9 display swatches, location colouring remains safely disabled.");
