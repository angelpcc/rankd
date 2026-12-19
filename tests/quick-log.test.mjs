import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=ts.transpileModule(fs.readFileSync(new URL('../src/pages/mi-esquina/lib/quickLog.ts', import.meta.url),'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function harness({data=null,error=null}={}) {
  let writes=0;
  const query={select(){return this;},eq(){return this;},order(){return this;},limit(){return this;},maybeSingle:async()=>({data,error}),upsert:async()=>{writes++;return {error:null};},insert:async()=>{writes++;return {error:null};}};
  const scope={exports:{},require:name=>name.includes('supabase')?{supabase:{from:()=>query}}:name.includes('dbState')?{isMissingColumn:()=>false}:{isoOf:()=> '2026-10-09'}};
  vm.runInNewContext(source,scope); return {...scope.exports,writes:()=>writes};
}
test('a failed hydration read cannot overwrite an existing total with zero',async()=>{
  const api=harness({error:new Error('offline')}); await assert.rejects(()=>api.sumarAgua('demo',250)); assert.equal(api.writes(),0);
});
test('weight lookup failure never falls through to inserting a duplicate',async()=>{
  const api=harness({error:new Error('offline')}); assert.equal(await api.guardarPesoHoy('demo',70),false); assert.equal(api.writes(),0);
});
test('an empty hydration day starts at zero; an existing day is incremented',async()=>{
  const fresh=harness(); assert.equal(await fresh.sumarAgua('demo',250),250); assert.equal(fresh.writes(),1);
  const existing=harness({data:{amount_ml:750}}); assert.equal(await existing.sumarAgua('demo',250),1000);
});
