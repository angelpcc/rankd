import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const code = ts.transpileModule(fs.readFileSync(new URL('../src/lib/opportunityDate.ts', import.meta.url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const scope = { exports: {} }; vm.runInNewContext(code, scope);
const { calendarDaysUntil } = scope.exports;
test('today remains today before and after noon', () => {
  for (const hour of [0, 8, 12, 23]) assert.equal(calendarDaysUntil('2026-10-18', new Date(2026, 9, 18, hour, 30)), 0);
});
test('tomorrow, yesterday and calendar boundaries use whole local days', () => {
  assert.equal(calendarDaysUntil('2027-01-01', new Date(2026, 11, 31, 23, 59)), 1);
  assert.equal(calendarDaysUntil('2026-10-17', new Date(2026, 9, 18, 1)), -1);
  assert.equal(calendarDaysUntil('2026-03-30', new Date(2026, 2, 29, 23)), 1);
});
test('missing and impossible dates have no countdown', () => {
  for (const value of [undefined, null, '', 'bad', '2026-02-30']) assert.equal(calendarDaysUntil(value), null);
});
