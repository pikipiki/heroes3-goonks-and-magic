import { createMaterialElement } from './mui-runtime.mjs'
import { decorateButton, uiText } from './primitives.mjs'
import {
  disposeAvailableResources,
  disposeRecruitCalendar,
  renderAvailableResources,
  renderRecruitCalendar,
} from './purchase-context.mjs'

interface ModalBar {
  readonly bar: HTMLElement
  readonly resources: HTMLElement
}

interface RailRecord {
  source: HTMLButtonElement | null
  sourceTabIndex: string | null
  header: HTMLElement | null
  close: HTMLButtonElement | null
  modal: ModalBar | null
  watchedResources: Element | null
  resourceObserver: MutationObserver | null
  calendar: HTMLElement | null
}

const closeSelector =
  '.ui-header-close-control,[data-ui-header-close],[data-hero-close]'
const records = new WeakMap<HTMLElement, RailRecord>()

const isShown = (node: Element) =>
  !node.closest('[hidden]') &&
  !node.closest('.MuiDialog-root[aria-hidden="true"]') &&
  node.getBoundingClientRect().height > 0

function createRecord(): RailRecord {
  return {
    source: null,
    sourceTabIndex: null,
    header: null,
    close: null,
    modal: null,
    watchedResources: null,
    resourceObserver: null,
    calendar: null,
  }
}

function recordOf(app: HTMLElement): RailRecord {
  const known = records.get(app)
  if (known) return known

  const record = createRecord()
  records.set(app, record)

  return record
}

function createRailClose(record: RailRecord): HTMLButtonElement {
  const close = createMaterialElement('button')
  close.type = 'button'
  close.textContent = '✕'
  close.dataset.uiRailClose = ''
  decorateButton(close, { icon: true })
  close.addEventListener('click', () => {
    const { source } = record
    if (close.isConnected && source?.isConnected && !source.disabled)
      source.click()
  })

  return close
}

function createModalBar(chrome: Element): ModalBar {
  const bar = createMaterialElement('div')
  bar.classList.add('ui-modal-rail-chrome')
  const menu = createMaterialElement('button')
  menu.type = 'button'
  menu.textContent = '≡'
  menu.dataset.uiModalMenu = ''
  decorateButton(menu, { icon: true })
  menu.setAttribute('aria-label', uiText('Menu', 'Menu'))
  menu.addEventListener('click', () => {
    if (menu.isConnected)
      chrome.querySelector<HTMLElement>('#game-menu-toggle')?.click()
  })
  const resources = createMaterialElement('div')
  resources.classList.add('ui-purchase-resources')
  bar.append(menu, resources)

  return { bar, resources }
}

function findRailHeader(app: HTMLElement, chrome: Element): HTMLElement | null {
  const { sheet, mode } = app.dataset
  if (!isShown(chrome) || sheet || mode === 'map' || mode === 'battle')
    return null

  const headers = app.querySelectorAll<HTMLElement>(
    '.ui-rail-header,.hero-card-head',
  )

  return [...headers].filter(isShown).at(-1) ?? null
}

function followSource(record: RailRecord, source: HTMLButtonElement | null) {
  const { source: previous, sourceTabIndex } = record
  if (previous === source) return

  if (previous) {
    previous.removeAttribute('data-ui-rail-exit')
    if (sourceTabIndex === null) previous.removeAttribute('tabindex')
    else previous.setAttribute('tabindex', sourceTabIndex)
  }

  record.source = source
  record.sourceTabIndex = source?.getAttribute('tabindex') ?? null
}

function followHeader(record: RailRecord, header: HTMLElement | null) {
  if (record.header === header) return

  record.header?.classList.remove('ui-rail-title')
  record.header = header
}

function mountClose(record: RailRecord, active: boolean) {
  if (!active) {
    record.close?.remove()
    record.close = null
  } else if (!record.close?.isConnected) record.close = createRailClose(record)
}

function releaseBar(record: RailRecord) {
  record.resourceObserver?.disconnect()
  record.resourceObserver = null
  record.watchedResources = null
  record.calendar = disposeRecruitCalendar(record.calendar)
  if (record.modal) {
    disposeAvailableResources(record.modal.resources)
  }
}

function useModalBar(record: RailRecord, chrome: Element): ModalBar {
  const { modal } = record
  if (modal?.bar.isConnected && modal.bar.contains(modal.resources))
    return modal

  releaseBar(record)
  const created = createModalBar(chrome)
  record.modal = created

  return created
}

function mirrorResources(
  record: RailRecord,
  { resources }: ModalBar,
  source: Element | null,
) {
  if (record.watchedResources !== source) {
    record.resourceObserver?.disconnect()
    record.watchedResources = source
    if (source) {
      const observer = new MutationObserver(() =>
        renderAvailableResources(resources, source),
      )
      record.resourceObserver = observer
      observer.observe(source, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['aria-label'],
      })
    }
  }

  if (source) renderAvailableResources(resources, source)
}

function showInDialog(
  record: RailRecord,
  chrome: Element,
  paper: Element,
  active: boolean,
) {
  const modal = useModalBar(record, chrome)
  const { bar } = modal
  bar.dataset.uiPortrait = 'false'
  for (const other of paper.querySelectorAll(':scope>.ui-modal-rail-chrome'))
    if (other !== bar) other.remove()

  if (bar.parentElement !== paper) paper.append(bar)

  if (record.close && record.close.parentElement !== bar)
    bar.append(record.close)

  mirrorResources(record, modal, chrome.querySelector('.mobile-resources'))
  const calendar = chrome.querySelector<HTMLElement>('.mobile-calendar')
  const days = active ? NaN : Number(calendar?.dataset.recruitDays)
  record.calendar = renderRecruitCalendar(bar, record.calendar, days)
  if (record.calendar) record.calendar.dataset.uiRailCalendar = ''
}

function showInKingdom(record: RailRecord, chrome: Element) {
  if (record.close && record.close.parentElement !== chrome)
    chrome.append(record.close)

  if (!record.modal) return

  releaseBar(record)
  record.modal.bar.remove()
  record.modal = null
}

function replaceExit({ source, header, close }: RailRecord) {
  if (!source || !close) return

  source.setAttribute('data-ui-rail-exit', '')
  source.tabIndex = -1
  header?.classList.add('ui-rail-title')
  if (close.disabled !== source.disabled) close.disabled = source.disabled

  close.setAttribute('aria-label', uiText('Close', 'Fermer'))
}

export function useRailChrome(app: HTMLElement): void {
  const chrome = app.querySelector(':scope>.mobile-top')
  if (!chrome) {
    const known = records.get(app)
    if (known) releaseBar(known)

    return
  }

  const landscape = app.clientWidth > app.clientHeight
  const header = landscape ? findRailHeader(app, chrome) : null
  const source = header?.querySelector<HTMLButtonElement>(closeSelector) ?? null
  const record = recordOf(app)
  followSource(record, source)
  followHeader(record, header)
  app.dataset.uiRailChrome = String(!!source)
  mountClose(record, !!source)
  const paper = header?.closest('.MuiDialog-paper')
  if (paper) showInDialog(record, chrome, paper, !!source)
  else showInKingdom(record, chrome)

  replaceExit(record)
}
