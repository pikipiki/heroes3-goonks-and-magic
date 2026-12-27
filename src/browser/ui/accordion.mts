import { required } from '../required-value.mjs'
import { renderMaterialNodes } from './mui-runtime.mjs'

import type { AccordionOptions } from './accordion.types.mjs'

export function createAccordion({
  parent,
  summaryText,
  content = [],
  className = '',
  open = false,
  existingHost,
}: AccordionOptions): Element {
  const host = existingHost ?? document.createElement('div')
  host.className = 'ui-accordion-host'
  const details = document.createElement('details')
  details.className = className
  details.open = open
  const summary = document.createElement('summary')
  summary.textContent = summaryText
  details.append(summary, ...content)
  renderMaterialNodes(host, [details])

  if (host.parentElement !== parent) {
    parent.append(host)
  }

  const accordion = required(host.firstElementChild, 'material accordion')

  return accordion
}
