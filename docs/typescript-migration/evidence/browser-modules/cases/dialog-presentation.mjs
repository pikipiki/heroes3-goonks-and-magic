import { dialogCases } from '../dialog-inputs.mjs'
import {
  changeDialog,
  createDialogState,
  createPicture,
} from '../native-dialog-inputs.mjs'
import { recordedContext } from '../screen-play.mjs'

const source = { name: 'screen' }
const previews = new Map([['paladin', { x: 3, y: 4, w: 50, h: 70 }]])

function drawnGlobals({ pick }, journal) {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    writable: true,
    value() {
      return recordedContext(this, journal)
    },
  })
  window.goonkArtifactAtlas = undefined
  window.goonkVisitedObjectAtlas = undefined
  window.goonkCreaturePreviewAtlas = pick([undefined, { name: 'previews' }])
  window.goonkCreaturePreviewRects = pick([undefined, previews, previews])
  return {}
}

const createReplies = ({ next, pick }, note) =>
  pick([
    {
      scriptReply: (answer) => {
        note('reply', answer)
        return next(3) > 0
      },
      scriptDraft: (draft) => note('draft', draft),
    },
    {},
  ])

const frames = [
  { mode: 'map' },
  { mode: 'map' },
  { mode: 'map', campaignPending: true },
  { mode: 'dialog', campaignPending: true },
  { mode: 'dialog', dialogKind: 'other' },
  { mode: 'town' },
]

const scenario = {
  markup: '<button data-opener>Open</button><section></section>',
  globals: drawnGlobals,
  create(module, { stage, command, note, random }) {
    const { next, pick } = random
    const section = stage.querySelector('section')
    const dialog = module.createDialogPresentation({
      root: section,
      command,
      pointer: (...request) => note('pointer', ...request),
      ...(next(4) && { refresh: () => note('refresh') }),
      ...createReplies(random, note),
    })
    const memory = { state: undefined }
    return {
      dialog,
      update(state) {
        memory.state = state
        note('update', dialog.update(state), dialog.classic)
      },
      change() {
        if (memory.state) this.update(changeDialog(memory.state, random))
      },
      repeat() {
        if (memory.state) this.update(structuredClone(memory.state))
      },
      waiting() {
        if (memory.state)
          this.update({ ...memory.state, campaignPending: next(3) > 0 })
      },
      press(selector) {
        const button = pick([...stage.querySelectorAll(selector)])
        if (button && next(2)) button.focus()
        button?.click()
      },
      submit() {
        const form = stage.querySelector('form')
        form?.dispatchEvent(new Event('submit', { cancelable: true }))
      },
      choose() {
        const [...fields] = stage.querySelectorAll('[data-commander-choice]')
        const field = pick(fields)
        if (!field) return
        field.selectedIndex = next(field.options.length)
        field.dispatchEvent(new Event('change', { bubbles: true }))
      },
      scroll() {
        const [...nodes] = stage.querySelectorAll(
          '.dialog-choices,.commander-tree',
        )
        for (const node of nodes) node.scrollTop = next(50)
      },
      look: () =>
        note(
          'scrolls',
          [...stage.querySelectorAll('.dialog-choices,.commander-tree')].map(
            (node) => node.scrollTop,
          ),
        ),
      paint: () => note('paint', dialog.paint(source)),
      show: () => note('show', dialog.show(), dialog.classic),
    }
  },
  start: (view, random) => [
    () => view.paint(),
    () => view.update(createDialogState(random)),
    () => view.paint(),
  ],
  finish: (view) => view.update({ mode: 'town' }),
  steps: (view, random) => [
    () => view.update(createDialogState(random)),
    () => view.update(createDialogState(random)),
    () => view.update(createDialogState(random)),
    () => view.update(random.pick(frames)),
    () => view.update(random.pick(frames)),
    () => view.change(),
    () => view.change(),
    () => view.repeat(),
    () => view.waiting(),
    () => view.press('[data-dialog-confirm]'),
    () => view.press('[data-dialog-confirm],[data-dialog-cancel]'),
    () => view.press('[data-dialog-choice],[data-dialog-info]'),
    () => view.press('[data-dialog-cancel]'),
    () => view.submit(),
    () => view.press('.dialog-presentation'),
    () => view.press('[data-commander-tree]'),
    () => view.press('[data-commander-tree]'),
    () => view.press('[data-dialog-classic]'),
    () => view.choose(),
    () => view.scroll(),
    () => view.look(),
    () => view.paint(),
    () => view.paint(),
    () => view.show(),
    () => {
      window.goonkVisitedObjectAtlas = createPicture(random, 'object')
      view.paint()
    },
  ],
}

export default dialogCases(200, scenario)
