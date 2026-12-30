import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { disposeRadar, renderRadar } from '../../src/utils/radar-runtime.mts'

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

const nextFrame = () =>
  new Promise((resolve) => {
    requestAnimationFrame(resolve)
  })

async function hoverRadar() {
  const target = screen.getByLabelText('Kingdom radar')

  const over = (clientX: number, clientY: number) => ({
    target,
    coords: { clientX, clientY },
  })

  await userEvent.pointer([over(198, 95), over(200, 100)])
  await nextFrame()
  await nextFrame()
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.head.replaceChildren()
  document.body.replaceChildren()
})

it.each([
  ['shows the hovered metric with a precise pointer', true],
  ['keeps the radar free of tooltips without a precise pointer', false],
])('%s', async (_title, precise) => {
  const layout = document.createElement('style')

  layout.textContent =
    '.sized-radar .MuiChartsSurface-root { width: 400px; height: 180px }'
  document.head.append(layout)

  const host = document.createElement('div')

  host.className = 'sized-radar'
  document.body.append(host)

  const matchMedia = vi.fn((query) => ({
    matches: precise && query === '(any-pointer: fine)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))

  vi.stubGlobal('matchMedia', matchMedia)
  renderRadar(host, chart)
  await vi.waitFor(() =>
    expect(screen.getByLabelText('Kingdom radar').getAttribute('viewBox')).toBe(
      '0 0 400 180',
    ),
  )

  expect(screen.queryByRole('tooltip')).toBeNull()

  await hoverRadar()

  const tooltip = screen.queryByRole('tooltip')

  expect(tooltip !== null).toBe(precise)

  if (precise) {
    if (tooltip === null) {
      throw new Error('Missing tooltip')
    }

    const [row] = within(tooltip).getAllByRole('row')

    if (row === undefined) {
      throw new Error('Missing tooltip row')
    }

    expect(within(tooltip).getByText('Gold')).toBeTruthy()
    expect(row.textContent).toBe('Red5')
  }

  disposeRadar(host)

  expect(host.childNodes).toHaveLength(0)
  expect(screen.queryByRole('tooltip')).toBeNull()
})
