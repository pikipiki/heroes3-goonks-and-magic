import { renderMarkup } from './render.mjs'
import { escapeUI } from './primitives.mjs'

export interface AccordionOptions {
  readonly parent: Element
  readonly className?: string
  readonly markup?: string
  readonly open?: boolean
  readonly existingHost?: HTMLElement | null
}

export function createAccordion({
  parent,
  className = '',
  markup = '',
  open = false,
  existingHost,
}: AccordionOptions): Element | null {
  const host = existingHost ?? document.createElement('div')
  host.className = 'ui-accordion-host'
  host.style.display = 'contents'
  renderMarkup(
    host,
    `<details data-ui-accordion class="${escapeUI(className)}" ${open ? 'open' : ''}>${markup}</details>`,
  )
  if (host.parentElement !== parent) parent.append(host)

  return host.firstElementChild
}
