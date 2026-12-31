import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'

const { connectMobileSheet } = await vi.importActual<
  typeof import('../../src/browser/mobile-sheet.mjs')
>('../../web/mobile-sheet.mjs')
const { mountMobileShell: mountShell } = await vi.importActual<
  typeof import('../../src/browser/mobile-shell-mount.mjs')
>('../../web/mobile-shell-mount.mjs')

let shownShell: ReturnType<typeof mountShell> | undefined

function mountMobileShell(): ReturnType<typeof mountShell> {
  shownShell = mountShell()

  return shownShell
}

afterEach(() => {
  shownShell?.viewportAnchor.dispose()
  shownShell = undefined
  vi.useRealTimers()
  document.body.replaceChildren()
})

it('restores a fort creature after the touch ends and leaves a reopened sheet focused', () => {
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
  })

  const { root, sheet, body, sheetMount } = mountMobileShell()
  const creatureId = 12
  const getMode = vi.fn(() => 'fort')
  const focusHallUnit = vi.fn()
  const closeWeeklyRecruits = vi.fn()
  const panel = connectMobileSheet({
    root,
    sheet,
    body,
    mount: sheetMount,
    getMode,
    cancelConstruction: vi.fn().mockReturnValue({ id: 8, unitId: creatureId }),
    forgetArmy: vi.fn(),
    resetGestures: vi.fn(),
    closeWeeklyRecruits,
    focusHallUnit,
  })

  panel.open('build', 'Fort dwelling')
  panel.close()

  expect(focusHallUnit).not.toHaveBeenCalled()

  vi.advanceTimersToNextFrame()

  expect(focusHallUnit).toHaveBeenCalledExactlyOnceWith(creatureId)

  panel.open('weekly-recruits', 'Weekly recruits')
  panel.close()
  panel.open('army', 'Army')
  vi.advanceTimersToNextFrame()

  expect(closeWeeklyRecruits).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: /fermer|close/iu }),
  )
})

it('returns focus to an SVG control that opened a sheet', async () => {
  const { root, sheet, body, sheetMount } = mountMobileShell()
  const shortcut = document.createElementNS('http://www.w3.org/2000/svg', 'svg')

  shortcut.setAttribute('tabindex', '0')
  shortcut.setAttribute('role', 'button')
  shortcut.setAttribute('aria-label', 'Open army')
  document.body.prepend(shortcut)

  const user = userEvent.setup()
  const panel = connectMobileSheet({
    root,
    sheet,
    body,
    mount: sheetMount,
    getMode: vi.fn(() => 'map'),
    cancelConstruction: vi.fn(),
    forgetArmy: vi.fn(),
    resetGestures: vi.fn(),
    closeWeeklyRecruits: vi.fn(),
    focusHallUnit: vi.fn(),
  })

  await user.tab()
  panel.open('army', 'Army')
  panel.close()

  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Open army' }),
  )
})
