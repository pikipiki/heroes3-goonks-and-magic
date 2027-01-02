import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openDependencyMap } from './dependency-map.mts'
import {
  definitionDuplicates,
  discardedCaptures,
  pixelDuplicates,
  renderDuplicates,
  repeatedWorkflowSteps,
} from './duplicates.mts'
import { planRun } from './planner.mjs'
import { readImpactReport } from './queue-schema.mts'
import { queuePath, readQueue } from './queue-store.mts'
import { cacheRoot } from './workspace.mts'

export function explain(options, runDir) {
  const target = options.positional[0]
  if (!target) throw new Error('Usage : explain <écran | suite/écran>')
  const queue = readImpactReport(queuePath(runDir))
  const keys = Object.keys(queue.impact.screens).concat(queue.impact.skipped)
  const found = keys.filter(
    (key) => key === target || key.endsWith(`/${target}`),
  )
  for (const key of found) {
    const reasons = queue.impact.screens[key]
    console.log(`${key} : ${reasons ? 'capturé' : 'prouvé inchangé'}`)
    for (const reason of reasons ?? []) console.log(`  - ${reason}`)
  }
  const mapFile = join(queue.context.baselineDir, 'dependency-map.json')
  if (existsSync(mapFile)) {
    const map = openDependencyMap(JSON.parse(readFileSync(mapFile, 'utf8')))
    for (const key of found) {
      const entry = map.screens.get(key)
      if (!entry) continue
      const styles = [...entry.files].filter((file) => file.endsWith('.css'))
      console.log(
        `  carte : ${entry.files.size} fichiers chargés dont ${styles.length} feuilles de style, ${entry.tokens.size} jetons DOM, ${entry.variants} variantes`,
      )
    }
  }
  if (!found.length) console.log(`${target} : écran inconnu dans ${runDir}`)
}

export function show(options, runDir) {
  const queue = readQueue(runDir)
  const needle = options.positional[0] ?? ''
  const jobs = queue.jobs.filter(
    (job) => job.id.includes(needle) && (needle || job.status === 'failed'),
  )
  for (const job of jobs.slice(0, 20)) {
    console.log(`\n${job.id} · ${job.status} · ${job.attempts} tentative(s)`)
    for (const entry of job.history)
      console.log(
        `  - ${entry.status}${entry.classification ? ` (${entry.classification})` : ''} ${entry.seconds ?? ''}s ${entry.reason ?? ''}`,
      )
    for (const result of (job.results ?? []).filter(
      ({ status }) => status !== 'identique',
    ))
      console.log(
        `  - ${result.status} ${result.image} ${result.changedPixels ?? ''} → ${join(runDir, 'differences', job.suite, result.image)}`,
      )
    const log = join(runDir, 'logs', `${job.id}.log`)
    if (existsSync(log) && job.status === 'failed')
      console.log(
        readFileSync(log, 'utf8')
          .split('\n')
          .slice(-25)
          .map((line) => `    ${line}`)
          .join('\n'),
      )
  }
  if (!jobs.length) console.log('Aucun job correspondant.')
}

export async function duplicates(options, root) {
  const plan = await planRun(root, {
    mode: 'full',
    base: options.base,
    filters: { suites: ['__none__'] },
  })
  const report = {
    pixels: existsSync(plan.context.baselineDir)
      ? pixelDuplicates(plan.context.baselineDir)
      : null,
    discarded: discardedCaptures(),
    workflow: repeatedWorkflowSteps(
      readFileSync(join(root, '.github/workflows/pages.yml'), 'utf8'),
    ),
    definitions: definitionDuplicates(),
  }
  const markdown = renderDuplicates(report)
  const output = join(cacheRoot(), 'duplicates.md')
  writeFileSync(output, markdown)
  writeFileSync(
    output.replace(/\.md$/, '.json'),
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log(markdown)
  console.log(`Rapport : ${output}`)
}
