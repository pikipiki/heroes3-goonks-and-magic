import { spawn } from 'node:child_process'
import {
  copyFileSync,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { compareStorybookPixels } from '../storybook-pixels.mts'
import {
  lockRun,
  nextJob,
  readQueue,
  recoverInterrupted,
  writeQueue,
} from './queue-store.mts'
import { captureEnvironment } from './matrix-plan.mjs'

import {
  completedAttempt,
  comparisonReport,
  failureStack,
  runnerQueue,
} from './runner-schema.mts'
import type {
  ActiveRun,
  CaptureJob,
  CommandJob,
  FailureDetails,
  ImageComparison,
  JobOutcome,
  ProcessResult,
  ProcessSettings,
  RunAttempt,
  RunnerOptions,
  RunnerQueue,
} from './runner.types.mts'

export function classifyFailure(
  log: string,
  { signal, missing = [] }: FailureDetails = {},
): string {
  if (
    /Executable doesn't exist|Cannot find module|ERR_MODULE_NOT_FOUND/.test(log)
  )
    return 'environnement'

  if (/AssertionError|ERR_ASSERTION/.test(log)) return 'assertion'

  if (
    /Target page, context or browser has been closed|browser has disconnected|Browser closed|crashed/i.test(
      log,
    )
  )
    return 'navigateur-planté'

  if (/Timeout \d+ms exceeded|TimeoutError/.test(log)) return 'délai-dépassé'

  if (signal) return 'processus-tué'

  if (missing.length) return 'capture-manquante'

  return 'inconnu'
}

const transient = new Set([
  'navigateur-planté',
  'délai-dépassé',
  'processus-tué',
  'inconnu',
])

function runProcess(
  command: string,
  args: string[],
  { cwd, env, logFile, timeoutMs }: ProcessSettings,
): Promise<ProcessResult> {
  return new Promise((resolve) => {
    const log = createWriteStream(logFile, { flags: 'a' })
    log.write(`$ ${[command, ...args].join(' ')}\n`)
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    child.stdout.pipe(log, { end: false })
    child.stderr.pipe(log, { end: false })
    const timer = timeoutMs
      ? setTimeout(() => child.kill('SIGKILL'), timeoutMs)
      : null
    child.on('close', (code, signal) => {
      if (timer) clearTimeout(timer)

      log.end(`\n[exit ${code ?? ''} ${signal ?? ''}]\n`, () =>
        resolve({ code, signal }),
      )
    })
  })
}

function tail(file: string, lines = 40): string {
  if (!existsSync(file)) return ''

  return readFileSync(file, 'utf8').split('\n').slice(-lines).join('\n')
}

function compareImages(job: CaptureJob, run: ActiveRun): ImageComparison[] {
  const results = []
  for (const image of job.images) {
    const expected = join(run.baselineDir, job.suite, image)
    const actual = join(run.runDir, 'actual', job.suite, image)
    if (!existsSync(expected)) {
      results.push({ image, status: 'sans-référence' })
      continue
    }

    const { changedPixels, diff } = compareStorybookPixels(
      readFileSync(expected),
      readFileSync(actual),
    )
    if (changedPixels) {
      const differences = join(run.runDir, 'differences', job.suite)
      mkdirSync(differences, { recursive: true })
      writeFileSync(join(differences, image), PNG.sync.write(diff))
    }

    results.push({
      image,
      changedPixels,
      status: changedPixels ? 'écart' : 'identique',
    })
  }

  return results
}

async function executeCapture(
  job: CaptureJob,
  run: ActiveRun,
  logFile: string,
): Promise<JobOutcome> {
  const scratch = join(run.runDir, 'scratch', job.id)
  rmSync(scratch, { recursive: true, force: true })
  mkdirSync(scratch, { recursive: true })
  const reference = job.source === 'reference'
  const env = captureEnvironment({
    screens: job.screens,
    format: job.format,
    width: job.width,
    language: job.language,
    engine: job.engine,
    destination: scratch,
    label: job.id,
    captureSource: job.source,
    dependencyDir: reference ? scratch : undefined,
  })
  const outcome = await runProcess(process.execPath, [run.matrixRunner], {
    cwd: reference ? run.referenceDir : run.root,
    env,
    logFile,
    timeoutMs: run.jobTimeoutMs,
  })
  const produced = new Set(readdirSync(scratch))
  const missing = job.images.filter((image) => !produced.has(image))
  if (outcome.code !== 0 || missing.length) {
    return { ...outcome, missing, ok: false }
  }

  const destination = reference
    ? join(run.baselineDir, job.suite)
    : join(run.runDir, 'actual', job.suite)
  mkdirSync(destination, { recursive: true })
  for (const image of job.images) {
    renameSync(join(scratch, image), join(destination, image))
    const deps = `deps-${image.replace(/\.png$/, '')}.json`
    if (reference && produced.has(deps)) {
      renameSync(join(scratch, deps), join(destination, deps))
    }
  }

  for (const report of readdirSync(scratch).filter((file) =>
    file.endsWith('.json'),
  )) {
    copyFileSync(join(scratch, report), join(run.runDir, 'logs', report))
  }

  rmSync(scratch, { recursive: true, force: true })

  return {
    ...outcome,
    ok: true,
    results: reference ? undefined : compareImages(job, run),
  }
}

async function executeCommand(
  job: CommandJob,
  run: ActiveRun,
  logFile: string,
): Promise<JobOutcome> {
  const [command, ...args] = job.command
  const outcome = await runProcess(command, args, {
    cwd: job.cwd ?? run.root,
    env: { ...process.env, ...(job.env ?? {}) },
    logFile,
    timeoutMs: job.timeoutMs ?? run.jobTimeoutMs,
  })
  let results
  if (job.comparison && existsSync(job.comparison)) {
    const { results: compared = [] } = comparisonReport(
      JSON.parse(readFileSync(job.comparison, 'utf8')),
    )
    results = compared.map(({ file, image, changedPixels }) => ({
      image: file ?? image,
      changedPixels,
      status: changedPixels ? 'écart' : 'identique',
    }))
  }

  return { ...outcome, ok: outcome.code === 0, missing: [], results }
}

export async function runQueue(
  runDir: string,
  { maxAttempts = 3, onEvent = console.log }: RunnerOptions = {},
): Promise<RunnerQueue> {
  const unlock = lockRun(runDir)
  try {
    const queue = runnerQueue(readQueue(runDir))
    const recovered = recoverInterrupted(queue)
    if (recovered)
      onEvent(`${recovered} job(s) interrompu(s) remis dans la file.`)

    writeQueue(runDir, queue)
    const run = { ...queue.context, runDir }
    mkdirSync(join(runDir, 'logs'), { recursive: true })
    for (;;) {
      const job = nextJob(queue)
      writeQueue(runDir, queue)
      if (!job) break

      const done = queue.jobs.filter(
        (entry) => entry.status === 'passed',
      ).length
      onEvent(`[${done + 1}/${queue.jobs.length}] ${job.id}`)
      job.status = 'running'
      job.attempts = (job.attempts ?? 0) + 1
      const startedAt = new Date()
      writeQueue(runDir, queue)
      const logFile = join(runDir, 'logs', `${job.id}.log`)
      writeFileSync(
        logFile,
        `# tentative ${job.attempts} · ${startedAt.toISOString()}\n`,
        { flag: 'a' },
      )
      let outcome
      try {
        outcome =
          job.kind === 'capture'
            ? await executeCapture(job, run, logFile)
            : await executeCommand(job, run, logFile)
      } catch (error) {
        writeFileSync(logFile, `${failureStack(error)}\n`, { flag: 'a' })
        outcome = { ok: false, code: null, signal: null, missing: [] }
      }

      const entry: RunAttempt = {
        attempt: job.attempts,
        startedAt: startedAt.toISOString(),
        endedAt: new Date().toISOString(),
        seconds: Math.round((Date.now() - startedAt.valueOf()) / 100) / 10,
        exit: outcome.code,
        signal: outcome.signal,
      }
      if (outcome.ok) {
        job.status = 'passed'
        job.results = outcome.results
        entry.status = 'passed'
      } else {
        const log = tail(logFile, 200)
        entry.status = 'failed'
        entry.classification = classifyFailure(log, outcome)
        entry.missing = outcome.missing?.slice(0, 10)
        const retry =
          transient.has(entry.classification) && job.attempts < maxAttempts
        job.status = retry ? 'pending' : 'failed'
        onEvent(
          `  échec (${entry.classification})${retry ? ', nouvelle tentative' : ''} — journal : ${logFile}`,
        )
      }

      job.history.push(completedAttempt(entry))
      writeQueue(runDir, queue)
    }

    return runnerQueue(readQueue(runDir))
  } finally {
    unlock()
  }
}
