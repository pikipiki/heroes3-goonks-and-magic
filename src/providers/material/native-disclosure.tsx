import { useId, useState, useRef, useCallback } from 'react'
import { flushSync } from 'react-dom'
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  SvgIcon,
  Box as MuiBox,
} from '../../components/material/components.mjs'
import { propsFor } from '../../utils/rendered-nodes.mts'
import { nativeElement, requireNativeElement } from './native-element.mjs'
import { elements } from './native-nodes.mjs'

import type { ReactElement, SyntheticEvent } from 'react'
import type { NativeAccordionProps } from './runtime.types.mjs'

export function NativeAccordion({
  props,
  summary,
  content,
}: NativeAccordionProps): ReactElement {
  const [expanded, setExpanded] = useState(Boolean(props.open)),
    accordionId = useId(),
    native = useRef<(HTMLElement & { open?: boolean }) | null>(null)

  function update(value: unknown): void {
    const next = Boolean(value)
    if (native.current?.open === next) {
      return
    }

    flushSync(() => setExpanded(next))
    native.current?.dispatchEvent(new Event('toggle'))
  }

  const elementRef = useCallback((node: HTMLElement | null) => {
    native.current = node
    if (node) {
      function readExpanded(): boolean {
        return node?.dataset.expanded === 'true'
      }

      Object.defineProperty(node, 'open', {
        configurable: true,
        get: readExpanded,
        set: update,
      })
    }
  }, [])
  const summaryNode = requireNativeElement(summary)
  const { open, ...attrs } = props

  function changeExpanded(_event: SyntheticEvent, value: boolean): void {
    update(value)
  }

  return nativeElement(
    Accordion,
    {
      ...attrs,
      ref: elementRef,
      expanded,
      'data-ui-accordion': true,
      'data-expanded': String(expanded),
      onChange: changeExpanded,
    },
    nativeElement(
      AccordionSummary,
      {
        ...propsFor(summaryNode),
        id: summaryNode.id || accordionId + '-summary',
        'aria-controls': accordionId + '-content',
        'data-ui-accordion-summary': true,
        'data-mui-component': 'AccordionSummary',
        expandIcon: nativeElement(
          SvgIcon,
          { 'aria-hidden': true },
          nativeElement('path', {
            d: 'M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z',
          }),
        ),
      },
      nativeElement(
        MuiBox,
        { component: 'span', 'data-ui-accordion-label': true },
        ...elements(summaryNode.childNodes),
      ),
    ),
    nativeElement(
      AccordionDetails,
      { 'data-ui-accordion-content': true },
      ...elements(content),
    ),
  )
}
