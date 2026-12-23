// Cada ejercicio de la biblioteca y cada movimiento de movilidad tienen dibujo,
// y ningún dibujo se hunde en el suelo ni tiene una postura rota.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const src = new URL('../src/', import.meta.url);
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('@/')) return next(new URL(`${spec.slice(2)}.ts`, src).href, ctx);
    if (spec.startsWith('.') && !/\.\w+$/.test(spec)) return next(`${spec}.ts`, ctx);
    return next(spec, ctx);
  },
});
const load = (path) => import(new URL(path, src).href);
const { EXERCISE_LIBRARY: EXERCISES } = await load('pages/mi-esquina/lib/exercises.ts');
const { MOBILITY_ITEMS: MOBILITY } = await load('pages/mi-esquina/lib/mobility.ts');
const { EXERCISE_ANIMS, exerciseAnim, peakAt } = await load('components/app/figure/exercises.ts');
const { MOBILITY_ANIMS, mobilityAnim } = await load('components/app/figure/mobility.ts');
const { poseAt, solve, timeline } = await load('components/app/figure/rig.ts');

test('every library exercise has a figure', () => {
  assert.deepEqual(EXERCISES.filter((e) => !exerciseAnim(e.es)).map((e) => e.es), []);
});
test('every figure is used by some exercise', () => {
  const used = new Set(EXERCISES.map((e) => exerciseAnim(e.es)));
  assert.deepEqual(Object.keys(EXERCISE_ANIMS).filter((k) => !used.has(EXERCISE_ANIMS[k])), []);
});
test('every mobility movement has a figure', () => {
  assert.deepEqual(MOBILITY.filter((m) => !mobilityAnim(m.id)).map((m) => m.id), []);
});
test('every mobility movement lights up its main muscles', () => {
  assert.deepEqual(MOBILITY.filter((m) => !Object.values(mobilityAnim(m.id)?.work ?? {}).includes(2)).map((m) => m.id), []);
});
test('every stretch holds its final position', () => {
  // En la mitad del tiempo, por lo menos, casi no se mueve.
  const lively = MOBILITY.filter((m) => m.kind === 'stretch').filter((m) => {
    const a = mobilityAnim(m.id), line = timeline(a.base, a.moves, 1, a.rest), n = 80;
    const at = Array.from({ length: n + 1 }, (_, i) => solve(poseAt(line.steps, line.total, Math.min(line.total - 1e-3, (line.total * i) / n)).pose));
    const slow = at.slice(1).filter((j, i) => ['neck', 'lh', 'rh', 'lk', 'rk'].every((k) => Math.hypot(...j[k].map((v, c) => v - at[i][k][c])) / (line.total / n) < 0.09)).length;
    return slow < n / 2;
  });
  assert.deepEqual(lively.map((m) => m.id), []);
});
test('no figure breaks or sinks into the floor', () => {
  const bad = [];
  for (const [id, a] of Object.entries({ ...EXERCISE_ANIMS, ...MOBILITY_ANIMS })) {
    assert.ok(Number.isFinite(peakAt(a)), id);
    const line = timeline(a.base, a.moves, 1, a.rest);
    let low = Infinity, part = '';
    for (let i = 0; i <= 60; i++) {
      for (const [k, p] of Object.entries(solve(poseAt(line.steps, line.total, (line.total * i) / 60).pose))) {
        if (!Array.isArray(p) || p.length !== 3 || /^l?r?t$/.test(k)) continue;
        assert.ok(p.every(Number.isFinite), `${id} ${k}`);
        if (p[1] < low) [low, part] = [p[1], k];
      }
    }
    if (low < -0.02) bad.push(`${id} ${part} ${low.toFixed(3)}`);
  }
  assert.deepEqual(bad, []);
});
