import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  messageState,
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mjs'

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
  vi.useRealTimers()
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const waiting = (view) => view.panel.dataset.waiting === 'true'

it('holds a henchman reply until the native window changes, with localized labels', () => {
  const view = mountDialog(createDialogPresentation)
  const offer = messageState(
    { cancel: true, queryId: 5 },
    { dialogKind: 'henchman-offer' },
  )
  view.dialog.update(offer)
  expect(view.panel.querySelector('h2').textContent).toBe('Henchman')
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Choose a henchman',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Fight without a henchman',
  )
  view.click('[data-dialog-confirm]')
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
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Resurrect henchman',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Enter without resurrecting',
  )
  view.dialog.update(
    messageState(
      { cancel: true, queryId: 7 },
      { dialogKind: 'henchman-choice' },
    ),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Choose this creature',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Skip this choice',
  )
})

it('labels henchman actions in French', () => {
  const view = mountDialog(createDialogPresentation)
  localeSession.language = 'fr'
  view.dialog.update(
    messageState({ queryId: 8 }, { dialogKind: 'henchman-choice' }),
  )
  expect(view.panel.querySelector('h2').textContent).toBe('Compagnon')
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Choisir cette créature',
  )
  view.dialog.update(
    messageState(
      { cancel: true, queryId: 9 },
      { dialogKind: 'henchman-choice' },
    ),
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Passer ce choix',
  )
  view.dialog.update(
    messageState(
      { cancel: true, queryId: 10 },
      { dialogKind: 'henchman-offer' },
    ),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Choisir un compagnon',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Combattre sans compagnon',
  )
  view.dialog.update(
    messageState({ queryId: 11 }, { dialogKind: 'henchman-offer' }),
  )
  view.dialog.update(
    messageState(
      { cancel: true, queryId: 12 },
      { dialogKind: 'henchman-resurrection' },
    ),
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Ressusciter le compagnon',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    'Entrer sans ressusciter',
  )
  view.dialog.update(
    messageState({ queryId: 13 }, { dialogKind: 'henchman-resurrection' }),
  )
})

it('keeps a campaign quest on screen while the reply travels and before the reward window', () => {
  vi.useFakeTimers()
  const view = mountDialog(createDialogPresentation)
  const quest = messageState(
    { title: 'Quest', queryId: 3, cancel: true },
    { dialogKind: 'source-campaign' },
  )
  view.dialog.update(quest)
  view.click('[data-dialog-cancel]')
  expect(waiting(view)).toBe(true)
  view.dialog.update({ mode: 'map', campaignPending: true })
  view.dialog.update({ mode: 'dialog', campaignPending: true })
  view.dialog.update({ ...quest, campaignPending: true })
  expect(view.panel.isConnected).toBe(true)
  view.dialog.update({ mode: 'map' })
  view.dialog.update({ mode: 'map' })
  expect(view.panel.isConnected).toBe(true)
  vi.advanceTimersByTime(120)
  expect(view.panel.isConnected).toBe(false)
  view.dialog.update(quest)
  view.dialog.update({ mode: 'map' })
  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'message',
    dialogPresentation: { title: 'Reward' },
  })
  vi.advanceTimersByTime(200)
  expect(view.panel.querySelector('h2').textContent).toBe('Reward')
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

it('replies to scripted campaign dialogs and restores controls when the reply fails', () => {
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
  expect(view.panel.querySelector('.visited-object-art')).toBeNull()
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Confirm',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    '← Cancel',
  )
  view.click('[data-dialog-confirm]')
  expect(scriptReply).toHaveBeenLastCalledWith({
    queryId: 2,
    selection: 2,
    text: 'hello',
  })
  expect(waiting(view)).toBe(false)
  expect(view.panel.querySelector('[data-dialog-confirm]').disabled).toBe(false)
  view.dialog.update(script({}))
  expect(form.draft).toHaveBeenCalledOnce()
  view.click('[data-dialog-cancel]')
  expect(scriptReply).toHaveBeenLastCalledWith({
    queryId: 2,
    selection: -1,
    text: 'hello',
  })
  scriptReply.mockReturnValue(true)
  view.dialog.update(script({ kind: 'simple', queryId: 3, canCancel: false }))
  expect(view.panel.querySelector('[data-dialog-cancel]')).toBeNull()
  form.render.mock.lastCall[2].confirm()
  expect(waiting(view)).toBe(true)
  expect(form.render.mock.lastCall[2].onDraft).toBe(scriptDraft)
  view.dialog.update(script({ kind: 'simple', queryId: 4 }, { mode: 'dialog' }))
  view.click('[data-dialog-cancel]')
  expect(scriptReply).toHaveBeenLastCalledWith({
    queryId: 4,
    selection: 0,
    text: 'hello',
  })
  localeSession.language = 'fr'
  view.dialog.update(script({ queryId: 5 }))
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Valider',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]').textContent).toBe(
    '← Annuler',
  )
  view.dialog.update(messageState({ title: 'Plain' }))
  form.render.mock.lastCall[2].confirm()
})
