import { mountMaterialFixture } from './native-material-fixtures.mts'
import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'

import type { InputHTMLAttributes, ReactElement } from 'react'

const sliderBridge: {
  change: ((event: Event, value: number) => void) | undefined
} = vi.hoisted(() => ({ change: undefined }))

vi.mock('@mui/material/Slider', async () => {
  const { createElement } = await import('react')

  function CallbackSlider({
    slotProps,
    onChange,
    value,
  }: {
    slotProps: { input: InputHTMLAttributes<HTMLInputElement> }
    onChange: NonNullable<typeof sliderBridge.change>
    value: number
  }): ReactElement {
    sliderBridge.change = onChange

    return createElement('input', {
      ...slotProps.input,
      type: 'range',
      defaultValue: value,
    })
  }

  return { default: CallbackSlider }
})

const nativeField: () => HTMLElement | undefined = () =>
  screen
    .getAllByRole('slider', { hidden: true })
    .find((field) => field.id === 'volume')

afterEach(() => {
  for (const host of document.body.children) disposeMaterialRoot(host)

  document.body.replaceChildren()
  sliderBridge.change = undefined
})

it('ignores a delayed slider callback after the native field was replaced', () => {
  const host = document.createElement('main')

  document.body.append(host)
  mountMaterialFixture(host, '<input type="range" id="volume" value="30">')

  const previous = nativeField()
  const previousInput = vi.fn()
  const previousChange = vi.fn()

  if (!(previous instanceof HTMLInputElement)) {
    throw new Error('Missing initial volume slider')
  }

  previous.addEventListener('input', previousInput)
  previous.addEventListener('change', previousChange)

  const delayedChange = sliderBridge.change

  if (delayedChange === undefined) {
    throw new Error('Missing initial slider handler')
  }

  delayedChange(new Event('input'), 40)

  expect(previous.value).toBe('40')
  expect(previousInput).toHaveBeenCalledOnce()
  expect(previousChange).toHaveBeenCalledOnce()

  mountMaterialFixture(host, '<input type="range" id="volume" value="50">')

  const current = nativeField()
  const currentInput = vi.fn()
  const currentChange = vi.fn()

  if (!(current instanceof HTMLInputElement)) {
    throw new Error('Missing replacement volume slider')
  }

  current.addEventListener('input', currentInput)
  current.addEventListener('change', currentChange)

  expect(previous.isConnected).toBe(false)

  delayedChange(new Event('input'), 70)

  expect(previous.value).toBe('40')
  expect(previousInput).toHaveBeenCalledOnce()
  expect(previousChange).toHaveBeenCalledOnce()
  expect(current.value).toBe('50')
  expect(currentInput).not.toHaveBeenCalled()
  expect(currentChange).not.toHaveBeenCalled()

  if (sliderBridge.change === undefined) {
    throw new Error('Missing replacement slider handler')
  }

  sliderBridge.change(new Event('input'), 60)

  expect(current.value).toBe('60')
  expect(currentInput).toHaveBeenCalledOnce()
  expect(currentChange).toHaveBeenCalledOnce()
})
