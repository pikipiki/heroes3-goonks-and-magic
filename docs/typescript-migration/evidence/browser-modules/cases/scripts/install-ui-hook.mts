import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const loadModule = false

interface Scenario {
  readonly label: string
  readonly installed?: string
  readonly backup?: string
  readonly conflict?: boolean
}

const SIGNATURE = '# Installed by scripts/install-ui-hook.mjs;'
const REPLACEMENT = `#!/bin/sh\n${SIGNATURE}\necho verified\n`
const CURRENT = `#!/bin/sh\n${SIGNATURE}\necho older\n`
const FOREIGN = '#!/bin/sh\necho custom\n'
const PREVIOUS = '#!/bin/sh\necho saved\n'
const GRAPHIFY = '#!/bin/sh\necho Graphify\n'
const EXECUTABLE = 0o755
const PERMISSIONS = 0o777
const SUCCESS =
  'Pre-commit checks for handover, UI, ESLint and Prettier installed; existing Graphify hooks preserved.\n'
const FAILURE = 'Existing UI hook backup must be reviewed before installation'
const GIT_PROBE = `#!/bin/sh
[ "$#" -eq 3 ] && [ "$1" = rev-parse ] && [ "$2" = --git-path ] && [ "$3" = hooks ] || exit 91
printf '  %s  \\n' 'git hooks'
`
const CASES: readonly Scenario[] = [
  { label: 'fresh install' },
  { label: 'replacement and preservation of foreign hook', installed: FOREIGN },
  { label: 'reinstall the project hook', installed: CURRENT },
  {
    label: 'reinstall with an existing backup',
    installed: CURRENT,
    backup: PREVIOUS,
  },
  {
    label: 'refuse to overwrite the backup',
    installed: FOREIGN,
    backup: PREVIOUS,
    conflict: true,
  },
]

function readIfPresent(filename: string): string | undefined {
  return existsSync(filename) ? readFileSync(filename, 'utf8') : undefined
}

function check(filename: string, scenario: Scenario): void {
  const workspace = mkdtempSync(join(tmpdir(), 'goonk-hook-proof-'))

  try {
    const tools = join(workspace, 'tools')
    const source = join(workspace, '.githooks')
    const hooks = join(workspace, 'git hooks')
    const target = join(hooks, 'pre-commit')
    const backup = join(hooks, 'pre-commit.before-ui')
    const unrelated = join(hooks, 'post-merge')
    const program = join(tools, 'git')
    mkdirSync(tools)
    mkdirSync(source)
    writeFileSync(program, GIT_PROBE)
    chmodSync(program, EXECUTABLE)
    writeFileSync(join(source, 'pre-commit'), REPLACEMENT)

    if (scenario.installed !== undefined) {
      mkdirSync(hooks)
      writeFileSync(unrelated, GRAPHIFY)
      writeFileSync(target, scenario.installed)
    }

    if (scenario.backup !== undefined) {
      writeFileSync(backup, scenario.backup)
    }

    const processPath = tools + delimiter + (process.env.PATH ?? '')
    const result = spawnSync(process.execPath, [filename], {
      cwd: workspace,
      env: { PATH: processPath, LC_ALL: 'C' },
      encoding: 'utf8',
    })

    assert.equal(result.error, undefined, scenario.label)
    assert.equal(result.signal, null, scenario.label)

    if (scenario.conflict) {
      assert.equal(result.status, 1, scenario.label)
      assert.equal(result.stdout, '', scenario.label)
      assert.ok(result.stderr.includes(FAILURE), result.stderr)
      assert.equal(readIfPresent(target), FOREIGN, scenario.label)
      assert.equal(readIfPresent(backup), PREVIOUS, scenario.label)
    } else {
      assert.equal(result.status, 0, result.stderr)
      assert.equal(result.stdout, SUCCESS, scenario.label)
      assert.equal(result.stderr, '', scenario.label)
      assert.equal(readFileSync(target, 'utf8'), REPLACEMENT, scenario.label)
      assert.equal(
        statSync(target).mode & PERMISSIONS,
        EXECUTABLE,
        scenario.label,
      )
      const expectedBackup =
        scenario.installed === FOREIGN ? FOREIGN : scenario.backup

      assert.equal(readIfPresent(backup), expectedBackup, scenario.label)

      if (scenario.installed === FOREIGN) {
        assert.equal(
          statSync(backup).mode & PERMISSIONS,
          EXECUTABLE,
          scenario.label,
        )
      }
    }

    const expectedOther =
      scenario.installed === undefined ? undefined : GRAPHIFY
    assert.equal(readIfPresent(unrelated), expectedOther, scenario.label)
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
}

export default function installHookCases(): Iterable<
  readonly [string, (namespace: unknown, address: string) => string]
> {
  return CASES.map((scenario) => {
    function exercise(_namespace: unknown, address: string): string {
      check(fileURLToPath(address), scenario)

      return scenario.label
    }

    return [scenario.label, exercise]
  })
}
