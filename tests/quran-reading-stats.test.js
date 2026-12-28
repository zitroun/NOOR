'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const reader=fs.readFileSync('app/src/main/assets/js/quran-reader.js','utf8');
const css=fs.readFileSync('app/src/main/assets/app.css','utf8');
for(const token of [
 'noor_quran_daily_reading_stats_v1',
 'noor_quran_daily_goal_v1',
 'function quranDateKey(date)',
 'function readQuranReadingStats()',
 'function quranDailyGoal()',
 'function renderQuranReadingStats()',
 'function recordQuranPageVisit(page)',
 'recordQuranPageVisit(state.page)',
 'id="quranReadingStatsSummary"',
 'id="quranReadingStreak"',
 'id="quranReadingGoalBar"',
 'id="quranDailyPageGoal"',
 'localStorage.setItem(QURAN_READING_STATS_KEY,JSON.stringify(data))'
]) assert.ok(reader.includes(token),'Missing Quran reading statistics contract: '+token);
assert.ok(css.includes('.quran-reading-stats'));
for(const token of ['function renderMushafLines(rows)','function quranContentWidth(page,reading)','data-first-word=','data-last-word=']) assert.ok(reader.includes(token),'Quran text layout contract changed: '+token);
console.log('Quran daily reading statistics and streak contracts passed.');
