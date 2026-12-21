import { join } from 'node:path'
import { expect, test } from 'vitest'
import { cli, copy, fixture, git, put } from './wave3-fixture.mjs'

const target = 'tests/quality/git-quality.mjs'
const ruleFile = 'tests/quality/no-hidden-native-ui.mjs'
const query = `import { newNativeVisibilityRules } from './tests/quality/git-quality.mjs'
console.log(JSON.stringify([...newNativeVisibilityRules(process.argv[2], process.argv[3] === 'true')]))`
function setup(root) {
  copy(root, target)
  put(root, 'query.mjs', query)
  put(root, 'src/base.mjs', 'export const base = 1\n')
  git(root, 'init', '-q')
  git(root, 'add', 'src/base.mjs')
  git(root, 'commit', '-qm', 'base')
  return git(root, 'rev-parse', 'HEAD')
}
function rules(root, base, staged) {
  const result = cli(
    root,
    target,
    [base, String(staged)],
    join(root, 'query.mjs'),
  )
  expect(result.status, result.stderr).toBe(0)
  return JSON.parse(result.stdout)
}

test('accepts one staged rule and rejects an additional staged source', () => {
  fixture((root) => {
    const base = setup(root)
    put(root, ruleFile, 'export {}\n')
    git(root, 'add', ruleFile)
    expect(rules(root, base, true)).toEqual(['goonk/no-hidden-native-ui'])
    put(root, 'src/sample.mjs', 'export const sample = 1\n')
    git(root, 'add', 'src/sample.mjs')
    expect(rules(root, base, true)).toEqual([])
  })
})
test('recognizes a committed rule in non-staged mode', () => {
  fixture((root) => {
    const base = setup(root)
    put(root, ruleFile, 'export {}\n')
    git(root, 'add', ruleFile)
    git(root, 'commit', '-qm', 'rule')
    expect(rules(root, base, false)).toEqual(['goonk/no-hidden-native-ui'])
  })
})
