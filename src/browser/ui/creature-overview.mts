type OverviewLayout = () => void

const layouts = new WeakMap<HTMLElement, OverviewLayout>()

const variants = new Map<string | undefined, string>([
  ['recruit', 'purchase'],
  ['creature', 'inspect'],
])

function placeDescription(
  panel: Element,
  narrative: Element,
  isLandscape: boolean,
  hasUpgrades: boolean,
) {
  const description = panel.querySelector('.creature-description')
  if (!description || description.closest('[data-creature-tab-content]')) return

  const header = panel.querySelector('.creature-view-head')
  const parent = description.parentElement
  if (!isLandscape) {
    if (parent !== narrative) narrative.prepend(description)
  } else if (header && hasUpgrades) {
    if (parent !== header) header.append(description)
  } else if (header && parent !== panel) header.after(description)
}

function placePrice(
  panel: Element,
  narrative: Element,
  isLandscape: boolean,
  hasUpgrades: boolean,
) {
  const price = panel.querySelector('.featured-price')
  if (!price) return

  const wide = hasUpgrades ? panel.querySelector('.creature-view-head') : panel
  const target = isLandscape ? wide : narrative
  if (target && price.parentElement !== target) target.append(price)
}

function arrange(panel: HTMLElement, root: Element | null) {
  if (panel.dataset['uiCreatureOverview'] !== 'inspect') return

  const hasUpgrades = !!panel.querySelector('.creature-upgrades')
  panel.classList.toggle('ui-creature-has-upgrades', hasUpgrades)
  const narrative = panel.querySelector('.creature-narrative')
  if (!narrative) return

  const isLandscape = !!root && root.clientWidth > root.clientHeight
  placeDescription(panel, narrative, isLandscape, hasUpgrades)
  placePrice(panel, narrative, isLandscape, hasUpgrades)
}

function createLayout(panel: HTMLElement): OverviewLayout {
  const root = panel.closest('#mobile-app')

  const layout = () => arrange(panel, root)

  if (root) new ResizeObserver(layout).observe(root)

  layouts.set(panel, layout)

  return layout
}

export function useCreatureOverview(
  panel: HTMLElement,
  { mode }: { readonly mode?: string | undefined },
): void {
  const variant = variants.get(mode)
  panel.classList.toggle('ui-creature-overview', !!variant)
  if (variant !== 'inspect') panel.classList.remove('ui-creature-has-upgrades')

  if (variant) panel.dataset['uiCreatureOverview'] = variant
  else delete panel.dataset['uiCreatureOverview']

  const layout = layouts.get(panel) ?? createLayout(panel)
  layout()
}
