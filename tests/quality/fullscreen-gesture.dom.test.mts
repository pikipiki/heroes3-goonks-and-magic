import { expect, it, vi } from 'vitest'
import { enableFullscreenOnPlay } from '../../web/mobile-viewport.mjs'

import type { FullscreenFixture } from './fullscreen-gesture.types.mts'

const other = { closest: () => null }
const playButton = { disabled: false }
const play = { closest: () => playButton }

function openPage(): FullscreenFixture {
  const handlers: FullscreenFixture['handlers'] = {}
  const requestFullscreen = vi.fn<() => Promise<void>>().mockResolvedValue()

  enableFullscreenOnPlay({
    navigator: {},
    matchMedia: () => ({ matches: false }),
    document: {
      fullscreenEnabled: true,
      documentElement: { requestFullscreen },
      addEventListener: (event, handler) => {
        handlers[event] = handler
      },
    },
  })

  const press: FullscreenFixture['press'] = (target) => {
    if (handlers.pointerdown === undefined) {
      throw new Error('Missing fullscreen pointer handler')
    }

    return handlers.pointerdown({ target })
  }

  const click: FullscreenFixture['click'] = (target) => {
    if (handlers.click === undefined) {
      throw new Error('Missing fullscreen click handler')
    }

    return handlers.click({ isTrusted: true, target })
  }

  return { click, handlers, press, requestFullscreen }
}

it('ignores a click that falls through from another control', () => {
  const { click, press, requestFullscreen } = openPage()

  press(other)
  click(play)

  expect(requestFullscreen).not.toHaveBeenCalled()

  press(play)
  click(play)

  expect(requestFullscreen).toHaveBeenCalledTimes(1)
})

it('lets the keyboard start in fullscreen after a tap elsewhere', () => {
  const { click, handlers, press, requestFullscreen } = openPage()

  press(other)

  if (handlers.keydown === undefined) {
    throw new Error('Missing fullscreen keyboard handler')
  }

  handlers.keydown({ key: 'Enter' })
  click(play)

  expect(requestFullscreen).toHaveBeenCalledTimes(1)
})

it('ignores trusted clicks without a usable play button', () => {
  const { click, requestFullscreen } = openPage()
  const missingButton = { closest: () => undefined }
  const invalidButton = { closest: () => ({}) }
  const invalidDisabled = { closest: () => ({ disabled: 'invalid' }) }
  const nonFunction = { closest: 'invalid' }

  click(null)
  click({})
  click(nonFunction)
  click(missingButton)
  click(invalidButton)
  click(invalidDisabled)
  click(play)

  expect(requestFullscreen).toHaveBeenCalledTimes(1)
})
