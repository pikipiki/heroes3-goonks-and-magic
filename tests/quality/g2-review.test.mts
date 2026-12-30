import { describe, expect, it } from 'vitest'
import {
  coverVariants,
  observeControl,
  resolveControl,
  runCoverage,
} from './g2-coverage.mjs'
import {
  catalogue,
  context,
  fakeCommands,
  older,
  online,
  pagesRun,
  published,
  readJson,
  registry,
  replayRun,
} from './g2-coverage-fixture.mjs'

import type { ProofReview } from './g2-coverage.mjs'

const control = resolveControl(registry, { pages: 'menus' })
const declaredRun = pagesRun(2, published, 'success', 'other menus')
const accepted = {
  suite: 'menus',
  revision: published,
  images: ['menu-390.png'],
  decision: 'accepted',
}

describe('G2 declared visual changes', () => {
  it('keeps a green suite to review when its change was declared', () => {
    expect(observeControl(control, [declaredRun], context)).toMatchObject({
      status: 'review',
      run: 2,
      conclusion: 'declared visual change',
    })

    const result = coverVariants({
      catalogue,
      registry,
      runs: [replayRun(3, published, 'success'), declaredRun],
      ...context,
    })

    expect(result.ok).toBe(false)
    expect(result.counts).toMatchObject({ proven: 0, review: 2 })
  })
  it('accepts the change once its images were read, and only then', () => {
    const observe: (
      review: ProofReview,
    ) => ReturnType<typeof observeControl> = (review) =>
      observeControl(control, [declaredRun], { ...context, reviews: [review] })

    expect(observe(accepted)).toMatchObject({
      status: 'proven',
      reviewed: true,
    })
    expect(observe({ ...accepted, decision: 'rejected' })).toMatchObject({
      status: 'missing',
      conclusion: 'rejected by review',
    })

    for (const incomplete of [
      { images: [] },
      { images: undefined },
      { decision: undefined },
      { revision: older },
      { suite: 'other' },
    ])
      expect(observe({ ...accepted, ...incomplete }).status).toBe('review')
  })
  it('does not let a later run hide a published change that nobody read', () => {
    const runs = [
      pagesRun(5, published, 'success'),
      pagesRun(4, older, 'failure', 'menus'),
      pagesRun(3, older, 'success', 'menus'),
    ]

    expect(observeControl(control, runs, context)).toMatchObject({
      status: 'review',
      run: 3,
      sha: older,
      conclusion: 'earlier declared visual change',
    })

    const latest = [pagesRun(6, published, 'success', 'menus'), ...runs]

    expect(
      observeControl(control, latest, { ...context, reviews: [accepted] }),
    ).toMatchObject({ status: 'review', run: 3 })

    const reviews = [{ ...accepted, revision: older }]

    expect(
      observeControl(control, runs, { ...context, reviews }),
    ).toMatchObject({ status: 'proven', run: 5 })
  })
  it('ignores declarations for a control that compares no screenshot', () => {
    const engine = resolveControl(registry, { pages: 'engine' })

    expect(engine.content).toEqual(['mod'])
    expect(observeControl(engine, [declaredRun], context)).toEqual({
      status: 'proven',
      run: 2,
      sha: published,
      conclusion: 'success',
    })
  })
})

describe('G2 Pages reference', () => {
  it('refuses a green comparison without a readable or distinct reference', () => {
    const unread = { ...declaredRun, log: '' }

    expect(observeControl(control, [unread], context)).toMatchObject({
      status: 'missing',
      conclusion: 'refused, no recorded reference',
    })

    const itself = {
      ...declaredRun,
      log: declaredRun.log.replace(online, published),
    }

    expect(observeControl(control, [itself], context)).toMatchObject({
      status: 'missing',
      conclusion: 'refused, compared with itself',
    })

    const expired: Omit<ReturnType<typeof pagesRun>, 'log'> & {
      log: string | undefined
    } = pagesRun(2, published, 'success')

    expired.log = undefined

    expect(runCoverage([], fakeCommands([expired]), readJson).text).toContain(
      'refused, no recorded reference, run 2',
    )
  })
  it('stales a proof when its comparator changed', () => {
    const isFresh: (sha: string, sources: readonly string[]) => boolean = (
      sha,
      sources,
    ) => !sources.includes('tests/quality/pixels.mjs')

    const runs = [pagesRun(2, published, 'success')]

    expect(observeControl(control, runs, { ...context, isFresh }).status).toBe(
      'stale',
    )
  })
})

describe('G2 compared content', () => {
  const runs = [
    pagesRun(2, published, 'success'),
    replayRun(3, published, 'success'),
  ]

  const report: (
    gitDiff: (args: readonly string[]) => string,
  ) => ReturnType<typeof runCoverage> = (gitDiff) => {
    const fake = fakeCommands(runs)

    const execute: (command: string, args: readonly string[]) => string = (
      command,
      args,
    ) =>
      args.some((value) => value.startsWith(online))
        ? gitDiff(args)
        : fake(command, args)

    return runCoverage(['--run', '3'], execute, readJson)
  }

  it('says when both revisions hold the same game content', () => {
    const { passed, text } = report(() => '')

    expect(passed).toBe(true)
    expect(text).toContain('2 proven variants compare identical or unknown')
    expect(text).toContain(
      'proven on identical content: menu / Open: Verify hosted / Compare menus [menus] (dddddddd and aaaaaaaa)',
    )
  })
  it('stays silent when the content differs and says when it is unknown', () => {
    const different = report((args) => {
      if (args[0] === 'diff') throw new Error('sources differ')

      return ''
    })

    expect(different.text).toContain('0 proven variants compare identical')
    expect(different.text).not.toContain('proven on')

    const unknown = report(() => {
      throw new Error('unknown revision')
    })

    expect(unknown.text).toContain('proven on unknown content: menu / Alerts')
  })
})
