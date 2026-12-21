import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { ESLint } from 'eslint'
import { lintable } from './git-quality.mjs'

const [output] = process.argv.slice(2)
const rule = 'goonk/no-use-effect'
const files = execFileSync('git', ['ls-files', '-z', '--', 'src', 'web'], { encoding: 'utf8' })
  .split('\0').filter(file => lintable.test(file))
const eslint = new ESLint({
  overrideConfigFile: 'tests/quality/eslint.config.mjs',
  allowInlineConfig: false,
  ruleFilter: ({ ruleId }) => ruleId === rule,
})
const included = []
const ignored = []
for (const file of files) {
  if (await eslint.isPathIgnored(file)) {
    ignored.push(file)
    continue
  }
  const config = await eslint.calculateConfigForFile(file)
  assert.equal(config.rules[rule][0], 2, file)
  included.push(file)
}
assert.ok(included.some(file => file.startsWith('src/')))
assert.ok(included.some(file => file.startsWith('web/')))
const results = await eslint.lintFiles(included)
assert.equal(results.length, included.length)
const messages = results.flatMap(({ filePath, messages }) =>
  messages.map(message => ({ filePath, ...message })),
)
writeFileSync(output, JSON.stringify({
  revision: process.env.GITHUB_SHA, run: process.env.GITHUB_RUN_ID,
  rule, included, ignored, messages,
}, null, 2) + '\n')
assert.deepEqual(messages, [])
