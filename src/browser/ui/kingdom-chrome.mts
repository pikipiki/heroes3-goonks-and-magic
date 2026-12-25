import { required } from '../required-value.mjs'
import { useRailChrome } from './rail-chrome.mjs'
import { usePurchaseContext } from './purchase-context.mjs'
import { useHeroSummary } from './hero-summary.mjs'

const observedRoots = new WeakSet<HTMLElement>()
const heightToken = '--ui-kingdom-chrome-height'

const isShortLandscape = ({ clientWidth, clientHeight }: HTMLElement) =>
  clientWidth > clientHeight && clientHeight < 600

function followSize(root: HTMLElement) {
  if (observedRoots.has(root)) return

  observedRoots.add(root)
  new ResizeObserver(() => useKingdomChrome(root)).observe(root)
}

function shareChromeHeight(root: HTMLElement, header: Element) {
  const height = Math.ceil(header.getBoundingClientRect().height)
  if (height && root.style.getPropertyValue(heightToken) !== height + 'px')
    root.style.setProperty(heightToken, height + 'px')
}

export function useKingdomChrome(root: HTMLElement): void {
  followSize(root)
  const kingdom = root.querySelector('.mobile-top')
  usePurchaseContext(root)
  useRailChrome(root)
  const hero = root.querySelector('.hero-equipment-page:not([hidden])')
  if (hero) useHeroSummary(hero, hero.querySelector('.hero-card-head'))

  const header = required(kingdom, 'kingdom header')
  shareChromeHeight(root, header)
  const { mode } = root.dataset
  const mapRail = mode === 'map' && isShortLandscape(root)
  const townRail = mode === 'town' && isShortLandscape(root)
  root.dataset.uiMapRail = String(mapRail)
  root.dataset.uiTownRail = String(townRail)
  const calendar = root.querySelector('.mobile-calendar')
  const calendarParent = mapRail || townRail ? root : header
  calendar?.classList.toggle('ui-rail-calendar', mapRail || townRail)
  if (calendar && calendar.parentElement !== calendarParent)
    calendarParent.append(calendar)
}
