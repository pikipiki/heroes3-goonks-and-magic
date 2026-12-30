import { describe, expect, it } from 'vitest'
import {
  observeControl,
  replayRefusal,
  resolveControl,
  runCoverage,
} from './g2-coverage.mjs'
import {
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

describe('G2 replay reference', () => {
  it.each([
    ['no recorded reference', undefined],
    ['no recorded reference', { mode: 'published', candidate: published }],
    ['no recorded reference', { reference: online, candidate: published }],
    ['no recorded reference', { mode: 'published', reference: online }],
    [
      'candidate mode',
      { mode: 'candidate', reference: online, candidate: published },
    ],
    [
      'recorded for another revision',
      { mode: 'published', reference: online, candidate: older },
    ],
    [
      'compared with itself',
      { mode: 'published', reference: published, candidate: published },
    ],
  ])('refuses a green replay with %s', (reason, evidence) => {
    const control: unknown = resolveControl(registry, { replay: 'alerts' })
    const run = { ...replayRun(3, published, 'success'), evidence }

    expect(observeControl(control, [run], context)).toEqual({
      status: 'missing',
      run: 3,
      sha: published,
      conclusion: `refused, ${reason}`,
    })

    const valid = replayRun(2, published, 'success')

    expect(observeControl(control, [run, valid], context)).toMatchObject({
      status: 'proven',
      run: 2,
    })
  })
  it('refuses a reference equal to the revision under test', () => {
    const run = replayRun(3, older, 'success')

    expect(replayRefusal(run, published)).toBeUndefined()
    expect(replayRefusal(run, online)).toBe('refused, compared with itself')
  })
  it('keeps the failure of a replay whatever its reference', () => {
    const control: unknown = resolveControl(registry, { replay: 'alerts' })
    const failed = {
      ...replayRun(3, published, 'failure'),
      evidence: undefined,
    }

    expect(
      observeControl(
        control,
        [failed, replayRun(2, published, 'success')],
        context,
      ),
    ).toMatchObject({ status: 'missing', run: 3, conclusion: 'failure' })
  })
  it('reads the recorded reference of each replay run', () => {
    const candidate = replayRun(3, published, 'success')

    candidate.evidence.mode = 'candidate'

    const unrecorded = {
      ...replayRun(4, published, 'success'),
      evidence: undefined,
    }
    const runs = [pagesRun(2, published, 'success'), candidate, unrecorded]
    const refused = runCoverage(['--run', '3'], fakeCommands(runs), readJson)

    expect(refused.passed).toBe(false)
    expect(refused.text).toContain('refused, candidate mode, run 3')

    const absentRecord = runCoverage(
      ['--run', '4'],
      fakeCommands(runs),
      readJson,
    )

    expect(absentRecord.passed).toBe(false)
    expect(absentRecord.text).toContain('refused, no recorded reference, run 4')
  })
})
