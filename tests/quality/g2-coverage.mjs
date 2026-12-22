import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const registryPath = 'docs/typescript-migration/g2-proofs.json'
const cataloguePath = 'docs/ui-audit/component-needs.json'
const conclusive = new Set(['success', 'failure', 'timed_out'])

const label = ({ entry, variant }) => `${entry} / ${variant}`

export function resolveControl(registry, proof) {
  if (proof.pages) {
    const control = registry.pages[proof.pages]
    if (!control) throw new Error(`Unknown Pages control: ${proof.pages}`)
    return { ...control, name: `${control.job} / ${control.step}` }
  }
  const witness = registry.witnesses.find(({ name }) => name === proof.replay)
  if (!witness) throw new Error(`Unknown witness: ${proof.replay}`)
  return {
    name: `Replay ${witness.name}`,
    job: `Replay ${witness.name}`,
    sources: [
      `work/browser-tests/${witness.script}.mjs`,
      ...(witness.sources ?? []),
    ],
  }
}

function conclusionIn(run, { job, step }) {
  const match = run.jobs.find(({ name }) => name.split(' / ').at(-1) === job)
  if (!step) return match?.conclusion
  return match?.steps.find(({ name }) => name === step)?.conclusion
}

export function observeControl(control, runs, isFresh) {
  let stale
  for (const run of runs) {
    const conclusion = conclusionIn(run, control)
    if (!conclusive.has(conclusion)) continue
    if (isFresh(run.sha, control.sources ?? [])) {
      const status = conclusion === 'success' ? 'proven' : 'missing'
      return { status, run: run.id, sha: run.sha, conclusion }
    }
    if (conclusion === 'success') stale ??= run
  }
  return stale
    ? { status: 'stale', run: stale.id, sha: stale.sha }
    : { status: 'missing' }
}

export function coverVariants({ catalogue, registry, runs, isFresh }) {
  const declared = new Map(
    registry.variants.map((variant) => [label(variant), variant.proofs]),
  )
  const observed = new Map()
  const observe = (proof) => {
    const control = resolveControl(registry, proof)
    if (!observed.has(control.name))
      observed.set(control.name, observeControl(control, runs, isFresh))
    return { control: control.name, ...observed.get(control.name) }
  }
  const variants = catalogue.map((entry) => {
    const proofs = (declared.get(label(entry)) ?? []).map(observe)
    const statuses = proofs.map(({ status }) => status)
    const status =
      !statuses.length || statuses.includes('missing')
        ? 'missing'
        : statuses.includes('stale')
          ? 'stale'
          : 'proven'
    return { ...entry, status, proofs }
  })
  const known = new Set(catalogue.map(label))
  const unknown = [...declared.keys()].filter((name) => !known.has(name))
  const count = (status) =>
    variants.filter((variant) => variant.status === status).length
  const counts = {
    proven: count('proven'),
    stale: count('stale'),
    missing: count('missing'),
  }
  return {
    ok: counts.proven === variants.length && !unknown.length,
    counts,
    unknown,
    variants,
  }
}

function parseOptions(args) {
  const options = { revision: 'HEAD', runs: [], json: false }
  const remaining = [...args]
  while (remaining.length) {
    const flag = remaining.shift()
    if (flag === '--json') options.json = true
    else if (flag === '--revision' && remaining.length)
      options.revision = remaining.shift()
    else if (flag === '--run' && /^\d+$/u.test(remaining[0] ?? ''))
      options.runs.push(Number(remaining.shift()))
    else
      throw new Error(
        'Usage: node tests/quality/g2-coverage.mjs [--revision sha] [--run id]... [--json]',
      )
  }
  return options
}

function loadRuns(execute, explicit) {
  const api = (path) =>
    JSON.parse(
      execute('gh', ['api', `repos/{owner}/{repo}/actions/${path}`]).toString(),
    )
  const recent = ['pages.yml', 'g2-replay.yml'].flatMap(
    (workflow) =>
      api(`workflows/${workflow}/runs?status=completed&per_page=10`)
        .workflow_runs,
  )
  const chosen = explicit.map((number) => api(`runs/${number}`))
  const unique = new Map([...recent, ...chosen].map((run) => [run.id, run]))
  return [...unique.values()]
    .sort((left, right) => right.id - left.id)
    .map(({ id: number, head_sha: sha }) => ({
      id: number,
      sha,
      jobs: api(`runs/${number}/jobs?per_page=100`).jobs,
    }))
}

function freshnessCheck(execute, revision, common) {
  const cache = new Map()
  const succeeds = (args) => {
    try {
      execute('git', args)
      return true
    } catch {
      return false
    }
  }
  return (sha, extra) => {
    const paths = [...common, ...extra]
    const key = [sha, ...paths].join('\0')
    if (!cache.has(key)) {
      const available =
        succeeds(['cat-file', '-e', `${sha}^{commit}`]) ||
        succeeds(['fetch', '--no-tags', '--depth=1', 'origin', sha])
      cache.set(
        key,
        available &&
          succeeds(['diff', '--quiet', sha, revision, '--', ...paths]),
      )
    }
    return cache.get(key)
  }
}

function describe(result, revision) {
  const { proven, stale, missing } = result.counts
  const lines = [
    `G2 at ${revision}: ${proven} proven, ${stale} stale, ${missing} without proof`,
  ]
  for (const variant of result.variants) {
    if (variant.status === 'proven') continue
    const reasons = variant.proofs
      .filter(({ status }) => status !== 'proven')
      .map(({ control, run, sha, conclusion }) =>
        run
          ? `${control} (${conclusion ?? 'older sources'}, run ${run}, ${sha.slice(0, 8)})`
          : `${control} (no run)`,
      )
    lines.push(
      `${variant.status}: ${label(variant)}: ${reasons.join('; ') || 'no declared control'}`,
    )
  }
  for (const name of result.unknown) lines.push(`not in catalogue: ${name}`)
  return lines.join('\n')
}

export function runCoverage(args, execute, readJson) {
  const options = parseOptions(args)
  const revision = execute('git', ['rev-parse', options.revision])
    .toString()
    .trim()
  const registry = readJson(registryPath)
  const catalogue = readJson(cataloguePath).screens.flatMap(
    ({ id: entry, variants }) =>
      variants.map((variant) => ({ entry, variant })),
  )
  const result = coverVariants({
    catalogue,
    registry,
    runs: loadRuns(execute, options.runs),
    isFresh: freshnessCheck(execute, revision, registry.sources),
  })
  return {
    passed: result.ok,
    text: options.json
      ? JSON.stringify({ revision, ...result }, null, 2)
      : describe(result, revision),
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../../', import.meta.url)
  const { passed, text } = runCoverage(
    process.argv.slice(2),
    (command, args) =>
      execFileSync(command, args, {
        cwd: fileURLToPath(root),
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe'],
      }),
    (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8')),
  )
  console.log(text)
  if (!passed) process.exitCode = 1
}
