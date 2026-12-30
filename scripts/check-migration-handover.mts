import { execFileSync } from 'node:child_process'
import { required } from '../src/browser/required-value.mts'

const entryPath = 'MIGRATION_TYPESCRIPT.md'
const lotDirectory = 'docs/typescript-migration/lots'

function readGit(argumentsList: readonly string[]): string {
  return execFileSync('git', argumentsList, { encoding: 'utf8' })
}

function verifyHandover(): void {
  const updatedPaths = new Set(
    readGit([
      'diff',
      '--cached',
      '--name-only',
      '--no-renames',
      '--diff-filter=AM',
      '-z',
      '--',
      entryPath,
      lotDirectory,
    ]).split('\0'),
  )
  if (!updatedPaths.has(entryPath)) {
    throw new Error(`Actualiser et indexer ${entryPath} avant le commit.`)
  }

  const entry = readGit(['show', `:${entryPath}`])
  const lotLink = entry.match(
    /^\| Dernier relais \| \[[^\]\n]+\]\((docs\/typescript-migration\/lots\/[\w-]+\.md)\) \|$/m,
  )
  if (
    !lotLink ||
    !updatedPaths.has(required(lotLink[1], 'migration handover path'))
  ) {
    throw new Error(
      'Actualiser et indexer la fiche « Dernier relais » liée dans le suivi.',
    )
  }

  const lotPath = required(lotLink[1], 'migration handover path')
  const handover = readGit(['show', `:${lotPath}`])
  if (handover.trimStart().startsWith(entry.trim())) {
    throw new Error(
      `Restaurer l’historique de ${lotPath} avant le commit. La fiche commence par une copie de ${entryPath}.`,
    )
  }
}

try {
  verifyHandover()
} catch (error) {
  if (!(error instanceof Error)) {
    throw new Error('Invalid migration handover failure')
  }

  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
