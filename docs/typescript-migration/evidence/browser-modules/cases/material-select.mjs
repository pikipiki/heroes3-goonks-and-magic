import { dialogCases } from '../dialog-inputs.mjs'

const optionMarkup = ({ next, pick }, index) =>
  `<option value="${index}" ${pick(['', '', 'hidden', 'disabled', 'selected'])} ${pick(['', 'data-icon="icon.png"', 'translate="no"'])}>Choice ${next(3)} &amp; more</option>`

function fieldMarkup(random) {
  const { next, pick } = random
  const options = Array.from({ length: next(4) }, (_, index) =>
    optionMarkup(random, index),
  )
  const grouped = pick([
    options.join(''),
    `<optgroup ${pick(['', 'disabled'])}>${options.join('')}</optgroup>`,
  ])
  const attributes = [
    pick(['', 'aria-label="Named"']),
    pick(['', 'name="field"']),
    pick(['', 'disabled']),
    pick(['', '', 'multiple', 'size="3"', 'size="1"']),
    pick([
      '',
      'data-ui-menu-direction="up"',
      'data-ui-menu-direction="down"',
      'data-ui-menu-direction="left"',
    ]),
  ]
  const field = `<select ${attributes.join(' ')}>${grouped}</select>`
  return pick([
    field,
    `<label> Label <button>Help</button>${field}</label>`,
    `<label> </label>${field}`,
  ])
}

const selectIn = ({ pick }) => pick([...document.querySelectorAll('select')])

const openMenu = ({ pick }) => {
  const trigger = pick([...document.querySelectorAll('[role=combobox]')])
  trigger?.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, button: 0 }),
  )
}

const chooseItem = ({ pick }) =>
  pick([...document.querySelectorAll('[role=option]')])?.click()

const mutate = (random) => {
  const select = selectIn(random)
  if (!select) return
  random.pick([
    () => (select.disabled = !select.disabled),
    () => (select.value = '1'),
    () => select.append(new Option('Added', 'added')),
    () => select.replaceChildren(),
    () => select.setAttribute('aria-label', 'Renamed'),
    () => select.remove(),
    () => document.querySelector('aside')?.append(select),
  ])()
}

const scenario = {
  markup: '<section></section><aside></aside>',
  create(module, { stage, note, random }) {
    const root = stage.querySelector('section')
    const owners = [root, stage].map((area) =>
      module.createMaterialSelects(area),
    )
    for (const type of ['input', 'change'])
      stage.addEventListener(type, ({ target }) => note(type, target.value))
    return {
      add: () => root.insertAdjacentHTML('beforeend', fieldMarkup(random)),
      update: () => random.pick(owners).update(),
      empty: () => {
        for (const select of stage.querySelectorAll('select')) select.remove()
        for (const owner of owners) owner.update()
      },
      close: () => random.pick(owners).close(),
    }
  },
  start: (dialog) => [dialog.add, dialog.add, dialog.update],
  finish: (dialog) => dialog.empty(),
  steps: (dialog, random) => [
    () => dialog.add(),
    () => dialog.update(),
    () => dialog.update(),
    () => dialog.update(),
    () => dialog.close(),
    () => openMenu(random),
    () => openMenu(random),
    () => chooseItem(random),
    () => chooseItem(random),
    () => mutate(random),
    () => mutate(random),
  ],
}

export default dialogCases(300, scenario)
