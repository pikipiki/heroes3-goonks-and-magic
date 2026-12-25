import { within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  messageState,
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'
import {
  controlNetworkLimits,
  passLimits,
  reachLimit,
} from './network-limit-fixture.mjs'

const form = vi.hoisted(() => ({
  draft: vi.fn((model) => ({
    queryId: model.queryId,
    selection: 2,
    text: 'hello',
  })),
  render: vi.fn((model, draft, options) => {
    const element = document.createElement('div')

    element.className = 'campaign-form'
    element.options = options

    return element
  }),
}))

vi.mock('../../web/progression-choices.mjs', () => ({
  createProgressionChoices: () => ({ update: () => false, paint: () => false }),
}))
vi.mock('../../web/campaign-media.mjs', () => ({
  closeCampaignMediaViewer: vi.fn(),
}))
vi.mock('../../web/campaign-dialog-form.mjs', () => ({
  campaignDialogDraft: form.draft,
  renderCampaignDialogForm: form.render,
  sendCampaignDialogReply: vi.fn(() => true),
  sendCampaignDialogDraft: vi.fn(),
}))

const { createDialogPresentation } =
  await import('../../web/dialog-presentation.mjs')

beforeEach(() => stubCanvasContext())
afterEach(() => {
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const button = (view, name) =>
  within(view.panel).queryByRole('button', { name })

const press = (view, name) => playerControls(view.panel).press(name)

const title = (view) =>
  within(view.panel).getByRole('heading', { level: 2 }).textContent

const waiting = (view) => view.panel.dataset.waiting === 'true'

it('holds a henchman reply until the native window changes, with localized labels', async () => {
  const view = mountDialog(createDialogPresentation)
  const offer = messageState(
    { cancel: true, queryId: 5 },
    { dialogKind: 'henchman-offer' },
  )

  view.dialog.update(offer)

  expect(title(view)).toBe('Henchman')
  expect(button(view, 'Choose a henchman')).toBeTruthy()
  expect(button(view, 'Fight without a henchman')).toBeTruthy()

  await press(view, 'Choose a henchman')

  expect(waiting(view)).toBe(true)
  expect(view.command).toHaveBeenLastCalledWith(1)

  view.dialog.update({ mode: 'map' })
  view.dialog.update(offer)

  expect(waiting(view)).toBe(true)

  view.dialog.update(
    messageState(
      { cancel: true, queryId: 6 },
      { dialogKind: 'henchman-resurrection' },
    ),
  )

  expect(waiting(view)).toBe(false)
  expect(button(view, 'Resurrect henchman')).toBeTruthy()
  expect(button(view, 'Enter without resurrecting')).toBeTruthy()

  view.dialog.update(
    messageState(
      { cancel: true, queryId: 7 },
      { dialogKind: 'henchman-choice' },
    ),
  )

  expect(button(view, 'Choose this creature')).toBeTruthy()
  expect(button(view, 'Skip this choice')).toBeTruthy()
})

it('labels henchman actions in French', () => {
  const view = mountDialog(createDialogPresentation)

  localeSession.language = 'fr'
  view.dialog.update(
    messageState({ queryId: 8 }, { dialogKind: 'henchman-choice' }),
  )

  expect(title(view)).toBe('Compagnon')
  expect(button(view, 'Choisir cette créature')).toBeTruthy()

  view.dialog.update(
    messageState(
      { cancel: true, queryId: 9 },
      { dialogKind: 'henchman-choice' },
    ),
  )

  expect(button(view, 'Passer ce choix')).toBeTruthy()

  view.dialog.update(
    messageState(
      { cancel: true, queryId: 10 },
      { dialogKind: 'henchman-offer' },
    ),
  )

  expect(button(view, 'Choisir un compagnon')).toBeTruthy()
  expect(button(view, 'Combattre sans compagnon')).toBeTruthy()

  view.dialog.update(
    messageState({ queryId: 11 }, { dialogKind: 'henchman-offer' }),
  )
  view.dialog.update(
    messageState(
      { cancel: true, queryId: 12 },
      { dialogKind: 'henchman-resurrection' },
    ),
  )

  expect(button(view, 'Ressusciter le compagnon')).toBeTruthy()
  expect(button(view, 'Entrer sans ressusciter')).toBeTruthy()

  view.dialog.update(
    messageState({ queryId: 13 }, { dialogKind: 'henchman-resurrection' }),
  )
})

it('keeps a campaign quest on screen while the reply travels and before the reward window', async () => {
  const limits = controlNetworkLimits()
  const view = mountDialog(createDialogPresentation)
  const quest = messageState(
    { title: 'Quest', queryId: 3, cancel: true },
    { dialogKind: 'source-campaign' },
  )

  view.dialog.update(quest)
  await press(view, '← No')

  expect(waiting(view)).toBe(true)

  view.dialog.update({ mode: 'map', campaignPending: true })
  view.dialog.update({ mode: 'dialog', campaignPending: true })
  view.dialog.update({ ...quest, campaignPending: true })

  expect(view.panel.isConnected).toBe(true)

  view.dialog.update({ mode: 'map' })
  view.dialog.update({ mode: 'map' })

  expect(view.panel.isConnected).toBe(true)
  expect(limits).toHaveLength(1)

  await reachLimit(limits, 120)

  expect(view.panel.isConnected).toBe(false)

  view.dialog.update(quest)
  view.dialog.update({ mode: 'map' })
  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'message',
    dialogPresentation: { title: 'Reward' },
  })
  await passLimits(limits)
  await Promise.resolve()

  expect(view.panel.isConnected).toBe(true)
  expect(title(view)).toBe('Reward')

  const score = {
    mode: 'dialog',
    dialogKind: 'high-score',
    highScore: { won: true, rank: 1, score: 10 },
    dialogPresentation: { queryId: 4 },
  }

  view.dialog.update(score)
  view.dialog.update({ mode: 'map', campaignPending: false })

  expect(view.panel.isConnected).toBe(false)
})

it('replies to scripted campaign dialogs and restores controls when the reply fails', async () => {
  const scriptReply = vi.fn(() => false)
  const scriptDraft = vi.fn()
  const view = mountDialog(createDialogPresentation, {
    scriptReply,
    scriptDraft,
  })

  const script = (model, extra = {}) =>
    messageState(
      {
        title: 'Letter',
        visitedObject: 'Sign',
        scriptDialog: {
          queryId: 2,
          kind: 'extended',
          canCancel: true,
          ...model,
        },
      },
      { dialogKind: 'source-campaign', ...extra },
    )

  view.dialog.update(script({ kind: 'bitmap' }))

  expect(within(view.panel).queryByLabelText('Sign')).toBeNull()
  expect(button(view, '✓ Confirm')).toBeTruthy()
  expect(button(view, '← Cancel')).toBeTruthy()

  await press(view, '✓ Confirm')

  expect(scriptReply).toHaveBeenLastCalledWith({
    queryId: 2,
    selection: 2,
    text: 'hello',
  })
  expect(waiting(view)).toBe(false)
  expect(button(view, '✓ Confirm').disabled).toBe(false)

  view.dialog.update(script({}))

  expect(form.draft).toHaveBeenCalledOnce()

  await press(view, '← Cancel')

  expect(scriptReply).toHaveBeenLastCalledWith({
    queryId: 2,
    selection: -1,
    text: 'hello',
  })

  scriptReply.mockReturnValue(true)
  view.dialog.update(script({ kind: 'simple', queryId: 3, canCancel: false }))

  expect(button(view, '← Cancel')).toBeNull()

  form.render.mock.lastCall[2].confirm()

  expect(waiting(view)).toBe(true)
  expect(form.render.mock.lastCall[2].onDraft).toBe(scriptDraft)

  view.dialog.update(script({ kind: 'simple', queryId: 4 }, { mode: 'dialog' }))
  await press(view, '← Cancel')

  expect(scriptReply).toHaveBeenLastCalledWith({
    queryId: 4,
    selection: 0,
    text: 'hello',
  })

  localeSession.language = 'fr'
  view.dialog.update(script({ queryId: 5 }))

  expect(button(view, '✓ Valider')).toBeTruthy()
  expect(button(view, '← Annuler')).toBeTruthy()

  view.dialog.update(messageState({ title: 'Plain' }))
  form.render.mock.lastCall[2].confirm()
})
