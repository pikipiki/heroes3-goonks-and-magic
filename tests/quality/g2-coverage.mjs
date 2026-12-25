import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadRuns, readVisualRecord, sourceChecks } from './g2-evidence.mjs'

const registryPath = 'docs/typescript-migration/g2-proofs.json'
const cataloguePath = 'docs/ui-audit/component-needs.json'
const revisionPattern = /^[a-f0-9]{40}$/u
const conclusive = new Set(['success', 'failure', 'timed_out'])

const label = ({ entry, variant }) => `${entry} / ${variant}`

const toolingPattern =
  /^(?:(?:tests|work\/browser-tests)\/|scripts\/browser-module-resolution\.mts$)/u

function withContent(control) {
  return {
    ...control,
    content: control.sources.filter((path) => !toolingPattern.test(path)),
  }
}

export function resolveControl(registry, proof) {
  if (proof.pages) {
    const control = registry.pages[proof.pages]
    if (!control) throw new Error(`Unknown Pages control: ${proof.pages}`)
    const { job, step, suite, comparator } = control
    const tools = comparator ? registry.comparators[comparator] : []
    return withContent({
      ...control,
      name: `${job} / ${step}${suite ? ` [${suite}]` : ''}`,
      sources: [...(control.sources ?? []), ...tools],
    })
  }
  const witness = registry.witnesses.find(({ name }) => name === proof.replay)
  if (!witness) throw new Error(`Unknown witness: ${proof.replay}`)
  return withContent({
    replayed: true,
    name: `Replay ${witness.name}`,
    job: `Replay ${witness.name}`,
    sources: [
      `work/browser-tests/${witness.script}.mjs`,
      ...(witness.sources ?? []),
    ],
  })
}

function conclusionIn(run, { job, step }) {
  const match = run.jobs.find(({ name }) => name.split(' / ').at(-1) === job)
  if (!step) return match?.conclusion
  return match?.steps.find(({ name }) => name === step)?.conclusion
}

export function replayRefusal({ sha, evidence }, revision) {
  const { mode, reference, candidate } = evidence ?? {}
  if (!mode || !revisionPattern.test(reference) || !candidate)
    return 'refused, no recorded reference'
  if (mode !== 'published') return `refused, ${mode} mode`
  if (candidate !== sha) return 'refused, recorded for another revision'
  if (reference === candidate || reference === revision)
    return 'refused, compared with itself'
  return undefined
}

function findReview(reviews, suite, revision) {
  return reviews.find(
    (review) =>
      review.suite === suite &&
      review.revision === revision &&
      review.images?.length > 0 &&
      ['accepted', 'rejected'].includes(review.decision),
  )
}

function judgeDeclaredChange(control, run, runs, { reviews, readRecord }) {
  const review = findReview(reviews, control.suite, run.sha)
  const declares = (other) =>
    readRecord(other, control.job)?.declared.includes(control.suite)
  const declared = declares(run)
  if (declared && !review)
    return { status: 'review', conclusion: 'declared visual change' }
  if (declared && review.decision === 'rejected')
    return { status: 'missing', conclusion: 'rejected by review' }
  const unread = runs.find(
    (other) =>
      other.id < run.id &&
      other.conclusion === 'success' &&
      conclusionIn(other, control) === 'success' &&
      declares(other) &&
      !findReview(reviews, control.suite, other.sha),
  )
  return unread
    ? {
        status: 'review',
        run: unread.id,
        sha: unread.sha,
        conclusion: 'earlier declared visual change',
      }
    : { status: 'proven', reviewed: declared }
}

function pagesRefusal(record, run) {
  if (!record) return 'refused, no recorded reference'
  if (record.reference === run.sha) return 'refused, compared with itself'
  return undefined
}

function judgeSuccess(control, run, runs, context) {
  if (!control.replayed && !control.suite) return { status: 'proven' }
  const record = control.replayed
    ? run.evidence
    : context.readRecord(run, control.job)
  const refusal = control.replayed
    ? replayRefusal(run, context.revision)
    : pagesRefusal(record, run)
  if (refusal) return { refused: refusal }
  return {
    ...(control.replayed
      ? { status: 'proven' }
      : judgeDeclaredChange(control, run, runs, context)),
    reference: record.reference,
    content: context.compareContent(record.reference, run.sha, control.content),
  }
}

export function observeControl(control, runs, context) {
  let stale
  let refused
  for (const run of runs) {
    const conclusion = conclusionIn(run, control)
    if (!conclusive.has(conclusion)) continue
    const position = { run: run.id, sha: run.sha, conclusion }
    if (!context.isFresh(run.sha, control.sources)) {
      if (conclusion === 'success') stale ??= position
      continue
    }
    if (conclusion !== 'success') return { status: 'missing', ...position }
    const verdict = judgeSuccess(control, run, runs, context)
    if (!verdict.refused) return { ...position, ...verdict }
    refused ??= { ...position, conclusion: verdict.refused }
  }
  return stale
    ? { status: 'stale', run: stale.run, sha: stale.sha }
    : { status: 'missing', ...refused }
}

function combineStatuses(statuses) {
  if (!statuses.length) return 'missing'
  return ['missing', 'stale', 'review', 'proven'].find((status) =>
    statuses.includes(status),
  )
}

export function coverVariants({ catalogue, registry, runs, ...checks }) {
  const context = { ...checks, reviews: registry.reviews }
  const declared = new Map(
    registry.variants.map((variant) => [label(variant), variant.proofs]),
  )
  const observed = new Map()
  const observe = (proof) => {
    const control = resolveControl(registry, proof)
    if (!observed.has(control.name))
      observed.set(control.name, observeControl(control, runs, context))
    return { control: control.name, ...observed.get(control.name) }
  }
  const variants = catalogue.map((entry) => {
    const proofs = (declared.get(label(entry)) ?? []).map(observe)
    const status = combineStatuses(proofs.map((proof) => proof.status))
    return { ...entry, status, proofs }
  })
  const known = new Set(catalogue.map(label))
  const unknown = [...declared.keys()].filter((name) => !known.has(name))
  const count = (status) =>
    variants.filter((variant) => variant.status === status).length
  const counts = {
    proven: count('proven'),
    review: count('review'),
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

function describeProof({ control, run, sha, conclusion }) {
  return run
    ? `${control} (${conclusion ?? 'older sources'}, run ${run}, ${sha.slice(0, 8)})`
    : `${control} (no run)`
}

function describeUnchanged({ status, proofs }, name) {
  if (status !== 'proven') return []
  return proofs
    .filter(({ content }) => content && content !== 'different')
    .map(
      ({ control, content, reference, sha }) =>
        `proven on ${content} content: ${name}: ${control} (${reference.slice(0, 8)} and ${sha.slice(0, 8)})`,
    )
}

function describe(result, revision) {
  const { proven, review, stale, missing } = result.counts
  const unchanged = result.variants.map((variant) =>
    describeUnchanged(variant, label(variant)),
  )
  const lines = [
    `G2 at ${revision}: ${proven} proven, ${review} to review, ${stale} stale, ${missing} without proof`,
    `${unchanged.filter(({ length }) => length).length} proven variants compare identical or unknown game content: they show a stable capture, not an unchanged screen after a change`,
  ]
  for (const variant of result.variants) {
    if (variant.status === 'proven') continue
    const reasons = variant.proofs
      .filter(({ status }) => status !== 'proven')
      .map(describeProof)
    lines.push(
      `${variant.status}: ${label(variant)}: ${reasons.join('; ') || 'no declared control'}`,
    )
  }
  lines.push(...unchanged.flat())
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
    ...sourceChecks(execute, revision, registry.sources),
    readRecord: readVisualRecord(execute),
    revision,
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
