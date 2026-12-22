import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { screen } from 'storybook/test'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { setLanguage } from '../../web/i18n.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  messageState,
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mjs'

const mocks = vi.hoisted(() => ({
  progressionUpdate: vi.fn(() => false),
  progressionPaint: vi.fn(() => false),
  closeMedia: vi.fn(),
  highScore: vi.fn((score) => ({
    title: 'Records',
    lines: [`Score ${score.points}`],
    cancel: true,
  })),
}))
vi.mock('../../web/progression-choices.mjs', () => ({
  createProgressionChoices: () => ({
    update: mocks.progressionUpdate,
    paint: mocks.progressionPaint,
  }),
}))
vi.mock('../../web/campaign-media.mjs', () => ({
  closeCampaignMediaViewer: mocks.closeMedia,
}))
vi.mock('../../web/high-score-presentation.mjs', () => ({
  highScorePresentation: mocks.highScore,
}))

const { createDialogPresentation } =
  await import('../../web/dialog-presentation.mjs')
const mount = (options) => mountDialog(createDialogPresentation, options)

beforeEach(() => {
  stubCanvasContext()
  mocks.progressionUpdate.mockReturnValue(false)
})

afterEach(() => {
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('renders a native message with unique lines, heading and default actions', () => {
  const view = mount()
  view.dialog.update({ mode: 'map' })
  expect(view.panel.isConnected).toBe(false)
  expect(view.root.hasAttribute('data-dialog-presentation')).toBe(false)
  view.dialog.update(
    messageState({
      title: 'Game message',
      lines: ['{Treasure}\nYou found gold', 'You found gold', 'or'],
      cancel: true,
      visitedObject: 'Chest',
    }),
  )
  expect(view.root.hasAttribute('data-dialog-presentation')).toBe(true)
  expect(view.panel.dataset.kind).toBe('message')
  expect(view.panel.querySelector('h2').textContent).toBe('Treasure')
  expect(
    [...view.panel.querySelectorAll('.dialog-copy p')].map(
      (line) => line.textContent,
    ),
  ).toEqual(['You found gold'])
  expect(
    view.panel.querySelector('.visited-object-art').getAttribute('aria-label'),
  ).toBe('Chest')
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Confirm',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    '← Back',
  )
  view.click('[data-dialog-confirm]')
  expect(view.command).toHaveBeenLastCalledWith(1)
  view.click('[data-dialog-cancel]')
  expect(view.command).toHaveBeenLastCalledWith(0)
  view.panel.querySelector('h2').click()
  expect(view.command).toHaveBeenCalledTimes(2)
  const closes = mocks.closeMedia.mock.calls.length
  view.dialog.update(
    messageState({
      title: 'Game message',
      lines: ['{Treasure}\nYou found gold', 'You found gold', 'or'],
      cancel: true,
      visitedObject: 'Chest',
    }),
  )
  expect(mocks.closeMedia.mock.calls.length).toBe(closes)
  view.dialog.update(
    messageState({ title: 'Game message', lines: ['Plain line'] }),
  )
  expect(view.panel.querySelector('h2').textContent).toBe('Game message')
  view.dialog.update(messageState({ lines: undefined }))
  expect(view.panel.querySelectorAll('.dialog-copy p')).toHaveLength(0)
  view.dialog.update({ mode: 'map' })
  expect(view.panel.isConnected).toBe(false)
})

it('labels shipyard, high score and source campaign actions in both languages', () => {
  const view = mount()
  view.dialog.update(
    messageState({ confirmDisabled: true }, { dialogKind: 'shipyard' }),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Build boat',
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').disabled).toBe(true)
  expect(view.panel.textContent).toMatch(/Not enough resources\./)
  view.dialog.update(
    messageState({}, { dialogKind: 'shipyard', windowToken: 2 }),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').disabled).toBe(false)
  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: true, points: 5 },
  })
  expect(mocks.highScore).toHaveBeenCalledWith({ won: true, points: 5 }, 'en')
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Save score',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Continue without saving',
  )
  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: false, points: 6 },
  })
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Continue',
  )
  view.dialog.update(
    messageState({ cancel: true }, { dialogKind: 'source-campaign' }),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Yes',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    '← No',
  )
  view.dialog.update(
    messageState({ title: 'Quest' }, { dialogKind: 'source-campaign' }),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Continue',
  )
})

it('labels campaign, shipyard and high score actions in French', () => {
  const view = mount()
  view.dialog.update(
    messageState({ title: 'Quest' }, { dialogKind: 'source-campaign' }),
  )
  localeSession.language = 'fr'
  window.dispatchEvent(new Event('goonk-language'))
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Continuer',
  )
  view.dialog.update(
    messageState(
      { cancel: true, title: 'Quête' },
      { dialogKind: 'source-campaign' },
    ),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Oui',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    '← Non',
  )
  view.dialog.update(
    messageState({ confirmDisabled: true }, { dialogKind: 'shipyard' }),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Construire le bateau',
  )
  expect(view.panel.textContent).toMatch(/Ressources insuffisantes\./)
  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: true, points: 1 },
  })
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Enregistrer le score',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Continuer sans enregistrer',
  )
  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: false, points: 2 },
  })
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Continuer',
  )
})

it('hands the screen to progression choices and to the classic native view', () => {
  const view = mount()
  mocks.progressionUpdate.mockReturnValueOnce(true)
  view.dialog.update(messageState())
  expect(view.panel.isConnected).toBe(false)
  expect(view.root.hasAttribute('data-dialog-presentation')).toBe(true)
  view.dialog.update(messageState())
  expect(view.panel.isConnected).toBe(true)
  expect(view.dialog.classic).toBe(false)
  view.dialog.show()
  expect(view.refresh).toHaveBeenCalledOnce()
})

it('defaults the dialog kind and ignores unrelated buttons', () => {
  const view = mount()
  view.dialog.update({
    mode: 'dialog',
    dialogPresentation: { title: 'Game message' },
  })
  expect(view.panel.dataset.kind).toBe('message')
  expect(view.panel.querySelector('h2').textContent).toBe('Game message')
  const plain = document.createElement('button')
  view.panel.append(plain)
  plain.click()
  expect(view.command).not.toHaveBeenCalled()
  expect(view.pointer).not.toHaveBeenCalled()
})

it('stays unmounted when the language changes before the first native state', () => {
  const root = document.createElement('div')
  document.body.append(root)
  createDialogPresentation({ root, command: vi.fn(), pointer: vi.fn() })
  setLanguage('fr')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(root.childElementCount).toBe(0)
})
