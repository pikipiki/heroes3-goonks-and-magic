import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {coveredModules} from './covered-modules.mjs';

const coverage = JSON.parse(readFileSync(new URL('./coverage/coverage-summary.json', import.meta.url), 'utf8'));
const root = new URL('../..', import.meta.url);
for (const coveredModule of coveredModules) {
  const modulePath = fileURLToPath(new URL(coveredModule, root));
  for (const metric of ['lines', 'statements', 'functions', 'branches']) {
    const result = coverage[modulePath]?.[metric];
    const requiresItems = metric === 'lines' || metric === 'statements';
    if (!result || (requiresItems && !result.total) || result.covered !== result.total || result.pct !== 100) {
      throw new Error(`Expected complete, nonempty ${metric} coverage for ${coveredModule}`);
    }
  }
}
