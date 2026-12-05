import { ESLint } from 'eslint'
import { fileURLToPath } from 'node:url'
import {
  canSeedNativeVisibility,
  changedSources,
  git,
  lintable,
  nativeVisibilityRule,
  repository,
} from './git-quality.mjs'

const suppressionsPath = 'tests/quality/eslint-suppressions.json'
const staged = JSON.parse(git(['show', ':' + suppressionsPath]))
const previous = JSON.parse(git(['show', 'HEAD:' + suppressionsPath]))
const seedNativeVisibility = canSeedNativeVisibility('HEAD', true)

for (const [file, rules] of Object.entries(staged)) {
  for (const [rule, { count }] of Object.entries(rules)) {
    if (rule === nativeVisibilityRule && seedNativeVisibility) continue
    if (count > (previous[file]?.[rule]?.count ?? 0)) {
      throw new Error(`New lint suppression: ${file} (${rule})`)
    }
  }
}

const eslint = new ESLint({
  cwd: repository,
  overrideConfigFile: fileURLToPath(
    new URL('./eslint.config.mjs', import.meta.url),
  ),
})

for (const file of changedSources(['--cached']).filter((path) =>
  lintable.test(path),
)) {
  const [result] = await eslint.lintText(git(['show', ':' + file]), {
    filePath: file,
    warnIgnored: true,
  })
  const diagnostics = Map.groupBy(result.messages, ({ ruleId }) => ruleId)
  for (const [rule, messages] of diagnostics) {
    if (rule && messages.length <= (staged[file]?.[rule]?.count ?? 0)) continue
    for (const { line, column, message } of messages) {
      console.error(
        `${file}:${line}:${column} ${message}${rule ? ` (${rule})` : ''}`,
      )
    }
    process.exitCode = 1
  }
}
