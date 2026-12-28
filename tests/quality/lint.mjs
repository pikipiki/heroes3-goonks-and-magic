import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {ESLint} from 'eslint';
import {
  changedSources, git, lintable, newNativeVisibilityRules,
  newTimerDiagnostics, repository, sourceScopes, timerRule,
  fixedWaitRule, initialFixedWaitDebt, isFixedWaitRuleNew,
  isRatchetedRule, isInteractionRule, isInteractionPolicyNew, initialRuleDebt,
} from './git-quality.mjs';
import {verifiedLegacyRename} from './legacy-format-renames.mts';

const baselinePath = 'tests/quality/eslint-suppressions.json';
const configPath = fileURLToPath(new URL('./eslint.config.mjs', import.meta.url));
const baseCommit = process.env.QUALITY_BASE;
if (baseCommit && baseCommit !== '0'.repeat(40)) {
  if (!/^[a-f0-9]{40}$/.test(baseCommit)) throw new Error('QUALITY_BASE requires a full commit hash');
  const previous = git(['ls-tree', '--name-only', baseCommit, '--', baselinePath]);
  if (previous.trim()) {
    const oldDebt = JSON.parse(git(['show', `${baseCommit}:${baselinePath}`]));
    const currentDebt = JSON.parse(readFileSync(new URL('./eslint-suppressions.json', import.meta.url), 'utf8'));
    const timerRulePath = 'tests/quality/no-set-timeout.mjs';
    const timerRuleIsNew = !git(['ls-tree', '--name-only', baseCommit, '--', timerRulePath]).trim();
    const eslint = new ESLint({cwd: repository, overrideConfigFile: configPath});
    const fixedWaitRuleIsNew = isFixedWaitRuleNew(baseCommit);
    const interactionPolicyIsNew = isInteractionPolicyNew(baseCommit);
    const newVisibilityRules = newNativeVisibilityRules(baseCommit);
    for (const [file, rules] of Object.entries(currentDebt)) {
      for (const [rule, {count}] of Object.entries(rules)) {
        if (rule === timerRule && timerRuleIsNew) continue;
        if (rule === fixedWaitRule && fixedWaitRuleIsNew && count <= await initialFixedWaitDebt(eslint, file, baseCommit)) continue;
        if (interactionPolicyIsNew && isInteractionRule(rule) && count <= await initialRuleDebt(eslint, file, baseCommit, rule)) continue;
        if (newVisibilityRules.has(rule)) continue;
        if (count > (oldDebt[file]?.[rule]?.count ?? 0)) {
          const original = verifiedLegacyRename(file, baseCommit, [baseCommit, 'HEAD']);
          if (original !== undefined && currentDebt[original]?.[rule] === undefined) {
            if (count <= (oldDebt[original]?.[rule]?.count ?? 0)) continue;
          }
          throw new Error(`New lint suppression: ${file} (${rule})`);
        }
      }
    }
    const filesWithLegacyRules = changedSources([baseCommit]).filter(path =>
      Object.keys(currentDebt[path] ?? {}).some(rule => isRatchetedRule(rule)));
    for (const file of filesWithLegacyRules) {
      if (verifiedLegacyRename(file, baseCommit, [baseCommit, 'HEAD']) !== undefined) continue;
      const [current] = await eslint.lintFiles(file);
      const grouped = Map.groupBy(current.messages, ({ruleId}) => ruleId);
      for (const [rule, messages] of grouped) {
        if (!rule || !isRatchetedRule(rule) || !currentDebt[file]?.[rule]) continue;
        if (rule === timerRule && timerRuleIsNew) continue;
        const rejected = await newTimerDiagnostics(eslint, file, messages, baseCommit, false, rule);
        for (const {line, column, message} of rejected) {
          console.error(`${file}:${line}:${column} ${message} (${rule})`);
          process.exitCode = 1;
        }
      }
    }
  }
}

const sourceFiles = git(['ls-files', '-z', '--', ...sourceScopes]).split('\0')
  .filter(filename => lintable.test(filename));
const result = spawnSync(process.execPath, [
  fileURLToPath(new URL('./node_modules/eslint/bin/eslint.js', import.meta.url)),
  '--config', configPath, '--suppressions-location', baselinePath, '--max-warnings', '0',
  ...process.argv.slice(2), '--', ...sourceFiles,
], {cwd: repository, stdio: 'inherit'});
if (result.error) throw result.error;
process.exitCode ||= result.status ?? 1;
