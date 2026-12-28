import { useId, useState, useRef, useCallback } from 'react'
import { flushSync } from 'react-dom'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import SvgIcon from '@mui/material/SvgIcon'
import Box from '@mui/material/Box'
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
  const update = (value: unknown): void => {
    const next = Boolean(value)
    if (native.current?.open === next) return
    flushSync(() => setExpanded(next))
    native.current?.dispatchEvent(new Event('toggle'))
  }
  const ref = useCallback((node: HTMLElement | null) => {
    native.current = node
    if (node)
      Object.defineProperty(node, 'open', {
        configurable: true,
        get: () => node.dataset.expanded === 'true',
        set: update,
      })
  }, [])
  const summaryNode = requireNativeElement(summary)
  const { open, ...attrs } = props
  return nativeElement(
    Accordion,
    {
      ...attrs,
      ref,
      expanded,
      'data-ui-accordion': '',
      'data-expanded': String(expanded),
      onChange: (_event: SyntheticEvent, value: boolean) => update(value),
    },
    nativeElement(
      AccordionSummary,
      {
        ...propsFor(summaryNode),
        id: summaryNode.id || accordionId + '-summary',
        'aria-controls': accordionId + '-content',
        'data-ui-accordion-summary': '',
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
        Box,
        { component: 'span', 'data-ui-accordion-label': '' },
        ...elements(summaryNode.childNodes),
      ),
    ),
    nativeElement(
      AccordionDetails,
      { 'data-ui-accordion-content': '' },
      ...elements(content),
    ),
  )
}
