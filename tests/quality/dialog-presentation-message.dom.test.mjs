import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { screen, userEvent, within } from 'storybook/test'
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

const button = (view, name) =>
  within(view.panel).queryByRole('button', { name })

const press = (view, name) =>
  userEvent.click(within(view.panel).getByRole('button', { name }))

const title = (view) =>
  within(view.panel).getByRole('heading', { level: 2 }).textContent

const paragraphs = (view) =>
  within(view.panel)
    .queryAllByRole('paragraph')
    .map((line) => line.textContent)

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

it('leaves the title empty when the engine sends none', () => {
  const view = mount()

  view.dialog.update(messageState({ title: undefined }))

  expect(title(view)).toBe('')
  expect(paragraphs(view)).toEqual(['Hello'])
})

it('renders a native message with unique lines, heading and default actions', async () => {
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
  expect(title(view)).toBe('Treasure')
  expect(paragraphs(view)).toEqual(['You found gold'])
  expect(within(view.panel).getByLabelText('Chest')).toBeTruthy()
  expect(button(view, '✓ Confirm')).toBeTruthy()
  expect(button(view, '← Back')).toBeTruthy()

  await press(view, '✓ Confirm')

  expect(view.command).toHaveBeenLastCalledWith(1)

  await press(view, 'Close')

  expect(view.command).toHaveBeenLastCalledWith(0)

  await userEvent.click(within(view.panel).getByRole('heading', { level: 2 }))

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

  expect(title(view)).toBe('Game message')

  view.dialog.update(messageState({ lines: undefined }))

  expect(paragraphs(view)).toEqual([])

  view.dialog.update({ mode: 'map' })

  expect(view.panel.isConnected).toBe(false)
})

it('labels shipyard, high score and source campaign actions in both languages', () => {
  const view = mount()

  view.dialog.update(
    messageState({ confirmDisabled: true }, { dialogKind: 'shipyard' }),
  )

  expect(button(view, 'Build boat')).toBeTruthy()
  expect(button(view, 'Build boat').disabled).toBe(true)
  expect(view.panel.textContent).toMatch(/Not enough resources\./)

  view.dialog.update(
    messageState({}, { dialogKind: 'shipyard', windowToken: 2 }),
  )

  expect(button(view, 'Build boat').disabled).toBe(false)

  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: true, points: 5 },
  })

  expect(mocks.highScore).toHaveBeenCalledWith({ won: true, points: 5 }, 'en')
  expect(button(view, '✓ Save score')).toBeTruthy()
  expect(button(view, 'Continue without saving')).toBeTruthy()

  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: false, points: 6 },
  })

  expect(button(view, '✓ Continue')).toBeTruthy()

  view.dialog.update(
    messageState({ cancel: true }, { dialogKind: 'source-campaign' }),
  )

  expect(button(view, '✓ Yes')).toBeTruthy()
  expect(button(view, '← No')).toBeTruthy()

  view.dialog.update(
    messageState({ title: 'Quest' }, { dialogKind: 'source-campaign' }),
  )

  expect(button(view, '✓ Continue')).toBeTruthy()
})

it('labels campaign, shipyard and high score actions in French', () => {
  const view = mount()

  view.dialog.update(
    messageState({ title: 'Quest' }, { dialogKind: 'source-campaign' }),
  )
  setLanguage('fr')

  expect(button(view, '✓ Continuer')).toBeTruthy()

  view.dialog.update(
    messageState(
      { cancel: true, title: 'Quête' },
      { dialogKind: 'source-campaign' },
    ),
  )

  expect(button(view, '✓ Oui')).toBeTruthy()
  expect(button(view, '← Non')).toBeTruthy()

  view.dialog.update(
    messageState({ confirmDisabled: true }, { dialogKind: 'shipyard' }),
  )

  expect(button(view, 'Construire le bateau')).toBeTruthy()
  expect(view.panel.textContent).toMatch(/Ressources insuffisantes\./)

  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: true, points: 1 },
  })

  expect(button(view, '✓ Enregistrer le score')).toBeTruthy()
  expect(button(view, 'Continuer sans enregistrer')).toBeTruthy()

  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: false, points: 2 },
  })

  expect(button(view, '✓ Continuer')).toBeTruthy()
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

it('defaults the dialog kind and ignores unrelated buttons', async () => {
  const view = mount()

  view.dialog.update({
    mode: 'dialog',
    dialogPresentation: { title: 'Game message' },
  })

  expect(view.panel.dataset.kind).toBe('message')
  expect(title(view)).toBe('Game message')

  const plain = document.createElement('button')

  view.panel.append(plain)
  await userEvent.click(plain)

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
