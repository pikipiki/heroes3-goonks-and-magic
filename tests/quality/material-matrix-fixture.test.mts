import { expect, it, vi } from 'vitest'
import {
  finishMatrixTransitions,
  loadMatrixFixture,
} from '../../work/browser-tests/material-audit.mjs'

const fixtureUrl = 'http://fixture.example.test/matrix'
const navigationOptions = { waitUntil: 'domcontentloaded' }

const contextLost: () => Error = () =>
  new Error(
    'page.evaluate: Execution context was destroyed, most likely because of a navigation.',
  )

function fixturePage(): {
  page: {
    goto: import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/index').Mock<
      import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/chunks/config.d.QBNYCgFU').v
    >
    locator: import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/index').Mock<
      import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/chunks/config.d.QBNYCgFU').v
    >
    evaluate: import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/index').Mock<
      import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/chunks/config.d.QBNYCgFU').v
    >
  }
  waitFor: import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/index').Mock<
    import('/private/tmp/goonk-261229-tools-tests/tests/quality/node_modules/vitest/dist/chunks/config.d.QBNYCgFU').v
  >
} {
  const waitFor = vi.fn().mockResolvedValue(undefined)

  return {
    page: {
      goto: vi.fn().mockResolvedValue(undefined),
      locator: vi.fn().mockReturnValue({ waitFor }),
      evaluate: vi.fn().mockResolvedValue(undefined),
    },
    waitFor,
  }
}

it('keeps the normal navigation and explicit locale setup', async () => {
  const { page, waitFor } = fixturePage()

  await loadMatrixFixture(page, fixtureUrl, 'fr', navigationOptions)

  expect(page.goto).toHaveBeenCalledExactlyOnceWith(
    fixtureUrl,
    navigationOptions,
  )
  expect(page.locator).toHaveBeenCalledExactlyOnceWith('#game-menu-toggle')
  expect(waitFor).toHaveBeenCalledExactlyOnceWith({
    state: 'attached',
    timeout: 15_000,
  })
  expect(page.evaluate).toHaveBeenCalledExactlyOnceWith(
    expect.any(Function),
    'fr',
  )
})

it('reloads a fresh fixture once when the locale evaluation loses its browser context', async () => {
  const { page, waitFor } = fixturePage()
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})

  try {
    page.evaluate.mockRejectedValueOnce(contextLost())
    await loadMatrixFixture(page, fixtureUrl, 'en', navigationOptions)

    expect(page.goto.mock.calls).toEqual([
      [fixtureUrl, navigationOptions],
      [fixtureUrl, navigationOptions],
    ])
    expect(waitFor).toHaveBeenCalledTimes(2)
    expect(page.evaluate).toHaveBeenNthCalledWith(2, expect.any(Function), 'en')
    expect(warning).toHaveBeenCalledOnce()
  } finally {
    warning.mockRestore()
  }
})

it('fails the fixture if the second evaluation also loses its context', async () => {
  const { page } = fixturePage()
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})

  try {
    const failure = contextLost()

    page.evaluate.mockRejectedValue(failure)

    await expect(loadMatrixFixture(page, fixtureUrl, 'en')).rejects.toBe(
      failure,
    )
    expect(page.goto).toHaveBeenCalledTimes(2)
    expect(warning).toHaveBeenCalledOnce()
  } finally {
    warning.mockRestore()
  }
})

it.each([
  new Error('page.evaluate: ReferenceError: setLanguage is not defined'),
  'Unexpected thrown value',
])('propagates other evaluation failures without retrying', async (failure) => {
  const { page } = fixturePage()

  page.evaluate.mockRejectedValueOnce(failure)

  await expect(loadMatrixFixture(page, fixtureUrl, 'en')).rejects.toBe(failure)
  expect(page.goto).toHaveBeenCalledOnce()
})

it('waits for the split checkbox ripple to be removed before capturing', async () => {
  const rippleFinished = Promise.withResolvers<void>()
  const waitFor = vi.fn(() => rippleFinished.promise)
  const page = { locator: vi.fn(() => ({ waitFor })) }
  const captured = vi.fn()

  const capture = finishMatrixTransitions(page, 'hero-army-split').then(
    captured,
  )

  await Promise.resolve()

  expect(captured).not.toHaveBeenCalled()
  expect(page.locator).toHaveBeenCalledExactlyOnceWith(
    '.hero-army-split-toggle .MuiTouchRipple-ripple',
  )
  expect(waitFor).toHaveBeenCalledExactlyOnceWith({ state: 'detached' })

  rippleFinished.resolve()
  await capture

  expect(captured).toHaveBeenCalledOnce()
})
