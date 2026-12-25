import { afterEach, expect, it, vi } from 'vitest'
import { createPanelSwap } from '../../generated/web/panel-swap.mjs'

const doubles = vi.hoisted(() => {
  const boundary = { update: vi.fn() }

  function useModalBoundary(
    panel: HTMLElement,
  ): { readonly update: () => void } | undefined {
    return panel.isConnected ? boundary : undefined
  }

  return { ...boundary, useModalBoundary }
})

vi.mock('../../generated/web/ui/modal-boundary.mjs', () => ({
  useModalBoundary: doubles.useModalBoundary,
}))

const INSTANT = { transitionDuration: 0 }
const FADED = { transitionDuration: undefined }

afterEach(() => {
  vi.clearAllMocks()
  document.body.replaceChildren()
})

function mountPanels(): HTMLElement[] {
  const panels = ['hall', 'creature'].map(() =>
    document.createElement('section'),
  )

  document.body.append(...panels)

  return panels
}

it('replaces one window by the other without a fade', () => {
  const swap = createPanelSwap(mountPanels())

  swap(true)

  expect(doubles.update).not.toHaveBeenCalled()

  swap(true)

  expect(doubles.update.mock.calls).toEqual([[INSTANT], [INSTANT]])

  swap(true)

  expect(doubles.update).toHaveBeenCalledTimes(2)
})

it('fades again once both windows are closed', () => {
  const swap = createPanelSwap(mountPanels())

  swap(true)
  swap(true)
  doubles.update.mockClear()
  swap(false)

  expect(doubles.update.mock.calls).toEqual([[FADED], [FADED]])

  swap(true)

  expect(doubles.update).toHaveBeenCalledTimes(2)
})

it('ignores a panel that is not a window', () => {
  const swap = createPanelSwap([document.createElement('section')])

  swap(true)
  swap(true)

  expect(doubles.update).not.toHaveBeenCalled()
})
