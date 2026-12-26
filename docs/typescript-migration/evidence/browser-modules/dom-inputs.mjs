import './dom-environment.mjs'
import { localeSession } from '../../../../generated/web/locale-state.mjs'

const properties = [
  'type',
  'value',
  'checked',
  'disabled',
  'readOnly',
  'max',
  'maxLength',
  'spellcheck',
  'autocomplete',
  'tabIndex',
  'open',
  'decoding',
  'autocapitalize',
  'enterKeyHint',
  'selectionStart',
  'selectionEnd',
]
const servedFolder = /file:\S*?\/web\//g
const styleHash = /\bmui-[a-z0-9]{4,}\b/g
const countedId = /_r_[0-9a-z]+_|\bui-menu-\d+/g
const focusMark = / Mui-focusVisible\b/g

const fading =
  / ?(?:visibility: hidden|transition: opacity [^;]*|opacity: [01]);/g

function withStableIds(markup) {
  const order = new Map()
  return markup.replaceAll(countedId, (name) => {
    if (!order.has(name)) order.set(name, order.size)
    return `counted-${order.get(name)}`
  })
}

function markupOf(root) {
  const copy = root.cloneNode(true)
  for (const ripple of copy.querySelectorAll('.MuiTouchRipple-root'))
    ripple.remove()
  return copy.outerHTML
}

export function describe(root) {
  const controls = [
    root,
    ...root.querySelectorAll('input,select,button,dialog,img'),
    ...root.querySelectorAll('[role=progressbar]'),
  ].map((element) => [
    element.tagName,
    ...properties.map((name) => element[name]),
    element === document.activeElement,
  ])
  return [
    withStableIds(markupOf(root))
      .replaceAll(servedFolder, 'served:')
      .replaceAll(styleHash, 'mui-style')
      .replaceAll(focusMark, '')
      .replaceAll(fading, ''),
    controls,
  ]
}

export function onStage(markup, action) {
  const stage = document.createElement('main')
  stage.innerHTML = markup
  document.body.removeAttribute('style')
  document.body.replaceChildren(stage)
  const clean = () => document.body.replaceChildren()
  let result
  try {
    result = action(stage)
  } catch (error) {
    clean()
    throw error
  }
  if (!(result instanceof Promise)) {
    clean()
    return result
  }
  return result.finally(clean)
}

export const send = (element, name) =>
  element.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }))

export const speak = (random) =>
  (localeSession.language = random.pick(['fr', 'en']))

export async function releaseScreen(address) {
  const [folder] = String(address).split(/(?<=\/web\/)/)
  const components = await import(new URL('./ui/components.mjs', folder))
  components.installScreenComponents().dispose()
}

export function drawnBy(action) {
  const { prototype } = HTMLCanvasElement
  const native = prototype.getContext
  const drawn = []
  prototype.getContext = function getContext(kind) {
    if (kind !== '2d') return null
    const canvas = this
    return {
      clearRect: () => {},
      drawImage: (source, ...area) =>
        drawn.push([canvas.dataset.resultSide, source.name, ...area]),
    }
  }
  try {
    return [action(), drawn]
  } finally {
    prototype.getContext = native
  }
}

export function* series(count, play) {
  for (let seed = 1; seed <= count; seed++)
    yield [`series ${seed}`, (module, address) => play(module, seed, address)]
}
