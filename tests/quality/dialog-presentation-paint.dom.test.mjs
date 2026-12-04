import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  fakeContext,
  messageState,
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mjs'

const progression = vi.hoisted(() => ({ paint: vi.fn(() => false) }))
vi.mock('../../web/progression-choices.mjs', () => ({
  createProgressionChoices: () => ({
    update: () => false,
    paint: progression.paint,
  }),
}))
vi.mock('../../web/campaign-media.mjs', () => ({
  closeCampaignMediaViewer: vi.fn(),
}))

const { createDialogPresentation } =
  await import('../../web/dialog-presentation.mjs')

let now = 0
const windowKeys = [
  'goonkVisitedObjectAtlas',
  'goonkCreaturePreviewAtlas',
  'goonkCreaturePreviewRects',
]
const setWindow = (key, value) => {
  window[key] = value
}
let context
beforeEach(() => {
  context = stubCanvasContext()
  vi.spyOn(performance, 'now').mockImplementation(() => now)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  for (const key of windowKeys) delete window[key]
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const rewards = [
  {
    label: 'Sword',
    description: 'Sharp',
    rect: { x: 10, y: 10, w: 20, h: 40 },
  },
  {
    label: '',
    selectable: true,
    selected: true,
    description: 'Gold',
    rect: { x: 0, y: 0, w: 0, h: 0 },
  },
  { label: 'Gem', selectable: true, rect: { x: 50, y: 60, w: 30, h: 30 } },
]

it('lists choices, inspects received artifacts and restores the focused choice', () => {
  const view = mountDialog(createDialogPresentation)
  const summary = messageState({
    title: 'Loot',
    artifactGrantPhase: 'summary',
    choices: rewards,
    queryId: 1,
  })
  view.dialog.update(summary)
  expect(view.panel.querySelector('h2').textContent).toBe('Artifacts received')
  expect(view.panel.dataset.nativeRewards).toBe('true')
  expect(view.panel.dataset.detailed).toBe('false')
  expect(view.panel.querySelector('[data-dialog-info="0"]').title).toBe(
    'Read this artifact’s effects',
  )
  expect(
    view.panel.querySelectorAll('.dialog-choice strong')[1].textContent,
  ).toBe('Reward')
  expect(
    view.panel.querySelector('.dialog-choice-description').textContent,
  ).toBe('Sharp')
  view.click('[data-dialog-info="1"]')
  expect(
    view.panel.querySelector('.dialog-choice-description').textContent,
  ).toBe('Gold')
  view.click('[data-dialog-choice="2"]')
  expect(view.pointer).toHaveBeenLastCalledWith({ x: 65, y: 75 }, 1)
  view.panel.querySelector('[data-dialog-choice="2"]').focus()
  view.dialog.update({
    ...summary,
    dialogPresentation: { ...summary.dialogPresentation, title: 'Loot 2' },
  })
  expect(
    view.panel.querySelector('.dialog-choice-description').textContent,
  ).toBe('Gold')
  localeSession.language = 'fr'
  view.dialog.update(
    messageState({
      choices: [
        {
          label: 'x'.repeat(40),
          selectable: true,
          inspectable: true,
          description: 'Long',
        },
      ],
      queryId: 2,
    }),
  )
  expect(view.panel.dataset.detailed).toBe('true')
  expect(view.panel.querySelector('[data-dialog-info]').title).toBe(
    'Lire la description de cette compétence',
  )
  view.dialog.update(
    messageState({
      artifactGrantPhase: 'summary',
      choices: rewards,
      queryId: 3,
    }),
  )
  expect(view.panel.querySelector('h2').textContent).toBe('Artefacts reçus')
  expect(view.panel.querySelector('[data-dialog-info]').title).toBe(
    'Lire les effets de cet artefact',
  )
  localeSession.language = 'en'
  view.dialog.update(
    messageState({
      choices: [{ label: 'Skill', inspectable: true }],
      queryId: 4,
    }),
  )
  expect(view.panel.querySelector('[data-dialog-info]').title).toBe(
    'Read this skill description',
  )
})

it('paints only when visible and not waiting', () => {
  const view = mountDialog(createDialogPresentation)
  const source = { width: 800, height: 600 }
  expect(view.dialog.paint(source)).toBe(false)
  progression.paint.mockReturnValueOnce(true)
  expect(view.dialog.paint(source)).toBe(true)
  view.dialog.update(
    messageState(
      { cancel: true, queryId: 1 },
      { dialogKind: 'henchman-offer' },
    ),
  )
  view.click('[data-dialog-confirm]')
  expect(view.dialog.paint(source)).toBe(true)
  expect(context.drawImage).not.toHaveBeenCalled()
})

it('captures the native frame after layout and draws choice icons from it', () => {
  const view = mountDialog(createDialogPresentation)
  const state = messageState(
    { choices: rewards, queryId: 1 },
    { rect: { x: 0, y: 0 } },
  )
  now = 100
  view.dialog.update(state)
  const source = { width: 800, height: 600 }
  view.dialog.paint(source)
  expect(view.panel.getAttribute('aria-busy')).toBe('true')
  now = 200
  view.dialog.paint(source)
  expect(view.panel.getAttribute('aria-busy')).toBe('false')
  expect(context.drawImage).toHaveBeenCalledWith(source, 0, 0, 800, 600)
  expect(context.drawImage).toHaveBeenCalledWith(
    expect.anything(),
    10,
    10,
    20,
    40,
    24,
    0,
    48,
    96,
  )
  const draws = context.drawImage.mock.calls.length
  view.dialog.update({
    ...state,
    dialogPresentation: { ...state.dialogPresentation, lines: ['Updated'] },
  })
  expect(context.drawImage.mock.calls.length).toBeGreaterThan(draws)
  view.dialog.update({
    ...state,
    rect: { x: 5, y: 5 },
    dialogPresentation: { ...state.dialogPresentation, lines: ['Moved'] },
  })
  view.dialog.paint(source)
})

function atlasCanvases() {
  const object = document.createElement('canvas')
  object.width = 4
  object.height = 3
  const pixels = new Uint8ClampedArray(4 * 3 * 4)
  pixels[(1 * 4 + 2) * 4 + 3] = 255
  const objectContext = {
    ...fakeContext(),
    getImageData: vi.fn(() => ({ data: pixels })),
  }
  object.getContext = () => objectContext
  const empty = document.createElement('canvas')
  empty.width = 2
  empty.height = 2
  empty.getContext = () => ({
    ...fakeContext(),
    getImageData: () => ({ data: new Uint8ClampedArray(16) }),
  })
  return { object, objectContext, empty }
}

it('paints the commander preview and the trimmed visited object', () => {
  const view = mountDialog(createDialogPresentation)
  const { object, objectContext, empty } = atlasCanvases()
  setWindow('goonkVisitedObjectAtlas', object)
  setWindow('goonkCreaturePreviewAtlas', 'atlas')
  setWindow(
    'goonkCreaturePreviewRects',
    new Map([['paladin', { x: 1, y: 2, w: 96, h: 120 }]]),
  )
  view.dialog.update(
    messageState(
      { visitedObject: 'Well', unit: { name: 'Paladin', speed: 5 } },
      { dialogKind: 'commander', previewUnits: [{ previewKey: 'paladin' }] },
    ),
  )
  view.dialog.paint({ width: 800, height: 600 })
  expect(context.drawImage).toHaveBeenCalledWith(
    'atlas',
    1,
    2,
    96,
    120,
    0,
    0,
    192,
    240,
  )
  expect(context.drawImage).toHaveBeenCalledWith(
    object,
    2,
    1,
    1,
    1,
    24,
    8,
    144,
    144,
  )
  view.dialog.paint({ width: 800, height: 600 })
  expect(objectContext.getImageData).toHaveBeenCalledOnce()
  setWindow('goonkVisitedObjectAtlas', empty)
  view.dialog.paint({ width: 800, height: 600 })
  expect(context.drawImage).toHaveBeenCalledWith(
    empty,
    0,
    0,
    2,
    2,
    24,
    8,
    144,
    144,
  )
  setWindow('goonkCreaturePreviewRects', new Map())
  setWindow('goonkVisitedObjectAtlas', undefined)
  view.dialog.paint({ width: 800, height: 600 })
  view.dialog.update(
    messageState(
      { unit: { name: 'Paladin', speed: 5 } },
      { dialogKind: 'commander' },
    ),
  )
  view.dialog.paint({ width: 800, height: 600 })
  setWindow('goonkCreaturePreviewAtlas', undefined)
  view.dialog.update(
    messageState(
      { unit: { name: 'Paladin', speed: 4 } },
      { dialogKind: 'commander', previewUnits: [{ previewKey: 'paladin' }] },
    ),
  )
  setWindow(
    'goonkCreaturePreviewRects',
    new Map([['paladin', { x: 1, y: 2, w: 96, h: 120 }]]),
  )
  view.dialog.paint({ width: 800, height: 600 })
})
