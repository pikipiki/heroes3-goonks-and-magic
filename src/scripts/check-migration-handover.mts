import { execFileSync } from 'node:child_process'

const ENTRY_PATH = 'MIGRATION_TYPESCRIPT.md'
const LOT_DIRECTORY = 'docs/typescript-migration/lots'
const LOT_LINK =
  /^\| Dernier relais \| \[[^\]\n]+\]\((docs\/typescript-migration\/lots\/[\w-]+\.md)\) \|$/mu

function readGit(argumentsList: string[]): string {
  return execFileSync('git', argumentsList, { encoding: 'utf8' })
}

function verifyHandover(): void {
  const changedPaths = readGit([
    'diff',
    '--cached',
    '--name-only',
    '--no-renames',
    '--diff-filter=AM',
    '-z',
    '--',
    ENTRY_PATH,
    LOT_DIRECTORY,
  ])
  const updatedPaths = new Set(changedPaths.split('\0'))

  if (!updatedPaths.has(ENTRY_PATH)) {
    throw new Error(`Actualiser et indexer ${ENTRY_PATH} avant le commit.`)
  }

  const entry = readGit(['show', `:${ENTRY_PATH}`])
  const lotPath = entry.match(LOT_LINK)?.[1]

  if (!lotPath || !updatedPaths.has(lotPath)) {
    throw new Error(
      'Actualiser et indexer la fiche « Dernier relais » liée dans le suivi.',
    )
  }

  const handover = readGit(['show', `:${lotPath}`])

  if (handover.trimStart().startsWith(entry.trim())) {
    throw new Error(
      `Restaurer l’historique de ${lotPath} avant le commit. La fiche commence par une copie de ${ENTRY_PATH}.`,
    )
  }
}

try {
  verifyHandover()
} catch (failure: unknown) {
  const errorObject = typeof failure === 'object' && failure !== null
  const hasMessage = errorObject && 'message' in failure
  const message = hasMessage ? failure.message : undefined

  process.stderr.write(`${message}\n`)
  process.exitCode = 1
}
