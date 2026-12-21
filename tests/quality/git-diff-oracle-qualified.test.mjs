import { join } from 'node:path'
import { expect, test } from 'vitest'
import { cli, copy, fixture, git, put } from './wave3-fixture.mjs'

const target = 'tests/quality/git-quality.mjs'
const query = `import { newTimerDiagnostics } from './tests/quality/git-quality.mjs'
const base = process.argv[2]
const file = 'src/example.mjs'
const messages = [1,2].map(line => ({ ruleId: 'goonk/no-set-timeout', line, endLine: line, column: 1, endColumn: 5 }))
const eslint = { async lintText() { return [{ messages }] } }
const kept = await newTimerDiagnostics(eslint, file, messages, base)
const empty = await newTimerDiagnostics({ async lintText() { throw Error('unexpected lint') } }, file, [], base)
console.log(JSON.stringify({ kept: kept.map(m => m.line), empty }))`

test('retains the changed diagnostic only and skips lint for empty input', () => {
  fixture((root) => {
    copy(root, target)
    put(root, 'src/example.mjs', 'one\ntwo\nthree\n')
    git(root, 'init', '-q')
    git(root, 'add', 'src/example.mjs')
    git(root, 'commit', '-qm', 'base')
    const base = git(root, 'rev-parse', 'HEAD')
    put(root, 'src/example.mjs', 'one\nchanged\nthree\n')
    put(root, 'query.mjs', query)
    const result = cli(root, target, [base], join(root, 'query.mjs'))
    expect(result.status, result.stderr).toBe(0)
    expect(JSON.parse(result.stdout)).toEqual({ kept: [2], empty: [] })
  })
})
