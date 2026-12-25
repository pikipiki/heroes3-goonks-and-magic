import { required } from '../required-value.mjs'
import { screenContract } from './contracts.mjs'
import type { ModalContract } from './contracts.mjs'
import {
  createMaterialDialogBoundary,
  isMaterialNodeAlive,
} from './mui-runtime.mjs'
import type { MaterialDialogBoundary } from './mui-runtime.mjs'
import { installNativeDialog } from './native-dialog.mjs'
import type { NativeDialogShim } from './native-dialog.mjs'

type OptionalContract = ModalContract | null | undefined

interface ModalRecord {
  readonly root: HTMLElement
  readonly boundary: MaterialDialogBoundary
  contract: OptionalContract
  home: Element | null
  parents: readonly Element[]
  container: Element | null
  mounted: boolean
  shim: NativeDialogShim | null
}

interface ModalSession {
  readonly doc: Document
  readonly records: Set<ModalRecord>
  readonly observer: MutationObserver
  syncing: boolean
  queued: boolean
}

const recruitmentRegion =
  ':scope:is([data-sheet=recruit-all],[data-sheet=recruitment-summary])>.mobile-play'
const boundaries = new WeakMap<Element, ModalRecord>()
const sessions = new WeakMap<Document, ModalSession>()
let nextTitle = 0

const isDialog = (element: Element): element is HTMLDialogElement =>
  element.tagName === 'DIALOG'

const isConcealed = (element: Element) =>
  !element.isConnected ||
  ('hidden' in element && !!element.hidden) ||
  (isDialog(element) && !element.open)

const windowOf = (element: Element) =>
  required(element.ownerDocument.defaultView, 'dialog window')

function isVisible({ root, parents, boundary }: ModalRecord): boolean {
  if (isConcealed(root) || parents.some(isConcealed)) return false

  if (root.closest('[hidden]')) return false

  const { display, visibility } = windowOf(root).getComputedStyle(root)
  if (display === 'none' || visibility === 'hidden') return false

  return boundary.open || root.getClientRects().length > 0
}

function ancestorsOf(element: Element): Element[] {
  const parents: Element[] = []
  let parent = element.parentElement
  while (parent) {
    parents.push(parent)
    parent = parent.parentElement
  }

  return parents
}

function containerOf({ root, home, contract }: ModalRecord): Element {
  const app = root.closest('#mobile-app')
  const region =
    contract?.name === 'sheet' ? app?.querySelector(recruitmentRegion) : null
  if (region) return region

  if (home?.matches('.mobile-play,#mobile-app')) return home

  return app ?? home ?? root.ownerDocument.body
}

function rememberHome(record: ModalRecord) {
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

function wasReleased(record: ModalRecord): boolean {
  const alive = isMaterialNodeAlive(record.root)
  record.mounted ||= alive

  return record.mounted && !alive
}

function isAbandoned(record: ModalRecord): boolean {
  const { home, boundary } = record

  return (
    wasReleased(record) ||
    [home, boundary.anchor].some((node) => node && !isMaterialNodeAlive(node))
  )
}

function forget(session: ModalSession, record: ModalRecord) {
  const { root, boundary, shim } = record
  const removed = !root.isConnected
  boundary.dispose()
  if (removed) root.remove()

  shim?.dispose()
  session.records.delete(record)
  boundaries.delete(root)
}

function watch({ doc, observer }: ModalSession) {
  observer.observe(doc.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['hidden', 'open'],
  })
}

function synchronize(session: ModalSession) {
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

const touches = (record: ModalRecord, node: Node) =>
  record.root === node ||
  record.home === node ||
  record.root.contains(node) ||
  node.contains(record.root) ||
  record.parents.some((parent) => parent === node) ||
  wasReleased(record)

function openSession(doc: Document): ModalSession {
  const records = new Set<ModalRecord>()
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

function nameFromTitle(root: HTMLElement) {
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

function cancelModal({ root, contract }: ModalRecord) {
  if (isDialog(root)) {
    const { Event: WindowEvent } = windowOf(root)
    const cancel = new WindowEvent('cancel', { cancelable: true })
    if (root.dispatchEvent(cancel) && root.open) root.close()

    return
  }

  const selector = (contract ?? screenContract(root))?.close
  const button = selector
    ? root.querySelector<HTMLButtonElement>(selector)
    : null
  if (button && !button.disabled) button.click()
}

function register(
  root: HTMLElement,
  contract: OptionalContract,
  session: ModalSession,
): ModalRecord {
  nameFromTitle(root)
  const boundary = createMaterialDialogBoundary(root, {
    onClose: (_event, reason) => {
      if (reason !== 'escapeKeyDown') return

      cancelModal(record)
      synchronize(session)
    },
  })
  const record: ModalRecord = {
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

export function useModalBoundary(
  root: HTMLElement,
  contract: OptionalContract = screenContract(root),
): MaterialDialogBoundary | undefined {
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
