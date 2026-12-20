import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ignoredConfigAlias } from './eslint-config-alias.mjs'

const config='file:///tmp/fixture/repo/tests/quality/eslint.config.mjs'
const bound=base=>base===config
test('accepts only exact bound ignored ESLint config mtime alias',()=>{
  assert.equal(ignoredConfigAlias(`${config}?mtime=1797790417272`,bound),config)
  for(const url of [config,`${config}?mtime=1&x=2`,`${config}?mtime=1#x`,`${config}?mtime=-1`,`${config}?foo=1`,`${config.replace('eslint.config','check-staged-lint')}?mtime=1`,`${config.replace('/repo/','/repo/../repo/')}?mtime=1`]) assert.equal(ignoredConfigAlias(url,bound),null,url)
  assert.equal(ignoredConfigAlias(`${config}?mtime=1`,()=>false),null)
})
