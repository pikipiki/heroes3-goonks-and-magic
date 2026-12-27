import { getLanguage } from '../locale-state.mjs'
import { required } from '../required-value.mjs'
import {
  createMaterialElement,
  disposeMaterialRoot,
  readMessage,
  showPurchaseRecruitCalendar,
  showPurchaseResources,
} from './mui-runtime.mjs'
import { uiText } from './primitives.mjs'
const records = new WeakMap()
const watchedStrips = new WeakMap()
const drawnStrips = new WeakMap()
const drawnCalendars = new WeakMap()
const headerSelector =
  '.mobile-sheet:not([hidden])>.sheet-head,.progression-page:not([hidden]):not(.troop-equipment-page):not(:has(.troop-action-unit))>header'
const otherModes = ['map', 'battle', 'menu', 'lobby', 'campaign']
const narrowestTitledHeader = 240
const closeButtonReserve = 64
let titleMeasure
const isLandscape = ({ clientWidth, clientHeight }) =>
  clientWidth > clientHeight
const measureTitles = () =>
  required(document.createElement('canvas').getContext('2d'), 'title measure')
function compactPurchaseTitle(root, header) {
  if (!isLandscape(root) || header.clientWidth < narrowestTitledHeader)
    return false
  const title = header.querySelector(':scope>h2,:scope>.ui-heading h2')
  if (!title) return false
  const subtitle = header.querySelector(':scope>.ui-heading p')
  if (subtitle?.textContent.trim()) return false
  titleMeasure ??= measureTitles()
  titleMeasure.font = getComputedStyle(title).font
  const { width } = titleMeasure.measureText(title.textContent.trim())
  return width <= header.clientWidth - closeButtonReserve
}
function clearPurchaseHeader(header) {
  if (!header) return
  header.classList.remove('ui-purchase-header')
  delete header.dataset['purchaseCompactTitle']
}
function followStrip(root, source) {
  const watched = watchedStrips.get(root)
  if (watched?.source === source) return
  watched?.observer.disconnect()
  watchedStrips.delete(root)
  if (!source) return
  const observer = new MutationObserver(() => usePurchaseContext(root))
  observer.observe(source, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['hidden', 'aria-label'],
  })
  watchedStrips.set(root, { source, observer })
}
function isPurchaseScreen(root) {
  const { sheet, mode = '' } = root.dataset
  return isLandscape(root) && (!!sheet || !otherModes.includes(mode))
}
function isActiveHeader(header) {
  if (header.closest('[hidden],[inert]')) return false
  const concealed = header.closest('[aria-hidden="true"]')
  if (concealed) {
    const dialog = header.closest('.MuiDialog-root')
    if (!dialog || dialog.contains(concealed)) return false
  }
  return (
    getComputedStyle(header).visibility !== 'hidden' &&
    header.getBoundingClientRect().height > 0
  )
}
const findPurchaseHeader = (root) =>
  [...root.querySelectorAll(headerSelector)].filter(isActiveHeader).at(-1)
function releasePurchase(root) {
  const record = records.get(root)
  if (!record) return
  disposeAvailableResources(record.host)
  record.host.remove()
  disposeRecruitCalendar(record.calendarHost)
  clearPurchaseHeader(record.header)
  records.delete(root)
}
function openPurchase(root) {
  const known = records.get(root)
  if (known) return known
  const host = createMaterialElement('div')
  host.classList.add('ui-purchase-resources')
  host.setAttribute('role', 'list')
  const record = { host, calendarHost: null, header: null }
  records.set(root, record)
  return record
}
function mountResources(record, header) {
  if (record.header !== header) {
    clearPurchaseHeader(record.header)
    record.header = header
  }
  if (!header.classList.contains('ui-purchase-header'))
    header.classList.add('ui-purchase-header')
  if (record.host.parentElement !== header) header.append(record.host)
}
function describeHeader(root, record, header) {
  const screen = required(header.parentElement, 'purchase screen')
  const provider = screen.querySelector('[data-ui-header-calendar]')
  const calendar = root.querySelector('.mobile-calendar')
  const days = provider?.dataset['days'] ?? calendar?.dataset['recruitDays']
  const compact = String(
    !!provider?.hasAttribute('data-compact-title') ||
      compactPurchaseTitle(root, header),
  )
  if (header.dataset['purchaseCompactTitle'] !== compact)
    header.dataset['purchaseCompactTitle'] = compact
  record.calendarHost = renderRecruitCalendar(
    header,
    record.calendarHost,
    Number(days),
  )
}
export function usePurchaseContext(root) {
  const source = root.querySelector(':scope>.mobile-top>.mobile-resources')
  followStrip(root, source)
  const strip = source && !source.hidden ? source : null
  const purchase = strip !== null && isPurchaseScreen(root)
  if (root.dataset['uiPurchase'] !== String(purchase))
    root.dataset['uiPurchase'] = String(purchase)
  const header = purchase ? findPurchaseHeader(root) : undefined
  if (!strip || !header) {
    releasePurchase(root)
    return purchase
  }
  const record = openPurchase(root)
  mountResources(record, header)
  renderAvailableResources(record.host, strip)
  describeHeader(root, record, header)
  return purchase
}
function readResource(resource) {
  const image = resource.querySelector('img')
  const quantity = resource.querySelector('.resource-quantity')
  const iconSource = image && !image.hidden ? image.src : undefined
  const resourceKey = resource.getAttribute('data-resource') ?? ''
  const resourceLabel = resource.getAttribute('aria-label') ?? ''
  const quantityLabel = quantity?.textContent || '0'
  return { resourceKey, resourceLabel, quantityLabel, iconSource }
}
export function renderAvailableResources(host, source) {
  host.setAttribute('role', 'list')
  host.setAttribute(
    'aria-label',
    uiText('Available resources', 'Ressources disponibles'),
  )
  const resources = Array.from(source.children, readResource)
  const signature = JSON.stringify(resources)
  if (drawnStrips.get(host) === signature && host.childElementCount) {
    return
  }
  showPurchaseResources(host, resources)
  drawnStrips.set(host, signature)
}
export function disposeAvailableResources(host) {
  drawnStrips.delete(host)
  disposeMaterialRoot(host, false)
}
export function renderRecruitCalendar(parent, host, days) {
  if (!Number.isInteger(days) || days <= 0) return disposeRecruitCalendar(host)
  const calendar = host ?? createMaterialElement('div')
  calendar.classList.add('ui-header-calendar')
  const recruitsLabel = readMessage('recruitment.recruits', getLanguage())
  const suffix = uiText('d', ' j')
  const daysLabel = `${days}${suffix}`
  const signature = JSON.stringify([recruitsLabel, daysLabel])
  if (drawnCalendars.get(calendar) !== signature) {
    showPurchaseRecruitCalendar(calendar, { recruitsLabel, daysLabel })
    drawnCalendars.set(calendar, signature)
  }
  if (calendar.parentElement !== parent) parent.append(calendar)
  return calendar
}
export function disposeRecruitCalendar(host) {
  if (host) {
    disposeMaterialRoot(host, false)
    host.remove()
  }
  return null
}
