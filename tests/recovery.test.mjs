import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(fs.readFileSync(new URL('../src/lib/reloadPolicy.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const scope = { exports: {} };
vm.runInNewContext(code, scope);
const { shouldReloadChunk } = scope.exports;
test('chunk recovery stops offline and repeated deployment reloads', () => {
  assert.equal(shouldReloadChunk(false, null, 100000), false);
  assert.equal(shouldReloadChunk(true, null, 100000), true);
  assert.equal(shouldReloadChunk(true, '90000', 100000), false);
  assert.equal(shouldReloadChunk(true, '40000', 100000), true);
  assert.equal(shouldReloadChunk(true, 'invalid', 100000), true);
});

function worker({ online = true, fallback = true } = {}) {
  const handlers = {};
  const removed = [];
  const added = [];
  vm.runInNewContext(fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), {
    URL, Response,
    self: { registration: { scope: 'https://rankd.test/' }, clients: { claim: async () => {} }, skipWaiting: async () => {}, addEventListener: (name, fn) => { handlers[name] = fn; } },
    caches: { open: async () => ({ add: async url => { added.push(url); } }), keys: async () => ['rankd-v2', 'other-app', 'rankd-offline-v3', 'rankd-offline-__APP_BUILD__'], delete: async key => { removed.push(key); }, match: async () => fallback ? new Response('offline screen') : undefined },
    fetch: async () => { if (!online) throw new TypeError('offline'); return new Response('network'); },
  });
  return { handlers, removed, added };
}
test('installation caches fallback; activation drops older RANKD versions and keeps other apps', async () => {
  const { handlers, removed, added } = worker();
  let promise;
  handlers.install({ waitUntil: value => { promise = value; } }); await promise;
  assert.deepEqual(added, ['https://rankd.test/offline.html']);
  handlers.activate({ waitUntil: value => { promise = value; } }); await promise;
  assert.deepEqual(removed, ['rankd-v2', 'rankd-offline-v3']);
});
test('offline navigation returns a response even when its cache is missing', async () => {
  for (const fallback of [true, false]) {
    const { handlers } = worker({ online: false, fallback });
    let response;
    handlers.fetch({ request: { method: 'GET', mode: 'navigate', url: 'https://rankd.test/mi-esquina' }, respondWith: value => { response = value; } });
    const result = await response;
    assert.equal(result.status, fallback ? 200 : 503);
    assert.ok((await result.text()).length > 0);
  }
});
test('API requests and writes never receive a cached page', () => {
  const { handlers } = worker();
  for (const request of [
    { method: 'POST', mode: 'navigate', url: 'https://rankd.test/mi-esquina' },
    { method: 'GET', mode: 'navigate', url: 'https://rankd.test/api/coach' },
    { method: 'GET', mode: 'cors', url: 'https://rankd.test/data' },
  ]) handlers.fetch({ request, respondWith: () => assert.fail('Unexpected interception') });
});
