import {fileURLToPath} from 'node:url';
import {ESLint} from 'eslint';
import {expect, it} from 'vitest';

const repository = fileURLToPath(new URL('../..', import.meta.url));
const eslint = new ESLint({cwd: repository, overrideConfigFile: 'tests/quality/eslint.config.mjs'});
const violations = async (source, extension = 'mjs') => {
  const [report] = await eslint.lintText(source, {filePath: `src/quality-probe.${extension}`});
  return report.messages.map(message => message.ruleId);
};

it('rejects one and two character bindings in JavaScript and TypeScript', async () => {
  expect(await violations('const x = 1; const id = 2;')).toEqual(['id-length', 'id-length']);
  expect(await violations('const id: number = 2;', 'mts')).toEqual(['id-length']);
  expect(await violations('const {id} = hero; const {hp = 1} = creature;'))
    .toEqual(['no-restricted-syntax', 'id-length']);
  expect(await violations('const hero = {id: 2}; const {id: heroId} = hero;')).toEqual([]);
});

it('requires large files and functions to be split', async () => {
  const statements = 'total += 1;\n'.repeat(301);
  expect(await violations(`let total = 0;\n${statements}`)).toContain('max-lines');
  expect(await violations(`function addTurns(total) {\n${'total += 1;\n'.repeat(81)}\nreturn total;\n}`))
    .toContain('max-lines-per-function');
});
