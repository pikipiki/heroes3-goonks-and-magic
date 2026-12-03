import {execFileSync} from 'node:child_process';

const entryPath = 'MIGRATION_TYPESCRIPT.md';
const lotDirectory = 'docs/typescript-migration/lots';

function readGit(argumentsList) {
  return execFileSync('git', argumentsList, {encoding: 'utf8'});
}

function verifyHandover() {
  const updatedPaths = new Set(readGit([
    'diff', '--cached', '--name-only', '--no-renames', '--diff-filter=AM',
    '-z', '--', entryPath, lotDirectory,
  ]).split('\0'));
  if (!updatedPaths.has(entryPath)) {
    throw new Error(`Actualiser et indexer ${entryPath} avant le commit.`);
  }

  const entry = readGit(['show', `:${entryPath}`]);
  const lotLink = entry.match(
    /^\| Dernier relais \| \[[^\]\n]+\]\((docs\/typescript-migration\/lots\/[\w-]+\.md)\) \|$/m,
  );
  if (!lotLink || !updatedPaths.has(lotLink[1])) {
    throw new Error('Actualiser et indexer la fiche « Dernier relais » liée dans le suivi.');
  }
}

try {
  verifyHandover();
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
