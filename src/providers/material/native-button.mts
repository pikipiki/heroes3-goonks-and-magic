import { useState } from 'react'
import { useRef } from 'react'
import { useCallback } from 'react'
import { useLayoutEffect } from 'react'
import { flushSync } from 'react-dom'
import Tooltip from '@mui/material/Tooltip'
import { nativeElement } from './native-element.mjs'

import type { ReactElement } from 'react'
import type { NativeButtonProps } from './runtime.types.mjs'

const adapterClasses = (value: unknown): string =>
  [
    ...new Set(
      String(value || '')
        .split(/\s+/)
        .filter(
          (name) => name && !name.startsWith('Mui') && !name.startsWith('css-'),
        ),
    ),
  ].join(' ')

export function NativeButton({
  component: Component,
  props: { disabled, ...attributes },
  children,
  tooltip,
}: NativeButtonProps): ReactElement {
  const [classes, setClasses] = useState(adapterClasses(attributes.className)),
    current = useRef(classes),
    nodeRef = useRef<HTMLButtonElement>(null),
    base = useRef(adapterClasses(attributes.className))
  const ref = useCallback((node: HTMLButtonElement | null) => {
    nodeRef.current = node
    if (!node) return
    Object.defineProperty(node, 'className', {
      configurable: true,
      get: () => node.getAttribute('class') || '',
      set: (value: unknown) => {
        const next = adapterClasses(value)
        if (next === current.current) return
        current.current = next
        flushSync(() => setClasses(next))
      },
    })
  }, [])
  useLayoutEffect(() => {
    const next = adapterClasses(attributes.className)
    if (next !== base.current) {
      const old = new Set(base.current.split(' ')),
        extras = current.current
          .split(' ')
          .filter((value) => value && !old.has(value))
      base.current = next
      const combined = adapterClasses(next + ' ' + extras.join(' '))
      current.current = combined
      setClasses(combined)
    }
  }, [attributes.className])
  useLayoutEffect(() => {
    if (nodeRef.current) {
      nodeRef.current.disabled = !!disabled
      nodeRef.current.classList.toggle('Mui-disabled', !!disabled)
    }
  }, [disabled])
  const button = nativeElement(
    Component,
    { 'aria-describedby': undefined, ...attributes, className: classes, ref },
    ...children,
  )
  return tooltip
    ? nativeElement(Tooltip, { title: tooltip, describeChild: true }, button)
    : button
}
