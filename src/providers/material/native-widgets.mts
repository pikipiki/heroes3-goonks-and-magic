import Rating from '@mui/material/Rating'
import Chip from '@mui/material/Chip'
import RadioGroup from '@mui/material/RadioGroup'
import { Table } from '@mui/material'
import { TableHead } from '@mui/material'
import { TableBody } from '@mui/material'
import { TableRow } from '@mui/material'
import { TableCell } from '@mui/material'
import { nativeElement } from './native-element.mjs'
import { elements } from './native-nodes.mjs'

import type { ReactElement } from 'react'
import type { ReactNodeProps } from '../../utils/rendered-nodes.types.mjs'
import type { NativeDomElement } from './runtime.types.mjs'

export function widgetElement(
  node: NativeDomElement,
  props: ReactNodeProps,
): ReactElement | undefined {
  if (node.hasAttribute('data-ui-rating')) {
    const max = Math.max(1, Math.min(10, Number(node.dataset.max) || 5)),
      value = Math.max(0, Math.min(max, Number(node.dataset.value) || 0))
    return nativeElement(Rating, {
      ...props,
      value,
      max,
      readOnly: true,
      size: 'small',
      icon: nativeElement('span', { 'aria-hidden': true }, '◆'),
      emptyIcon: nativeElement('span', { 'aria-hidden': true }, '◇'),
    })
  }
  if (node.hasAttribute('data-ui-chip'))
    return nativeElement(Chip, {
      ...props,
      label: node.textContent,
      size: 'small',
      variant: 'outlined',
      color: ['success', 'error'].includes(node.dataset.uiTone ?? '')
        ? node.dataset.uiTone
        : 'default',
    })
  if (node.hasAttribute('data-ui-radio-group'))
    return nativeElement(
      RadioGroup,
      { ...props, component: node.localName },
      ...elements(node.childNodes),
    )
  if (node.tagName === 'TABLE')
    return nativeElement(
      Table,
      { ...props, size: 'small' },
      ...elements(node.childNodes),
    )
  if (node.tagName === 'THEAD')
    return nativeElement(TableHead, props, ...elements(node.childNodes))
  if (node.tagName === 'TBODY')
    return nativeElement(TableBody, props, ...elements(node.childNodes))
  if (node.tagName === 'TR')
    return nativeElement(TableRow, props, ...elements(node.childNodes))
  if (['TD', 'TH'].includes(node.tagName))
    return nativeElement(
      TableCell,
      { ...props, component: node.localName },
      ...elements(node.childNodes),
    )
}
