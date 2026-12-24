import '../../dom-environment.mjs'
import { describe, onStage, series } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'

const values = [undefined, null, '', 'yes', 0, 7, { toString: () => 'text' }]
const names = ['show', 'showModal', 'close']

async function play(module, seed) {
  const random = createRandom(seed)
  return onStage('<dialog><p>Text</p></dialog>', async (stage) => {
    const root = stage.querySelector('dialog')
    const journal = []
    const owned = random.pick([[], ['show'], names])
    for (const name of owned)
      Object.defineProperty(root, name, {
        configurable: true,
        value: () => journal.push(`own ${name}`),
      })
    const createBoundary = (name) => ({
      setOpen: (open) => journal.push([name, open, root.open]),
    })
    const attempt = (action) => {
      try {
        journal.push(action())
      } catch (error) {
        journal.push([error.name, error.message, error.code])
      }
    }
    root.addEventListener('close', (event) =>
      journal.push(['closed', event.bubbles, root.open, root.returnValue]),
    )
    const first = module.installNativeDialog(root, createBoundary('first'))
    const actions = [
      () => root.show(),
      () => root.showModal(),
      () => root.close(random.pick(values)),
      () => root.close(),
      () => root.remove(),
      () => stage.append(root),
      () => module.installNativeDialog(root, createBoundary('next')) === first,
      () => first.dispose(),
    ]
    for (let step = 0; step < 14; step++) {
      attempt(random.pick(actions))
      if (random.next(2)) await Promise.resolve()
    }
    await Promise.resolve()
    first.dispose()
    journal.push(
      names.map((name) => Object.hasOwn(root, name)),
      describe(stage),
    )
    return journal
  })
}

export default function* nativeDialogCases() {
  yield [
    'other element',
    (module) => module.installNativeDialog(document.body, {}),
  ]
  yield [
    'descriptors',
    (module) => {
      const root = document.createElement('dialog')
      const api = module.installNativeDialog(root, {})
      return names.map((name) => {
        const { value, ...flags } = Object.getOwnPropertyDescriptor(root, name)
        return [Object.keys(api), flags, value.length]
      })
    },
  ]
  yield* series(400, play)
}
