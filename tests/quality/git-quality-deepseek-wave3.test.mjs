import { expect, test } from 'vitest'
import { cli, copy, fixture, git, put } from './wave3-fixture.mjs'
import { join } from 'node:path'
const target = 'tests/quality/git-quality.mjs'

test('classifies rules and queries only a disposable repository', () => {
  fixture((root) => {
    copy(root, target)
    git(root, 'init', '-q')
    put(root, 'src/sample.mjs', 'export const value = 1\n')
    git(root, 'add', '--all')
    git(root, 'commit', '--no-gpg-sign', '-qm', 'fixture')
    const base = git(root, 'rev-parse', 'HEAD')
    put(root, 'src/sample.mjs', 'export const value = 2\n')
    put(root, 'tests/quality/test-interaction-policy.mjs', 'export {}\n')
    put(root, 'tests/quality/no-fixed-test-wait.mjs', 'export {}\n')
    git(root, 'add', '--all')
    git(root, 'commit', '--no-gpg-sign', '-qm', 'rules')
    put(
      root,
      'query.mjs',
      `import * as rules from './${target}';\nconst base=process.argv[2];\nconsole.log(JSON.stringify({interaction:['testing-library/no-node-access','playwright/no-wait-for-timeout','goonk/no-browser-test-bypass','goonk/no-dom-test-bypass','goonk/no-unawaited-browser-action','no-unused-vars'].map(rules.isInteractionRule),ratchet:[rules.timerRule,rules.fixedWaitRule,'goonk/no-dom-test-bypass','no-unused-vars'].map(rules.isRatchetedRule),newInteraction:[rules.isInteractionPolicyNew(base),rules.isInteractionPolicyNew('HEAD')],newWait:[rules.isFixedWaitRuleNew(base),rules.isFixedWaitRuleNew('HEAD')],changed:rules.changedSources([base]).sort()}));\n`,
    )
    const result = cli(root, target, [base], join(root, 'query.mjs'))
    expect(result.status, result.stderr).toBe(0)
    expect(JSON.parse(result.stdout)).toEqual({
      interaction: [true, true, true, true, true, false],
      ratchet: [true, true, true, false],
      newInteraction: [true, false],
      newWait: [true, false],
      changed: [
        'src/sample.mjs',
        'tests/quality/no-fixed-test-wait.mjs',
        'tests/quality/test-interaction-policy.mjs',
      ],
    })
  })
})
