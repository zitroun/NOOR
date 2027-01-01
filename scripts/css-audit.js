#!/usr/bin/env node
// NOOR CSS maintenance audit. Informational by default; optionally enforce an !important budget.
// Usage: node scripts/css-audit.js [--max-important=N]
const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, '..', 'app/src/main/assets/app.css');
const css = fs.readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const counts = new Map();
const rule = /([^{}@][^{}]*)\{[^{}]*\}/g;
let match;
while ((match = rule.exec(css))) {
  match[1].split(',').map(s => s.trim()).filter(Boolean).forEach(selector => {
    counts.set(selector, (counts.get(selector) || 0) + 1);
  });
}
const repeated = [...counts].filter(([, count]) => count > 3).sort((a, b) => b[1] - a[1]);
const important = (css.match(/!important\s*(?=[;}])/g) || []).length;
console.log(`app.css: ${(css.length / 1024).toFixed(1)} KB; ${counts.size} distinct selectors; ${important} !important declarations`);
console.log(`Selectors repeated more than 3 times: ${repeated.length}`);
repeated.slice(0, 20).forEach(([selector, count]) => console.log(`  ${String(count).padStart(3)}x  ${selector.slice(0, 120)}`));
const budgetArg = process.argv.find(arg => arg.startsWith('--max-important='));
if (budgetArg) {
  const budget = Number(budgetArg.split('=')[1]);
  if (!Number.isInteger(budget) || budget < 0) {
    console.error('Invalid --max-important budget');
    process.exit(2);
  }
  if (important > budget) {
    console.error(`!important count ${important} exceeds budget ${budget}`);
    process.exit(1);
  }
}
