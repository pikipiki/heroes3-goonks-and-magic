import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { useMenuPressAfterOpeningTouch } from '../../src/components/material/SplitButton/SplitButton.mjs'

it('ignores a pointer click that did not start in the menu', () => {
  let press

  function Probe() {
    press = useMenuPressAfterOpeningTouch()

    return null
  }

  const root = createRoot(document.createElement('div'))

  flushSync(() => root.render(createElement(Probe)))

  const isIgnored = (detail) => {
    const stopPropagation = vi.fn()

    press.onClickCapture({ nativeEvent: { detail }, stopPropagation })

    return stopPropagation.mock.calls.length === 1
  }

  expect(isIgnored(1)).toBe(true)

  press.onPointerDownCapture()

  expect(isIgnored(1)).toBe(false)
  expect(isIgnored(1)).toBe(true)
  expect(isIgnored(0)).toBe(false)

  root.unmount()
})
