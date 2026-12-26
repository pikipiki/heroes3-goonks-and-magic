import { dialogCases } from '../../dialog-inputs.mjs'

const page = `<section><button type="button" id="first" aria-label="First">1</button>
<button type="button" id="second"> Second </button><i></i></section>`
const names = ['Alpha', 'Beta', 'beta two', 'Gamma', ' Alone ', 'Été']
const keys = [
  'ArrowDown',
  'ArrowDown',
  'ArrowUp',
  'Home',
  'End',
  'Tab',
  'Escape',
  'a',
  'b',
  'É',
  'z',
]

function itemOf({ pick }) {
  const item = document.createElement('button')
  item.type = 'button'
  item.textContent = pick(names)
  item.disabled = pick([false, false, false, true])
  const role = pick([null, null, 'option', 'menuitemradio'])
  if (role) item.setAttribute('role', role)
  if (pick([true, false])) item.setAttribute('aria-selected', 'true')
  return item
}

function press({ pick }) {
  const target = pick([document.activeElement, document.body])
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: pick(keys),
      ctrlKey: pick([false, false, false, true]),
      bubbles: true,
      cancelable: true,
    }),
  )
}

const settingsOf = ({ pick }, container) => ({
  ...pick([{}, { container }, { container: undefined }]),
  ...pick([{}, { role: 'listbox' }, { role: 'menu' }]),
  ...pick([{}, { className: 'choices wide' }]),
  ...pick([{}, { label: 'Named' }, { label: () => 'Computed' }]),
  ...pick([{}, { bindAnchor: false }, { bindAnchor: true }]),
  ...pick([{}, { placement: 'top' }, { placement: 'bottom' }]),
})

const outsideEvents = [
  () => window.dispatchEvent(new Event('resize')),
  () =>
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })),
  () =>
    document
      .querySelector('section')
      ?.dispatchEvent(new Event('cancel', { cancelable: true })),
  () => document.querySelector('section')?.dispatchEvent(new Event('close')),
]

const scenario = {
  markup: page,
  create(module, { stage, note, random }) {
    const { next, pick } = random
    globalThis[Symbol.for('heroes-goonk.ui-menu')].serial = 0
    const section = stage.querySelector('section')
    const menus = [...stage.querySelectorAll('button')].map((anchor) =>
      module.createPopupMenu({ anchor, ...settingsOf(random, section) }),
    )
    note('names', Object.keys(menus[0]))
    const items = () =>
      Array.from({ length: next(6) }, () => {
        const item = itemOf(random)
        item.addEventListener('click', () => note('chosen', item.textContent))
        return item
      })
    const report = () =>
      note('open', ...menus.map((menu) => [menu.open, menu.list.outerHTML]))
    return {
      fill: () => pick(menus).setItems(items()),
      show: () => {
        pick(menus).show()
        report()
      },
      close: () => {
        pick(menus).close(pick([undefined, true, false]))
        report()
      },
      release: () => module.releasePopupClickShield(),
      outside: () => {
        pick(outsideEvents)()
        report()
      },
      detach: () => {
        pick(menus).anchor.remove()
        module.closeDetachedMenu()
        report()
      },
      lock: () => {
        const { anchor } = pick(menus)
        anchor.disabled = !anchor.disabled
      },
      finish: () => {
        for (const menu of menus) menu.dispose()
        report()
      },
    }
  },
  start: (menu) => [menu.fill, menu.fill, menu.show],
  finish: (menu) => menu.finish(),
  steps: (menu, random) => [
    () => menu.fill(),
    () => menu.show(),
    () => menu.show(),
    () => menu.close(),
    () => press(random),
    () => press(random),
    () => press(random),
    () => press(random),
    () => menu.outside(),
    () => menu.release(),
    () => menu.lock(),
    ...(random.next(6) ? [] : [() => menu.detach()]),
  ],
}

export default dialogCases(300, scenario)
