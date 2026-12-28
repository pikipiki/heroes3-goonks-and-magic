import { useState } from 'react'
import { useRef } from 'react'
import { useCallback } from 'react'
import { useLayoutEffect } from 'react'
import { flushSync } from 'react-dom'
import { Tooltip } from '../../components/material/components.mjs'
import { nativeElement } from './native-element.mjs'

import type { ReactElement } from 'react'
import type { NativeButtonProps } from './runtime.types.mjs'

const MUI_CLASS_PREFIX = /^(?:Mui|css-)/u

function adapterClasses(value: unknown): string {
  const classNames = String(value || '').split(/\s+/)
  const nativeClasses = classNames.filter(
    (name) => name && !MUI_CLASS_PREFIX.test(name),
  )
  const uniqueClasses = [...new Set(nativeClasses)]

  return uniqueClasses.join(' ')
}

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
  const elementRef = useCallback((node: HTMLButtonElement | null) => {
    nodeRef.current = node
    if (!node) {
      return
    }

    const buttonNode = node

    function readClassName(): string {
      return buttonNode.getAttribute('class') || ''
    }

    function changeClassName(value: unknown): void {
      const next = adapterClasses(value)
      if (next === current.current) {
        return
      }

      current.current = next
      flushSync(() => setClasses(next))
    }

    Object.defineProperty(node, 'className', {
      configurable: true,
      get: readClassName,
      set: changeClassName,
    })
  }, [])
  useLayoutEffect(() => {
    const next = adapterClasses(attributes.className)
    if (next !== base.current) {
      const previous = new Set(base.current.split(' ')),
        extras = current.current
          .split(' ')
          .filter((value) => value && !previous.has(value))
      base.current = next
      const combined = adapterClasses(next + ' ' + extras.join(' '))
      current.current = combined
      setClasses(combined)
    }
  }, [attributes.className])
  useLayoutEffect(() => {
    if (nodeRef.current) {
      nodeRef.current.disabled = Boolean(disabled)
      nodeRef.current.classList.toggle('Mui-disabled', Boolean(disabled))
    }
  }, [disabled])
  const button = nativeElement(
    Component,
    {
      'aria-describedby': undefined,
      ...attributes,
      className: classes,
      ref: elementRef,
    },
    ...children,
  )

  return tooltip
    ? nativeElement(Tooltip, { title: tooltip, describeChild: true }, button)
    : button
}
