import { required } from '../required-value.mjs'
import { screenContract } from './contracts.mjs'
import {
  createMaterialDialogBoundary,
  isMaterialNodeAlive,
} from './mui-runtime.mjs'
import { installNativeDialog } from './native-dialog.mjs'
const recruitmentRegion =
  ':scope:is([data-sheet=recruit-all],[data-sheet=recruitment-summary])>.mobile-play'
const boundaries = new WeakMap()
const sessions = new WeakMap()
let nextTitle = 0
const isDialog = (element) => element.tagName === 'DIALOG'
const isConcealed = (element) =>
  !element.isConnected ||
  ('hidden' in element && !!element.hidden) ||
  (isDialog(element) && !element.open)
const windowOf = (element) =>
  required(element.ownerDocument.defaultView, 'dialog window')
function isVisible({ root, parents, boundary }) {
  if (isConcealed(root) || parents.some(isConcealed)) return false
  if (root.closest('[hidden]')) return false
  const { display, visibility } = windowOf(root).getComputedStyle(root)
  if (display === 'none' || visibility === 'hidden') return false
  return boundary.open || root.getClientRects().length > 0
}
function ancestorsOf(element) {
  const parents = []
  let parent = element.parentElement
  while (parent) {
    parents.push(parent)
    parent = parent.parentElement
  }
  return parents
}
function containerOf({ root, home, contract }) {
  const app = root.closest('#mobile-app')
  const region =
    contract?.name === 'sheet' ? app?.querySelector(recruitmentRegion) : null
  if (region) return region
  if (home?.matches('.mobile-play,#mobile-app')) return home
  return app ?? home ?? root.ownerDocument.body
}
function rememberHome(record) {
  const { root, boundary, home } = record
  if (!root.isConnected) return
  if (home && (boundary.open || root.closest('.MuiDialog-root'))) return
  if (home !== root.parentElement) {
    record.home = root.parentElement
    record.parents = ancestorsOf(root)
  }
  const container = containerOf(record)
  if (record.container === container) return
  record.container = container
  boundary.update({ container })
}
function wasReleased(record) {
  const alive = isMaterialNodeAlive(record.root)
  record.mounted ||= alive
  return record.mounted && !alive
}
function isAbandoned(record) {
  const { home, boundary } = record
  return (
    wasReleased(record) ||
    [home, boundary.anchor].some((node) => node && !isMaterialNodeAlive(node))
  )
}
function forget(session, record) {
  const { root, boundary, shim } = record
  const removed = !root.isConnected
  boundary.dispose()
  if (removed) root.remove()
  shim?.dispose()
  session.records.delete(record)
  boundaries.delete(root)
}
function watch({ doc, observer }) {
  observer.observe(doc.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['hidden', 'open'],
  })
}
function synchronize(session) {
  if (session.syncing) return
  session.syncing = true
  session.observer.disconnect()
  try {
    for (const record of [...session.records]) {
      rememberHome(record)
      if (isAbandoned(record)) forget(session, record)
      else {
        const shown = isVisible(record)
        if (shown !== record.boundary.open) record.boundary.setOpen(shown)
      }
    }
  } finally {
    session.syncing = false
    watch(session)
  }
}
const touches = (record, node) =>
  record.root === node ||
  record.home === node ||
  record.root.contains(node) ||
  node.contains(record.root) ||
  record.parents.some((parent) => parent === node) ||
  wasReleased(record)
function openSession(doc) {
  const records = new Set()
  const observer = new MutationObserver((changes) => {
    if (session.syncing || session.queued) return
    const concerned = changes.some(({ target }) =>
      [...records].some((record) => touches(record, target)),
    )
    if (!concerned) return
    session.queued = true
    queueMicrotask(() => {
      session.queued = false
      synchronize(session)
    })
  })
  const session = { doc, records, observer, syncing: false, queued: false }
  sessions.set(doc, session)
  watch(session)
  return session
}
function nameFromTitle(root) {
  const title = root.querySelector('h1,h2,h3')
  if (
    !title ||
    root.hasAttribute('aria-labelledby') ||
    root.hasAttribute('aria-label')
  )
    return
  title.id ||= `ui-dialog-title-${++nextTitle}`
  root.setAttribute('aria-labelledby', title.id)
}
function cancelModal({ root, contract }) {
  if (isDialog(root)) {
    const { Event: WindowEvent } = windowOf(root)
    const cancel = new WindowEvent('cancel', { cancelable: true })
    if (root.dispatchEvent(cancel) && root.open) root.close()
    return
  }
  const selector = (contract ?? screenContract(root))?.close
  const button = selector ? root.querySelector(selector) : null
  if (button && !button.disabled) button.click()
}
function register(root, contract, session) {
  nameFromTitle(root)
  const boundary = createMaterialDialogBoundary(root, {
    onClose: (_event, reason) => {
      if (reason !== 'escapeKeyDown') return
      cancelModal(record)
      synchronize(session)
    },
  })
  const record = {
    root,
    boundary,
    contract,
    home: null,
    parents: [],
    container: null,
    mounted: false,
    shim: null,
  }
  record.shim = installNativeDialog(root, {
    setOpen(open) {
      rememberHome(record)
      boundary.setOpen(open)
    },
  })
  boundaries.set(root, record)
  session.records.add(record)
  return record
}
export function useModalBoundary(root, contract = screenContract(root)) {
  const known = boundaries.get(root)
  const modal =
    isDialog(root) ||
    contract?.modal ||
    root.getAttribute('aria-modal') === 'true'
  if (!known && !modal) return undefined
  const doc = root.ownerDocument
  const session = sessions.get(doc) ?? openSession(doc)
  if (known && contract) known.contract = contract
  const { boundary } = known ?? register(root, contract, session)
  synchronize(session)
  return boundary
}
