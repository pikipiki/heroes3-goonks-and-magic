import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Linter } from 'eslint'
const allowed = {
  'rule-timeout': {file:'no-set-timeout.mjs', name:'setTimeout', good:'queueMicrotask(() => {})'},
  'rule-effect': {file:'no-use-effect.mjs', name:'useEffect', good:'useMemo(() => 1, [])'},
}
const target = allowed[process.env.QUALITY_LOT]
assert.ok(target)
const rule = (await import(`./tests/quality/${target.file}`)).default
const lint = (source) => new Linter().verify(source, [{
  languageOptions: {ecmaVersion:'latest',sourceType:'module'},
  plugins:{probe:{rules:{restricted:rule}}},rules:{'probe/restricted':'error'},
}])
test('rule flags direct and computed uses and permits unrelated actions', () => {
  for (const source of [`${target.name}(() => {})`,`globalThis['${target.name}'](() => {})`]) {
    const messages=lint(source)
    assert.equal(messages.length,1)
    assert.equal(messages[0].ruleId,'probe/restricted')
    assert.equal(messages[0].messageId,'restricted')
  }
  assert.deepEqual(lint(target.good),[])
  assert.deepEqual(lint(`const label = '${target.name}'`),[])
})
