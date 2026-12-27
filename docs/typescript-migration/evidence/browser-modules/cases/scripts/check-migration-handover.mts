import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const loadModule = false

const ENTRY_PATH = 'MIGRATION_TYPESCRIPT.md'
const LOT_DIRECTORY = 'docs/typescript-migration/lots'
const LOT_PATH = `${LOT_DIRECTORY}/P08-fixture.md`
const ENTRY = `# Suivi du test\n\n| Dernier relais | [Lot](${LOT_PATH}) |\n`
const HANDOVER = '# Lot synthétique\n\nReprendre le contrôle du relais.\n'
const ENVIRONMENT = {
  PATH: process.env['PATH'],
  LC_ALL: 'C',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
}

function git(repository: string, argumentsList: string[]): void {
  execFileSync('git', argumentsList, {
    cwd: repository,
    env: ENVIRONMENT,
    stdio: 'pipe',
  })
}

function execute(
  executable: string,
  repository: string,
  status: number,
  stderr: string,
): void {
  const result = spawnSync(process.execPath, [executable], {
    cwd: repository,
    env: ENVIRONMENT,
    encoding: 'utf8',
  })

  assert.ifError(result.error)
  assert.equal(result.signal, null)
  assert.equal(result.status, status, executable)
  assert.equal(result.stdout, '', executable)
  assert.equal(result.stderr, stderr, executable)
}

const SCENARIOS = [
  {
    label: 'refuse un suivi uniquement dans le dossier',
    staged: [],
    lot: HANDOVER,
    status: 1,
    stderr: `Actualiser et indexer ${ENTRY_PATH} avant le commit.\n`,
  },
  {
    label: 'refuse la fiche liée absente de l’index',
    staged: [ENTRY_PATH],
    lot: HANDOVER,
    status: 1,
    stderr:
      'Actualiser et indexer la fiche « Dernier relais » liée dans le suivi.\n',
  },
  {
    label: 'refuse la copie du suivi au début de la fiche indexée',
    staged: [ENTRY_PATH, LOT_PATH],
    lot: `\n  ${ENTRY}\n## Faux historique\n`,
    status: 1,
    stderr: `Restaurer l’historique de ${LOT_PATH} avant le commit. La fiche commence par une copie de ${ENTRY_PATH}.\n`,
  },
  {
    label: 'accepte la fiche indexée malgré les modifications hors index',
    staged: [ENTRY_PATH, LOT_PATH],
    lot: HANDOVER,
    status: 0,
    stderr: '',
  },
]

export default function handoverCases(): Iterable<
  readonly [string, (namespace: unknown, address: string) => string]
> {
  return SCENARIOS.map((scenario) => {
    function exercise(_namespace: unknown, address: string): string {
      const repository = mkdtempSync(join(tmpdir(), 'goonk-p08-handover-'))
      const entry = join(repository, ENTRY_PATH)
      const lot = join(repository, LOT_PATH)

      try {
        git(repository, ['init', '--quiet', '--template='])
        mkdirSync(join(repository, LOT_DIRECTORY), { recursive: true })
        writeFileSync(entry, ENTRY)
        writeFileSync(lot, scenario.lot)

        if (scenario.staged.length > 0) {
          git(repository, ['add', '--', ...scenario.staged])
        }

        writeFileSync(entry, '# Suivi modifié hors index, sans lien\n')
        writeFileSync(lot, HANDOVER)
        execute(
          fileURLToPath(address),
          repository,
          scenario.status,
          scenario.stderr,
        )
      } finally {
        rmSync(repository, { recursive: true, force: true })
      }

      return scenario.label
    }

    return [scenario.label, exercise]
  })
}
