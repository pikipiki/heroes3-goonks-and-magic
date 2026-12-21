import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {test} from 'node:test'
const suite=JSON.parse(readFileSync(process.env.QA_SUITE,'utf8'))
// Executable paths come from the trusted route policy, not provider outputs.
const allowed=new Set(['recompose-cli-coverage.mjs','rule-recompose.mjs'])
assert.ok(Array.isArray(suite)&&suite.length>0&&suite.length<=16)
for(const {route,candidate} of suite){
  assert.ok(allowed.has(route.target));assert.equal(candidate.cases.length,2)
  for(const c of candidate.cases){
    assert.equal(c.expected,'usage-error');assert.ok(c.args.every(x=>typeof x==='string'&&/^fixture-[a-z0-9]{1,16}$/u.test(x)))
    if(route.route==='data-only-cli-invalid-arity')assert.ok(route.required_case_lengths.includes(c.args.length))
    else {assert.equal(route.route,'data-only-cli-invalid-mode');assert.ok(c.args.length===0||JSON.stringify(c.args)==='["fixture-invalid"]')}
    test(`${route.target}: invalid CLI input ${c.args.length}`,()=>{
      const result=spawnSync(process.execPath,[route.target,...c.args],{encoding:'utf8',timeout:15000,env:{...process.env}})
      assert.ifError(result.error);assert.equal(result.status,1);assert.match(result.stderr,/usage:/u);assert.equal(result.stdout,'')
    })
  }
}
