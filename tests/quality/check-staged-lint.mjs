import { ESLint } from 'eslint'
import { fileURLToPath } from 'node:url'
import {
  changedSources,
  git,
  lintable,
  newNativeVisibilityRules,
  newTimerDiagnostics,
  repository,
  fixedWaitRule,
  initialFixedWaitDebt,
  isFixedWaitRuleNew,
  timerRules,
} from './git-quality.mjs'

const suppressionsPath = 'tests/quality/eslint-suppressions.json'
const staged = JSON.parse(git(['show', ':' + suppressionsPath]))
const previous = JSON.parse(git(['show', 'HEAD:' + suppressionsPath]))
const newVisibilityRules = newNativeVisibilityRules('HEAD', true)

const eslint = new ESLint({
  cwd: repository,
  overrideConfigFile: fileURLToPath(
    new URL('./eslint.config.mjs', import.meta.url),
  ),
})

const fixedWaitRuleIsNew = isFixedWaitRuleNew('HEAD')

for (const [file, rules] of Object.entries(staged)) {
  for (const [rule, { count }] of Object.entries(rules)) {
    if (newVisibilityRules.has(rule)) continue
    if (
      rule === fixedWaitRule &&
      fixedWaitRuleIsNew &&
      count <= (await initialFixedWaitDebt(eslint, file, 'HEAD'))
    )
      continue
    if (count > (previous[file]?.[rule]?.count ?? 0)) {
      throw new Error(`New lint suppression: ${file} (${rule})`)
    }
  }
}

for (const file of changedSources(['--cached']).filter((path) =>
  lintable.test(path),
)) {
  const [result] = await eslint.lintText(git(['show', ':' + file]), {
    filePath: file,
    warnIgnored: true,
  })
  const diagnostics = Map.groupBy(result.messages, ({ ruleId }) => ruleId)
  for (const [rule, messages] of diagnostics) {
    let rejected = messages
    if (rule && messages.length <= (staged[file]?.[rule]?.count ?? 0)) {
      if (!timerRules.includes(rule)) continue
      rejected = await newTimerDiagnostics(
        eslint,
        file,
        messages,
        'HEAD',
        true,
        rule,
      )
    }
    for (const { line, column, message } of rejected) {
      console.error(
        `${file}:${line}:${column} ${message}${rule ? ` (${rule})` : ''}`,
      )
    }
    if (rejected.length) process.exitCode = 1
  }
}
