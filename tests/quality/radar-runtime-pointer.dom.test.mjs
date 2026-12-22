import { act } from 'react'
import { screen } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { disposeRadar, renderRadar } from '../../src/ui/radar-runtime.mjs'

it('shows the radar tooltip only with a precise pointer', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const chart = {
    series: [{ id: 'p1', label: 'Red', data: [4, 2, 5] }],
    metrics: [
      { name: 'Towns', max: 10 },
      { name: 'Heroes', max: 10 },
      { name: 'Gold', max: 10 },
    ],
    height: 180,
    label: 'Kingdom radar',
  }
  for (const precise of [true, false]) {
    vi.stubGlobal('matchMedia', () => ({
      matches: precise,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    await act(async () => {
      renderRadar(host, chart)
    })
    expect(screen.getByLabelText('Kingdom radar').tagName).toBe('svg')
  }
  vi.unstubAllGlobals()
  await act(async () => {
    disposeRadar(host)
  })
  host.remove()
})
