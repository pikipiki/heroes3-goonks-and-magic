import * as library from '/web/ui/material-components.mjs'
import { createMaterialSelects } from '/web/material-select.mjs'
import { useModalBoundary as watch } from '/web/ui/modal-boundary.mjs'

const report = window.reportEngineCall
const panels = {}
const homes = {}
let app = null
let popup = null
let selects = null

function element(tag, markup, attributes = {}) {
  const node = library.createUIElement(tag)
  for (const [name, value] of Object.entries(attributes))
    node.setAttribute(name, value)
  const range = node.ownerDocument.createRange()
  range.selectNodeContents(node)
  library.renderPreparedNodes(
    node,
    range.createContextualFragment(markup).childNodes,
  )
  return node
}

function show(root, open) {
  root.toggleAttribute('hidden', !open)
  watch(root)
}

const open = (name) => show(panels[name], true)
const close = (name) => show(panels[name], false)
const refresh = (name) => watch(panels[name])

function remove(name) {
  panels[name].remove()
  watch(panels[name])
}

function setup() {
  popup?.dispose()
  popup = null
  for (const [name, root] of Object.entries(panels)) {
    show(root, false)
    delete panels[name]
  }
  document.body.replaceChildren()
  app = element(
    'main',
    '<button>Open army</button><aside><button>Unavailable</button></aside><div><button>Map action</button></div>',
    { id: 'mobile-app' },
  )
  document.body.append(app)
  const [launch, permanent, background] = app.children
  permanent.toggleAttribute('inert', true)
  background.addEventListener('click', () => report('background', []))
  launch.focus()
}

function addPanel(name, parent = app) {
  const root = element(
    'section',
    `<h2>${name}</h2><button>Choose</button><button data-progression-cancel>Close</button><button disabled>Disabled</button>`,
    {
      class: 'progression-page test-modal',
      'aria-modal': 'true',
      role: 'dialog',
      'aria-label': name,
    },
  )
  homes[name] = library.createUIElement('div')
  parent.append(homes[name])
  homes[name].append(root)
  const [, choose, dismiss] = root.children
  choose.addEventListener('click', () => report('choose', [name]))
  dismiss.addEventListener('click', () => {
    report('close', [name])
    close(name)
  })
  panels[name] = root
  show(root, false)
}

function compose(nested) {
  setup()
  addPanel('army')
  addPanel('upgrade', nested ? panels.army : app)
  addPanel('confirm', nested ? panels.upgrade : app)
}

function reorder(nested) {
  if (nested) panels.army.prepend(homes.upgrade)
  else app.append(homes.army)
  refresh('army')
}

function portals(name) {
  setup()
  addPanel('army')
  if (name === 'upgrade') addPanel('upgrade', panels.army)
  open('army')
  if (name === 'upgrade') open('upgrade')
  const host = element(
    'div',
    '<label>Army filter<select aria-label="Army filter"><option value="a">All armies</option><option value="b">Commanders</option></select></label><button>Actions menu</button>',
  )
  panels[name].append(host)
  const [label, anchor] = host.children
  label.addEventListener('change', (event) =>
    report('filter', [event.target.value]),
  )
  selects = createMaterialSelects(host)
  selects.update()
  popup = library.createPopupMenu({
    anchor,
    container: panels[name],
    label: 'Army actions',
  })
  const action = element('button', 'Inspect army')
  action.addEventListener('click', () => report('inspect', []))
  popup.setItems([action])
}

function ask(kind) {
  const options = {
    container: app,
    title: kind === 'notice' ? 'Saved game notice' : 'Delete saved game?',
    message: 'Test confirmation only; no save is changed.',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel',
    closeLabel: 'Close',
  }
  if (kind === 'notice')
    library.requestMaterialNotice(options).then(() => report('notice', []))
  else
    library
      .requestMaterialConfirmation(options)
      .then((value) => report('answer', [value]))
}

let nativeDialog = null
let keepOpen = true

function native() {
  setup()
  keepOpen = true
  nativeDialog = element(
    'dialog',
    '<header><h2 id="native-title">Native choices</h2><button data-close>Close native choices</button></header>',
    { class: 'native-dialog-fixture', 'aria-labelledby': 'native-title' },
  )
  app.append(nativeDialog)
  nativeDialog.addEventListener('cancel', (event) => {
    report('cancel', [])
    if (keepOpen) event.preventDefault()
  })
  nativeDialog.addEventListener('close', () =>
    report('closed', [nativeDialog.open, nativeDialog.returnValue]),
  )
  nativeDialog.addEventListener('click', (event) => {
    if (event.target.closest('button')) nativeDialog.close('accepted')
  })
  watch(nativeDialog)
  reopen()
}

function reopen() {
  nativeDialog.showModal()
  report('opened', [
    nativeDialog.open,
    nativeDialog.matches(':modal')
      ? 'inside the native top layer'
      : 'outside the native top layer',
  ])
}

const allowCancel = () => {
  keepOpen = false
}

function required() {
  setup()
  const root = element(
    'section',
    '<header><h2>Required choice</h2></header><footer><button data-dialog-confirm>Confirm choice</button></footer>',
    {
      class: 'dialog-presentation',
      'aria-modal': 'true',
      role: 'dialog',
      'aria-label': 'Required choice',
    },
  )
  app.append(root)
  root.addEventListener('click', (event) => {
    if (!event.target.closest('button')) return
    report('required', [])
    show(root, false)
  })
  show(root, true)
}

const commands = {
  compose,
  reorder,
  open,
  close,
  refresh,
  remove,
  portals,
  ask,
  native,
  reopen,
  allowCancel,
  required,
  setup,
  addPanel,
}
window.addEventListener('fixture-command', ({ detail }) => {
  for (const [name, ...args] of detail) commands[name](...args)
})
