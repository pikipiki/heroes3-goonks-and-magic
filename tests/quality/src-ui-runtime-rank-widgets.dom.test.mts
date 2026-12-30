import { mountMaterialFixture } from './native-material-fixtures.mts'
import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'
import { statComparisonMarkup } from '../../web/ui/data-display.mjs'

import { required } from '../../src/browser/required-value.mts'

declare const globalThis: { IS_REACT_ACT_ENVIRONMENT?: boolean }

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
  delete globalThis.IS_REACT_ACT_ENVIRONMENT

  for (const element of [...document.body.children]) {
    disposeMaterialRoot(element, false)
    element.remove()
  }
})

function mountMarkup(markup: string): HTMLDivElement {
  const host = document.createElement('div')

  document.body.append(host)
  mountMaterialFixture(host, markup)

  return host
}

it('labels every slider step only when the step is finite', () => {
  mountMarkup(
    `<input type="range" min="0" max="4" step="2" value="2" data-marks="labels" aria-label="Rank">
    <input type="range" min="0" max="4" step="any" value="2" data-marks="labels" aria-label="Free">
    <input type="range" min="0" max="4" step="1" value="2" data-marks="" aria-label="Dots">`,
  )

  const track = (name: string) =>
    screen
      .getByRole('slider', { name })
      .closest<HTMLElement>('.ui-native-slider')

  const labels = (name: string) =>
    within(required(track(name), 'slider track'))
      .queryAllByText(/^\d$/u)
      .map((mark) => mark.textContent)

  const marks = (name: string) =>
    [...required(track(name), 'slider track').children].filter((child) =>
      child.classList.contains('MuiSlider-mark'),
    )

  expect(labels('Rank')).toEqual(['0', '2', '4'])
  expect(labels('Free')).toEqual([])
  expect(marks('Dots')).toHaveLength(5)
  expect(labels('Dots')).toEqual([])
})

it('draws a buffer gauge and colours toned chips', () => {
  mountMarkup(
    `<progress value="20" data-buffer="60" max="100" aria-label="Gain"></progress>
    <progress data-buffer="60" max="100" aria-label="Busy"></progress>
    <span data-ui-chip data-ui-tone="success">Up</span>
    <span data-ui-chip data-ui-tone="error">Down</span>
    <span data-ui-chip data-ui-tone="info">Same</span>`,
  )

  const gain = screen.getByRole('progressbar', { name: 'Gain' })
  const busy = screen.getByRole('progressbar', { name: 'Busy' })

  expect(gain.className).toContain('MuiLinearProgress-buffer')
  expect(gain.getAttribute('aria-valuenow')).toBe('20')

  if (!(gain.lastElementChild instanceof HTMLElement)) {
    throw new Error('Missing gauge bar')
  }

  expect(gain.lastElementChild.style.transform).toBe('translateX(-40%)')
  expect(busy.className).toContain('MuiLinearProgress-indeterminate')

  const tone = (name: string) =>
    required(
      required(
        screen.getByText(name).closest('.MuiChip-root'),
        'stat chip',
      ).className.match(/MuiChip-color(?!Primary)\w+/u),
      'chip colour',
    )[0]

  expect(['Up', 'Down', 'Same'].map(tone)).toEqual([
    'MuiChip-colorSuccess',
    'MuiChip-colorError',
    'MuiChip-colorDefault',
  ])
})

it('leaves out the gain chip and gauge of a plain comparison row', () => {
  mountMarkup(
    statComparisonMarkup({ rows: [{ name: 'Speed', short: 'SPD', value: 6 }] }),
  )

  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.getByRole('definition').textContent).toBe('6')
})
