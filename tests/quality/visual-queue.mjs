import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { duplicates, explain, show } from './visual/inspect.mjs'
import { planRun, rebuildMap } from './visual/planner.mjs'
import { cacheRoot, git, prepareReference } from './visual/workspace.mjs'
import { readQueue, requeue, writeQueue } from './visual/queue-store.mjs'
import { writeReport } from './visual/report.mjs'
import { runQueue } from './visual/runner.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const runsDir = join(cacheRoot(), 'runs')

function parseArguments(argv) {
  const [command = 'help', ...rest] = argv
  const options = { command, positional: [], filters: {} }
  const list = (value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  for (let index = 0; index < rest.length; index += 1) {
    const value = rest[index]
    const next = () => rest[++index]
    if (value === '--base') options.base = next()
    else if (value === '--run') options.run = next()
    else if (value === '--attempts') options.attempts = Number(next())
    else if (value === '--suite') options.filters.suites = list(next())
    else if (value === '--screen') options.filters.screens = list(next())
    else if (value === '--engine') options.filters.engines = list(next())
    else if (value === '--lang') options.filters.languages = list(next())
    else if (value === '--width')
      options.filters.widths = list(next()).map(Number)
    else if (value === '--failed') options.failed = true
    else if (value === '--dry-run') options.dryRun = true
    else if (value.startsWith('--'))
      throw new Error(`Option inconnue : ${value}`)
    else options.positional.push(value)
  }
  return options
}

function declaredVisualChanges(baseSha) {
  const messages = git(root, 'log', '--format=%B', `${baseSha}..HEAD`)
  const declared = messages
    .split('\n')
    .map(
      (line) =>
        line.match(
          /^visual-change:\s*([a-z0-9-]+(?:\s*,\s*[a-z0-9-]+)*)\s*$/i,
        )?.[1] ?? '',
    )
    .flatMap((line) => line.split(/[\s,]+/))
  const extra = (process.env.GOONK_VISUAL_CHANGES ?? '').split(/[\s,]+/)
  return [...new Set([...declared, ...extra].filter(Boolean))]
}

function latestRun() {
  if (!existsSync(runsDir)) throw new Error('Aucune exécution enregistrée.')
  const runs = readdirSync(runsDir)
    .filter((name) => existsSync(join(runsDir, name, 'queue.json')))
    .sort()
  if (!runs.length) throw new Error('Aucune exécution enregistrée.')
  return join(runsDir, runs.at(-1))
}

function runDirFor(options) {
  if (!options.run) return latestRun()
  return existsSync(options.run) ? options.run : join(runsDir, options.run)
}

function printPlan(plan) {
  const { impact, jobs } = plan
  const references = jobs.filter((job) => job.source === 'reference').length
  const candidates = jobs.length - references
  const images = jobs
    .filter((job) => job.source === 'candidate')
    .reduce((total, job) => total + job.images.length, 0)
  console.log(
    `Référence : ${plan.context.base.sha.slice(0, 12)} (${plan.context.base.source})`,
  )
  if (impact.full)
    console.log(`Version complète : ${impact.fullReasons.join(' ; ')}`)
  console.log(
    `Écrans à capturer : ${Object.keys(impact.screens).length} · écrans prouvés inchangés : ${impact.skipped.length}`,
  )
  console.log(
    `Jobs : ${candidates} captures courantes (${images} images), ${references} captures de référence manquantes en cache`,
  )
  if (impact.neutral.length)
    console.log(
      `Fichiers sans effet sur les captures : ${impact.neutral.length}`,
    )
}

async function finish(runDir) {
  const queue = readQueue(runDir)
  if (
    queue.jobs.some(
      (job) => job.source === 'reference' && job.status === 'passed',
    )
  ) {
    const map = rebuildMap(queue.context.baselineDir, {
      sha: queue.context.base.sha,
      fingerprint: queue.context.fingerprint,
      createdAt: new Date().toISOString(),
    })
    console.log(
      `Carte de dépendances mise à jour : ${Object.keys(map.screens).length} écrans.`,
    )
  }
  const { summary, markdown } = writeReport(queue, runDir)
  console.log('\n' + markdown)
  console.log(`Rapport : ${join(runDir, 'summary.md')}`)
  process.exitCode = summary.verdict === 'réussi' ? 0 : 1
}

async function execute(runDir, options) {
  const queue = readQueue(runDir)
  if (
    queue.jobs.some(
      (job) => job.source === 'reference' && job.status !== 'passed',
    )
  ) {
    queue.context.referenceDir = prepareReference(root, queue.context.base.sha)
    writeQueue(runDir, queue)
  }
  await runQueue(runDir, { maxAttempts: options.attempts ?? 3 })
  await finish(runDir)
}

async function startRun(mode, options) {
  const plan = await planRun(root, {
    mode,
    base: options.base,
    filters: options.filters,
  })
  printPlan(plan)
  if (options.dryRun) return
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const runDir = join(runsDir, `${stamp}-${mode}`)
  mkdirSync(runDir, { recursive: true })
  plan.context.declared = declaredVisualChanges(plan.context.base.sha)
  writeQueue(runDir, {
    version: 1,
    createdAt: new Date().toISOString(),
    ...plan,
  })
  console.log(`File d’attente : ${join(runDir, 'queue.json')}`)
  if (!plan.jobs.length) {
    await finish(runDir)
    return
  }
  await execute(runDir, options)
}

function matches(job, filters) {
  const keep = (value, list) => !list?.length || list.includes(value)
  return (
    keep(job.suite, filters.suites) &&
    keep(job.engine, filters.engines) &&
    keep(job.language, filters.languages) &&
    keep(job.width, filters.widths) &&
    (!filters.screens?.length ||
      job.screens.some((screen) => filters.screens.includes(screen)))
  )
}

const help = `Usage : node tests/quality/visual-queue.mjs <commande> [options]

  short       Capture seulement les écrans que les changements peuvent toucher
  full        Capture toute la matrice (et construit la carte de dépendances)
  plan        Affiche ce que ferait « short » sans rien lancer
  resume      Reprend la dernière exécution là où elle s’est arrêtée
  retry       Relance les jobs en échec de la dernière exécution
  diagnose    Lance une mini-exécution filtrée (un écran, un moteur, …)
  report      Réaffiche le rapport de la dernière exécution
  show [id]   Détaille un job (historique, journal, chemins des diffs)
  explain <é> Explique pourquoi un écran est capturé ou sauté
  duplicates  Détecte les doublons de tests visuels

Options : --base <réf> --suite a,b --screen a,b --engine chromium|webkit
          --lang fr|en --width 360,820 --attempts 3 --run <dossier> --dry-run`

async function main() {
  const options = parseArguments(process.argv.slice(2))
  switch (options.command) {
    case 'short':
    case 'full':
      return startRun(options.command, options)
    case 'plan':
      return startRun('short', { ...options, dryRun: true })
    case 'diagnose':
      return startRun('full', options)
    case 'resume':
      return execute(runDirFor(options), options)
    case 'retry': {
      const runDir = runDirFor(options)
      const queue = readQueue(runDir)
      const filtered = Object.keys(options.filters).length > 0
      const count = requeue(queue, (job) =>
        filtered ? matches(job, options.filters) : job.status === 'failed',
      )
      writeQueue(runDir, queue)
      console.log(`${count} job(s) remis dans la file.`)
      return execute(runDir, options)
    }
    case 'report': {
      const runDir = runDirFor(options)
      return finish(runDir)
    }
    case 'show':
      return show(options, runDirFor(options))
    case 'explain':
      return explain(options, runDirFor(options))
    case 'duplicates':
      return duplicates(options, root)
    default:
      console.log(help)
  }
}

await main()
