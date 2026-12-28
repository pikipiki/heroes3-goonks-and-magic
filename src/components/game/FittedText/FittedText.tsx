import { useLayoutEffect, useRef, useState } from 'react'
import { Typography } from '../../../components/material/components.mjs'

import type { ReactElement, RefObject } from 'react'
import type { FittedTextProps } from './FittedText.types'

const DEFAULT_MAX_FONT = 12
const DEFAULT_MIN_FONT = 8

function mountedTypography(
  elementRef: RefObject<HTMLSpanElement | null>,
): HTMLSpanElement {
  const node = elementRef.current
  if (!node) {
    throw new Error('Fitted text requires a mounted typography node')
  }

  return node
}

export function FittedText({
  children,
  maxFont = DEFAULT_MAX_FONT,
  minFont = DEFAULT_MIN_FONT,
  sx: textStyle = false,
  ...props
}: FittedTextProps): ReactElement {
  const elementRef = useRef<HTMLSpanElement>(null)
  const [font, setFont] = useState<number>(maxFont)
  const [width, setWidth] = useState<number>(0)
  useLayoutEffect(() => {
    setFont(maxFont)
    const node = mountedTypography(elementRef)
    let previous = node.clientWidth

    function resize(): void {
      if (node.clientWidth === previous) {
        return
      }

      previous = node.clientWidth
      setFont(maxFont)
      setWidth(previous)
    }

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', resize)

      return () => window.removeEventListener('resize', resize)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(node)

    return () => observer.disconnect()
  }, [children, maxFont])
  useLayoutEffect(() => {
    const node = mountedTypography(elementRef)
    const widthUsed = node.clientWidth
    if (node.scrollWidth > widthUsed + 1 && widthUsed > 0) {
      setFont((current) =>
        Math.max(
          minFont,
          Math.min(current, (current * widthUsed) / node.scrollWidth),
        ),
      )
    }
  }, [children, font, width, minFont])

  return (
    <Typography
      component="span"
      variant="caption"
      ref={elementRef}
      {...props}
      sx={[
        {
          display: 'block',
          width: '100%',
          minWidth: 0,
          whiteSpace: 'normal',
          wordBreak: 'normal',
          hyphens: 'none',
          fontSize: font,
        },
        textStyle,
      ]}
    >
      {children}
    </Typography>
  )
}
