import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const coverage = JSON.parse(readFileSync(new URL('./coverage/coverage-summary.json', import.meta.url), 'utf8'));
const modulePath = fileURLToPath(new URL('../../web/native-dialog.mjs', import.meta.url));
for (const metric of ['lines', 'statements', 'functions', 'branches']) {
  const result = coverage[modulePath]?.[metric];
  if (!result?.total || result.covered !== result.total) {
    throw new Error(`Expected complete, nonempty ${metric} coverage for ${modulePath}`);
  }
}
