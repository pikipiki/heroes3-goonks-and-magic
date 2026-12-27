import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, statfsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_MIN_FREE_GIB = 6
const BYTES_PER_GIB = 1024 ** 3
const INTERRUPTED = 130
const TERMINATED = 143
const SPARSE_CHECKOUT = [
  '/*',
  '!/outputs/**/*.zip',
  '!/outputs/**/*.gz',
  '!/outputs/**/*.png',
].join('\n')

export function assertLocalCheckSpace(directory: string): void {
  const minimum = Number(
    process.env['GOONK_CHECK_MIN_FREE_GIB'] ?? DEFAULT_MIN_FREE_GIB,
  )
  if (!Number.isFinite(minimum) || minimum <= 0) {
    throw new Error('GOONK_CHECK_MIN_FREE_GIB doit être un nombre positif.')
  }

  const { bavail, bsize } = statfsSync(directory)
  const available = (bavail * bsize) / BYTES_PER_GIB
  if (available < minimum) {
    const free = available.toFixed(1)

    throw new Error(
      `Espace libre insuffisant dans ${directory}. ${free} Gio disponibles, minimum ${minimum} Gio.`,
    )
  }
}

function runGit(
  directory: string,
  args: readonly string[],
  input?: string,
): string {
  return execFileSync('git', args, {
    cwd: directory,
    encoding: 'utf8',
    input,
  }).trim()
}

function prepareCheckout(
  repository: string,
  commit: string,
  checkout: string,
): void {
  runGit(repository, [
    'worktree',
    'add',
    '--detach',
    '--no-checkout',
    checkout,
    commit,
  ])

  if (process.env['GOONK_CHECK_INCLUDE_OUTPUTS'] === '1') {
    runGit(checkout, ['sparse-checkout', 'disable'])
  } else {
    runGit(
      checkout,
      ['sparse-checkout', 'set', '--no-cone', '--stdin'],
      SPARSE_CHECKOUT,
    )
  }

  runGit(checkout, ['reset', '--hard', commit])
}

function removeCheckout(
  repository: string,
  checkout: string,
  commit: string,
): boolean {
  if (!existsSync(checkout)) {
    return true
  }

  const status = runGit(checkout, [
    'status',
    '--porcelain=v2',
    '--branch',
    '--untracked-files=all',
  ])
  const cleanCheckout = `# branch.oid ${commit}\n# branch.head (detached)`
  if (status !== cleanCheckout) {
    return false
  }

  runGit(repository, ['worktree', 'remove', checkout])

  return true
}

function processGroupExists(childPid: number): boolean {
  try {
    process.kill(-childPid, 0)
  } catch (error) {
    const hasErrorCode = error instanceof Error && 'code' in error
    if (hasErrorCode && error.code === 'ESRCH') {
      return false
    }
  }

  return true
}

function runCheck(
  checkout: string,
  scratch: string,
  command: string,
  args: readonly string[],
): Promise<{ exitCode: number; activeProcesses: boolean }> {
  const child = spawn(command, args, {
    cwd: checkout,
    detached: true,
    env: { ...process.env, TMPDIR: scratch },
    stdio: 'inherit',
  })

  function stopChild(signal: NodeJS.Signals): void {
    const childPid = child.pid
    if (childPid === undefined) {
      return
    }

    try {
      process.kill(-childPid, signal)
    } catch (error) {
      console.error('Signal du contrôle non transmis.', error)
    }
  }

  function interrupt(): void {
    stopChild('SIGINT')
  }

  function terminate(): void {
    stopChild('SIGTERM')
  }

  function unbind(): void {
    process.off('SIGINT', interrupt)
    process.off('SIGTERM', terminate)
  }

  process.on('SIGINT', interrupt)
  process.on('SIGTERM', terminate)

  return new Promise((accept, reject) => {
    child.once('error', (error) => {
      unbind()
      reject(error)
    })
    child.once('close', (result, signal) => {
      unbind()
      const fallback = signal === 'SIGINT' ? INTERRUPTED : TERMINATED
      const exitCode = result ?? fallback
      const childPid = child.pid
      const activeProcesses =
        childPid !== undefined && processGroupExists(childPid)
      accept({ exitCode, activeProcesses })
    })
  })
}

export async function runLocalCheck(
  args: readonly string[],
  repository = process.cwd(),
  temporary = tmpdir(),
): Promise<number> {
  const [revision, separator, command, ...commandArgs] = args
  const missingCommand = !revision || !command
  if (missingCommand || separator !== '--') {
    throw new Error(
      'Utilisation : node tests/quality/local-check-workspace.mts <révision> -- <commande> [arguments]',
    )
  }

  assertLocalCheckSpace(temporary)
  assertLocalCheckSpace(repository)
  const commit = runGit(repository, [
    'rev-parse',
    '--verify',
    '--end-of-options',
    `${revision}^{commit}`,
  ])
  const workspace = mkdtempSync(join(temporary, 'goonk-check-'))
  const checkout = join(workspace, 'checkout')
  const scratch = join(workspace, 'scratch')
  let activeProcesses = false

  try {
    mkdirSync(scratch)
    prepareCheckout(repository, commit, checkout)

    const result = await runCheck(checkout, scratch, command, commandArgs)
    activeProcesses = result.activeProcesses

    return result.exitCode
  } finally {
    try {
      if (activeProcesses) {
        console.error(
          `Copie de contrôle conservée pour un processus encore actif : ${workspace}`,
        )
      } else if (removeCheckout(repository, checkout, commit)) {
        rmSync(workspace, { recursive: true, force: true })
      } else {
        console.error(
          `Copie de contrôle conservée avec ses changements : ${workspace}`,
        )
      }
    } catch (error) {
      console.error(`Copie de contrôle conservée : ${workspace}`, error)
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await runLocalCheck(process.argv.slice(2))
  } catch (error) {
    const message = String(error)
    console.error(message)
    process.exitCode = 1
  }
}
