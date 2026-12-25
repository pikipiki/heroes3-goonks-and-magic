import { escapeUI } from './primitives.mjs'

export interface VerticalTab {
  readonly label?: unknown
  readonly html?: string | null
  readonly attributes?: string
  readonly selected?: boolean
}

export interface VerticalTabsOptions {
  readonly className?: string
  readonly label?: string
  readonly items?: readonly VerticalTab[]
  readonly landscapeOnly?: boolean
  readonly indicatorSide?: string
  readonly horizontal?: boolean
}

export function verticalTabsMarkup({
  className = '',
  label = '',
  items = [],
  landscapeOnly = false,
  indicatorSide = 'left',
  horizontal = false,
}: VerticalTabsOptions = {}): string {
  const classes = ['ui-vertical-tabs', className].filter(Boolean).join(' ')
  const verticalAttr = landscapeOnly
    ? 'data-ui-tabs-landscape'
    : 'data-ui-tabs-vertical'
  const modeAttr = horizontal ? '' : verticalAttr
  const buttons = items
    .map(
      (item: VerticalTab) =>
        `<button type="button" ${item.attributes || ''} aria-pressed="${Boolean(item.selected)}">${item.html ?? escapeUI(item.label ?? '')}</button>`,
    )
    .join('')

  return `<nav class="${escapeUI(classes)}" data-ui-tabs ${modeAttr} data-indicator-side="${escapeUI(indicatorSide)}" aria-label="${escapeUI(label)}">${buttons}</nav>`
}
