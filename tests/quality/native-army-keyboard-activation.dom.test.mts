import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { bindPress, protectTouchClicks } from '../../web/mobile-press.mjs'
import { guardOnlineNameKeyboard } from '../../web/online-login.mjs'
import { setupUser } from './mobile-user-fixtures.mts'
import type { Mock } from 'vitest'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

async function pressKey(button: HTMLElement, key: string): Promise<Event[]> {
  const strokes: Event[] = []

  const record: (stroke: Event) => number = (stroke) => strokes.push(stroke)

  for (const type of ['keydown', 'keyup'])
    window.addEventListener(type, record, true)

  button.focus()
  await setupUser().keyboard(key)

  for (const type of ['keydown', 'keyup'])
    window.removeEventListener(type, record, true)

  expect(strokes.map(({ type }) => type)).toEqual(['keydown', 'keyup'])

  return strokes
}

const reachButton: (strokes: Event[]) => boolean = (strokes) =>
  strokes.every(({ defaultPrevented }) => !defaultPrevented)

function mountKeyboardBoundary(markup: string): {
  root: HTMLElement
  engineKeys: Mock<(event: Event) => void>
} {
  const root = document.createElement('main')

  root.id = 'mobile-app'
  root.innerHTML = markup
  document.body.append(root)
  guardOnlineNameKeyboard({
    document,
    addEventListener: (
      type: string,
      handler: EventListenerOrEventListenerObject,
    ): void => root.addEventListener(type, handler, true),
  })

  const engineKeys = vi.fn((event: Event): void => event.preventDefault())

  root.addEventListener('keydown', engineKeys, true)
  root.addEventListener('keyup', engineKeys, true)

  return { root, engineKeys }
}

it('preserves native button activation while keeping deployment keys from the engine', async () => {
  const { root, engineKeys } = mountKeyboardBoundary(
    '<section class="troop-deployment-page"><button>Return</button></section>',
  )
  const button = screen.getByRole('button', { name: 'Return' })

  expect(reachButton(await pressKey(button, '{Enter}'))).toBe(true)

  protectTouchClicks(root)

  for (const key of ['{Enter}', ' ']) {
    expect(reachButton(await pressKey(button, key))).toBe(true)
  }

  expect(engineKeys).not.toHaveBeenCalled()
})

it('keeps focused army actions independent of the engine key handler', async () => {
  const { root, engineKeys } = mountKeyboardBoundary(
    '<div class="hero-army-dock-tools"><button>More</button></div><button>Other</button>',
  )
  const more = screen.getByRole<HTMLButtonElement>('button', { name: 'More' })
  const outside = screen.getByRole('button', { name: 'Other' })

  protectTouchClicks(root)

  const opened = vi.fn<() => void>()

  bindPress(more, opened)

  expect(reachButton(await pressKey(more, '{Enter}'))).toBe(true)
  expect(reachButton(await pressKey(more, ' '))).toBe(true)
  expect(engineKeys).not.toHaveBeenCalled()

  more.click()

  expect(opened).toHaveBeenCalledOnce()

  const engineStrokes = await pressKey(outside, '{Enter}')

  expect(engineKeys.mock.calls).toEqual(engineStrokes.map((stroke) => [stroke]))
  expect(engineStrokes.every(({ defaultPrevented }) => defaultPrevented)).toBe(
    true,
  )
  expect(opened).toHaveBeenCalledOnce()
})
