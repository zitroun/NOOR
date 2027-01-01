#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "docs", "dar-almaarifah-warsh-28-rule-catalog.json");
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const fail = (message) => {
  console.error("Dar Al-Ma'arifah catalog validation failed: " + message);
  process.exit(1);
};

if (data.ruleCount !== 28 || !Array.isArray(data.rules) || data.rules.length !== 28) {
  fail("expected exactly 28 rule records");
}
const ids = data.rules.map((rule) => rule.id);
if (new Set(ids).size !== 28) fail("rule IDs are not unique");
for (const rule of data.rules) {
  if (!rule.id || !rule.name || !rule.color || !rule.section) {
    fail("missing required field in " + JSON.stringify(rule));
  }
}
if (!Array.isArray(data.groups) || data.groups.length !== 7) {
  fail("expected the seven table sections");
}
const grouped = data.groups.flatMap((group) => group.ruleIds || []);
if (grouped.length !== 28 || new Set(grouped).size !== 28) {
  fail("group membership must contain each rule exactly once");
}
const idSet = new Set(ids);
if (grouped.some((id) => !idSet.has(id))) fail("group references an unknown rule");
const expected = [6, 3, 2, 9, 3, 4, 1];
if (data.groups.some((group, index) => group.ruleIds.length !== expected[index])) {
  fail("section counts do not match the source tables (6,3,2,9,3,4,1)");
}
if (!String(data.status).includes("taxonomy_transcribed")) {
  fail("catalog status must not imply verified page/word/letter locations");
}
console.log("Validated 28 unique rules across 7 groups (6,3,2,9,3,4,1).");
console.log("This validates the source-table catalog only; page/word/letter locations remain unverified.");

// The reader's visual legend must expose the same 28-rule taxonomy without enabling unverified locations.
global.window = {};
require('../app/src/main/assets/js/dar-almaarifah-warsh-catalog.js');
const uiCatalog = global.window.NOOR_DAR_ALMAARIFAH_WARSH_CATALOG;
if (!uiCatalog || uiCatalog.rules.length !== 28) throw new Error('UI catalogue must expose all 28 rules');
if (uiCatalog.occurrenceMapStatus !== 'verified-subset-plus-automatic-engine-fallback') throw new Error('UI catalogue must declare its verified subset and automatic fallback');
if (!String(uiCatalog.automaticFallback).includes('not publisher-glyph verified')) throw new Error('Automatic fallback must not be misrepresented as publisher-verified glyph mapping');
if (uiCatalog.verifiedLetterSpans !== 70) throw new Error('Expected 70 separately verified glyph spans');
