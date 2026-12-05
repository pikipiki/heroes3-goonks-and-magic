import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {canSeedNativeVisibility, git, lintable, nativeVisibilityRule, repository, sourceScopes} from './git-quality.mjs';

const baselinePath = 'tests/quality/eslint-suppressions.json';
const baseCommit = process.env.QUALITY_BASE;
if (baseCommit && baseCommit !== '0'.repeat(40)) {
  if (!/^[a-f0-9]{40}$/.test(baseCommit)) throw new Error('QUALITY_BASE requires a full commit hash');
  const previous = git(['ls-tree', '--name-only', baseCommit, '--', baselinePath]);
  if (previous.trim()) {
    const oldDebt = JSON.parse(git(['show', `${baseCommit}:${baselinePath}`]));
    const currentDebt = JSON.parse(readFileSync(new URL('./eslint-suppressions.json', import.meta.url), 'utf8'));
    const timerRulePath = 'tests/quality/no-set-timeout.mjs';
    const timerRuleIsNew = !git(['ls-tree', '--name-only', baseCommit, '--', timerRulePath]).trim();
    const seedNativeVisibility = canSeedNativeVisibility(baseCommit);
    for (const [file, rules] of Object.entries(currentDebt)) {
      for (const [rule, {count}] of Object.entries(rules)) {
        if (rule === 'goonk/no-set-timeout' && timerRuleIsNew) continue;
        if (rule === nativeVisibilityRule && seedNativeVisibility) continue;
        if (count > (oldDebt[file]?.[rule]?.count ?? 0)) {
          throw new Error(`New lint suppression: ${file} (${rule})`);
        }
      }
    }
  }
}

const sourceFiles = git(['ls-files', '-z', '--', ...sourceScopes]).split('\0')
  .filter(filename => lintable.test(filename));
const result = spawnSync(process.execPath, [
  fileURLToPath(new URL('./node_modules/eslint/bin/eslint.js', import.meta.url)),
  '--config', 'tests/quality/eslint.config.mjs', '--suppressions-location', baselinePath, '--max-warnings', '0',
  ...process.argv.slice(2), '--', ...sourceFiles,
], {cwd: repository, stdio: 'inherit'});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
