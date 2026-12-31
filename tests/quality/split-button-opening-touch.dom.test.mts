import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { useMenuPressAfterOpeningTouch } from '../../src/components/material/SplitButton/SplitButton.js'

interface PressEventDouble {
  readonly nativeEvent: { readonly detail: number }
  readonly stopPropagation: () => void
}

interface MenuPressDouble {
  onClickCapture(event: PressEventDouble): void
  onPointerDownCapture(event?: unknown): void
}

it('ignores a pointer click that did not start in the menu', (): void => {
  let press: MenuPressDouble | undefined

  function Probe(): null {
    press = useMenuPressAfterOpeningTouch()

    return null
  }

  const root = createRoot(document.createElement('div'))

  flushSync((): void => root.render(createElement(Probe)))

  const isIgnored = (detail: number): boolean => {
    const stopPropagation = vi.fn()

    if (press === undefined) {
      throw new Error('Missing press handler')
    }

    press.onClickCapture({ nativeEvent: { detail }, stopPropagation })

    return stopPropagation.mock.calls.length === 1
  }

  expect(isIgnored(1)).toBe(true)

  if (press === undefined) {
    throw new Error('Missing press handler')
  }

  press.onPointerDownCapture()

  expect(isIgnored(1)).toBe(false)
  expect(isIgnored(1)).toBe(true)
  expect(isIgnored(0)).toBe(false)

  root.unmount()
})
