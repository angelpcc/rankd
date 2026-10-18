import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const code = ts.transpileModule(fs.readFileSync(new URL('../src/pages/mi-esquina/lib/trainingSummary.ts', import.meta.url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const scope = { exports: {} }; vm.runInNewContext(code, scope);
const { trainingSummary, currentWeek } = scope.exports;
const now = new Date('2026-10-09T12:00:00');
test('strength sets count once per day; multiple activities remain separate sessions', () => {
  const result = trainingSummary([{ session_date: '2026-10-09', duration_min: 40 }, { session_date: '2026-10-09', duration_min: 20 }], [{ session_date: '2026-10-09' }, { session_date: '2026-10-09' }], now);
  assert.equal(result.week, 3); assert.equal(result.weekActiveDates.size, 1); assert.equal(result.weekMin, 60);
  assert.equal(result.byDate['2026-10-09'].sessions, 3); assert.equal(result.streak, 1);
});
test('future records never inflate activity, streaks or the current week', () => {
  const result = trainingSummary([{ session_date: '2026-10-10', duration_min: 60 }, { session_date: '2026-10-19', duration_min: 80 }], [], now);
  assert.equal(result.total, 0); assert.equal(result.week, 0); assert.equal(result.weekMin, 0); assert.equal(result.daysSinceActivity, null);
});
test('Monday and year boundaries keep the previous week separate', () => {
  const monday = new Date('2026-01-05T12:00:00');
  const result = trainingSummary([{ session_date: '2026-01-04', duration_min: 45 }, { session_date: '2025-12-31', duration_min: 30 }], [], monday);
  assert.equal(result.week, 0); assert.equal(result.lastWeekMin, 75); assert.equal(result.daysSinceActivity, 1); assert.equal(result.streak, 1);
  assert.equal(currentWeek(monday)[0], '2026-01-05'); assert.equal(currentWeek(monday)[6], '2026-01-11');
});
test('empty history stays empty and invalid negative durations cannot reduce totals', () => {
  const empty = trainingSummary([], [], now); assert.equal(empty.week, 0); assert.equal(empty.daysSinceActivity, null); assert.equal(empty.last7.length, 7);
  const result = trainingSummary([{ session_date: '2026-10-09', duration_min: -20 }], [], now); assert.equal(result.weekMin, 0);
});
