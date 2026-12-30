import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { useMenuPressAfterOpeningTouch } from '../../src/components/material/SplitButton/SplitButton.js'

it('ignores a pointer click that did not start in the menu', () => {
  let press: ReturnType<typeof useMenuPressAfterOpeningTouch> | undefined

  function Probe(): null {
    press = useMenuPressAfterOpeningTouch()

    return null
  }

  const root = createRoot(document.createElement('div'))

  flushSync(() => root.render(createElement(Probe)))

  const isIgnored: (detail: number) => boolean = (detail) => {
    if (press === undefined) {
      throw new Error('Missing mounted menu handlers')
    }

    const stopPropagation = vi.fn()

    press.onClickCapture({ nativeEvent: { detail }, stopPropagation })

    return stopPropagation.mock.calls.length === 1
  }

  expect(isIgnored(1)).toBe(true)

  if (press === undefined) {
    throw new Error('Missing mounted menu handlers')
  }

  press.onPointerDownCapture()

  expect(isIgnored(1)).toBe(false)
  expect(isIgnored(1)).toBe(true)
  expect(isIgnored(0)).toBe(false)

  root.unmount()
})
