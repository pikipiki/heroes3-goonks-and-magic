import { screen, waitFor, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createProgressionChoices } from '../../generated/web/progression-choices.mjs'
import {
  chooseOption,
  materialField,
  setupUser,
} from './mobile-user-fixtures.mjs'
import {
  BANNER,
  dialogOf,
  FIGHTER,
  selecting,
  towerOf,
} from './progression-fixtures.mts'
import type { ProgressionChoices } from '../../src/browser/progression-choices.mts'

const SELECT = 98
const CONFIRM = 99
const CANCEL = 100
const ATLAS_WIDTH = 768
const OPEN_ATTRIBUTE = 'data-progression-choice'
const command = vi.fn()

interface OpenedChoices {
  readonly root: HTMLElement
  readonly progression: ProgressionChoices
}

function mountChoices(send = command): OpenedChoices {
  const root = document.createElement('main')

  document.body.replaceChildren(root)

  return {
    root,
    progression: createProgressionChoices({ root, command: send }),
  }
}

async function press(name: RegExp | string): Promise<void> {
  await setupUser().click(await screen.findByRole('button', { name }))
}

function expectNoDialog(): Promise<void> {
  return waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

beforeEach(() => {
  setLanguage('en')
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

it('opens for a progression and closes with it', async () => {
  const { root, progression } = mountChoices()

  expect(progression.update({ mode: 'map' })).toBe(false)
  expect(progression.update({ mode: 'dialog' })).toBe(false)
  expect(progression.paint()).toBe(false)
  expect(progression.update(dialogOf(towerOf()))).toBe(true)
  expect(progression.paint()).toBe(true)
  expect(root.hasAttribute(OPEN_ATTRIBUTE)).toBe(true)

  const dialog = await screen.findByRole('dialog', { name: 'Emerald <Tower>' })

  expect(dialog.dataset['progressionKind']).toBe('tower')
  expect(progression.update({ mode: 'hero' })).toBe(false)

  await expectNoDialog()

  expect(root.hasAttribute(OPEN_ATTRIBUTE)).toBe(false)
  expect(command).not.toHaveBeenCalled()
})

it('sends the family, the improvement, the purchase and the departure', async () => {
  const { progression } = mountChoices()

  progression.update(dialogOf(towerOf()))
  await chooseOption(await materialField('Goonk family'), 'Beta')

  expect(command).toHaveBeenLastCalledWith(SELECT, 1, 9)
  expect(screen.queryByRole('button', { name: /^Vitality/u })).toBeNull()
  expect(await screen.findByRole('button', { name: /^Ward/u })).toHaveProperty(
    'disabled',
    true,
  )
  expect(
    screen.getByRole('button', { name: 'Confirm purchase' }),
  ).toHaveProperty('disabled', true)

  progression.update(dialogOf(selecting(towerOf(), 1)))
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Confirm purchase' }),
    ).toHaveProperty('disabled', false),
  )
  await press('Confirm purchase')

  expect(command).toHaveBeenLastCalledWith(CONFIRM, 1, 9)

  await press('Leave without paying')

  expect(command).toHaveBeenLastCalledWith(CANCEL, 0, 9)

  await press('Close')

  expect(command).toHaveBeenLastCalledWith(CANCEL, 0, 9)
  expect(command).toHaveBeenCalledTimes(4)
})

it('lets the commander choose a career in both languages', async () => {
  const { progression } = mountChoices()

  progression.update(
    dialogOf(towerOf({ progression: 'commander-career', choices: [FIGHTER] })),
  )

  const dialog = await screen.findByRole('dialog', { name: 'Commander career' })

  expect(dialog.getAttribute('translate')).toBe('no')
  expect(
    await screen.findByRole('button', {
      name: /^Fighter.*Defense -30%.*Improves with kills · Damage/u,
    }),
  ).toBeTruthy()

  setLanguage('fr')

  expect(
    await screen.findByRole('button', { name: /^Combattant.*Défense -30 %/u }),
  ).toBeTruthy()

  await press('Valider la spécialisation')

  expect(command).toHaveBeenLastCalledWith(CONFIRM, 0, 9)

  progression.update(dialogOf(towerOf()))

  expect(dialog.hasAttribute('translate')).toBe(false)
})

it('paints each artifact once its picture is ready', async () => {
  const drawImage = vi.fn()
  const { progression } = mountChoices()

  function createContext(): { drawImage: typeof drawImage } {
    return { drawImage }
  }

  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: createContext,
  })
  progression.update(
    dialogOf(towerOf({ choices: [BANNER, { ...BANNER, icon: 6 }] })),
  )
  await screen.findAllByRole('button', { name: /^Assault & <Banner>/u })
  progression.paint()

  expect(drawImage).not.toHaveBeenCalled()

  const atlas = document.createElement('canvas')

  atlas.width = ATLAS_WIDTH
  vi.stubGlobal('goonkArtifactAtlas', atlas)
  vi.stubGlobal('goonkArtifactIds', new Map([[4, 10]]))
  progression.paint()
  progression.paint()

  expect(drawImage).toHaveBeenCalledExactlyOnceWith(
    atlas,
    192,
    96,
    96,
    96,
    0,
    0,
    64,
    64,
  )
})

it('keeps the last question when the engine sends something else', async () => {
  const report = vi.fn()
  const { progression } = mountChoices()

  vi.stubGlobal('reportError', report)

  expect(
    progression.update({
      mode: 'dialog',
      dialogPresentation: { progression: 'tower' },
    }),
  ).toBe(false)
  expect(report).toHaveBeenCalled()

  progression.update(dialogOf(towerOf()))

  const dialog = await screen.findByRole('dialog')

  expect(
    progression.update({
      mode: 'dialog',
      dialogPresentation: { progression: 'tower' },
    }),
  ).toBe(true)
  expect(
    within(dialog).getByRole('heading', { name: 'Emerald <Tower>' }),
  ).toBeTruthy()
})

it('closes when the engine answers a choice at once', async () => {
  const { progression } = mountChoices(
    vi.fn(() => {
      progression.update({ mode: 'map' })
    }),
  )

  progression.update(dialogOf(towerOf()))
  await press(/^Vitality/u)
  await expectNoDialog()
})

it('loads without a page', async () => {
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', () => ({
    useScreenComponents: vi.fn(),
  }))
  vi.doMock('../../generated/web/ui/modal-boundary.mjs', () => ({
    useModalBoundary: vi.fn(),
  }))
  vi.doMock('../../web/ui/mui-runtime.mjs', () => ({
    disposeMaterialRoot: vi.fn(),
    showProgression: vi.fn(),
  }))
  vi.stubGlobal('document', undefined)

  const loaded = await import('../../generated/web/progression-choices.mjs')

  expect(loaded.createProgressionChoices).toBeTypeOf('function')

  vi.doUnmock('../../web/ui/material-components.mjs')
  vi.doUnmock('../../generated/web/ui/modal-boundary.mjs')
  vi.doUnmock('../../web/ui/mui-runtime.mjs')
})
