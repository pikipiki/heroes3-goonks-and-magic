import { describe, expect, test } from 'vitest'
import { join } from 'node:path'
import { cli, copy, fixture, git, put } from './wave3-fixture.mjs'

const tool = 'tests/quality/git-quality.mjs'

function repo(run) {
  return fixture((root) => {
    git(root, 'init', '-q')
    put(
      root,
      'sample.mjs',
      'export const sample = 1\nexport const timer = setTimeout(() => 1, 0)\n',
    )
    put(root, 'other.mjs', 'export const other = 2\n')
    git(root, 'add', 'sample.mjs', 'other.mjs')
    git(root, 'commit', '-qm', 'base')
    return run(root, git(root, 'rev-parse', 'HEAD'))
  })
}

function query(root) {
  return put(
    root,
    'query.mjs',
    [
      "import { pathToFileURL } from 'node:url'",
      `const tool = await import(pathToFileURL(${JSON.stringify(join(root, tool))}).href)`,
      'const calls = []',
      'const eslint = {',
      '  async lintText(text, { filePath }) {',
      '    calls.push({ filePath, text })',
      '    return [{ messages: [{ ruleId: "goonk/no-set-timeout", line: 2, column: 1, endLine: 2, endColumn: 10 }, { ruleId: "goonk/no-fixed-test-wait", line: 3, column: 2, endLine: 3, endColumn: 5 }] }]',
      '  },',
      '}',
      'const base = process.argv[2]',
      'const absent = await tool.initialRuleDebt(eslint, "missing.mjs", base, "goonk/no-set-timeout")',
      'const first = await tool.initialRuleDebt(eslint, "sample.mjs", base, "goonk/no-set-timeout")',
      'const second = await tool.initialRuleDebt(eslint, "sample.mjs", base, "goonk/no-fixed-test-wait")',
      'const other = await tool.initialRuleDebt(eslint, "other.mjs", base, "goonk/no-set-timeout")',
      'const fixed = await tool.initialFixedWaitDebt(eslint, "sample.mjs", base)',
      'console.log(JSON.stringify({ absent, first, second, other, fixed, calls }))',
    ].join('\n'),
  )
}

describe('git-quality debt caches', () => {
  test('reuses base diagnostics per file and filters rules', () => {
    repo((root, base) => {
      copy(root, tool)
      query(root)
      const result = cli(root, tool, [base], join(root, 'query.mjs'))
      expect(result.status).toBe(0)
      const out = JSON.parse(result.stdout)
      expect(out.absent).toBe(0)
      expect(out.first).toBe(1)
      expect(out.second).toBe(1)
      expect(out.other).toBe(1)
      expect(out.fixed).toBe(1)
      expect(out.calls).toHaveLength(2)
      expect(out.calls[0].filePath).toBe('sample.mjs')
      expect(out.calls[0].text).toContain('setTimeout')
      expect(out.calls[1].filePath).toBe('other.mjs')
    })
  })
})
