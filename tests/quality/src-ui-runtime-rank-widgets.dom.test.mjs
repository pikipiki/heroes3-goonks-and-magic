import { afterEach, beforeEach, expect, it } from 'vitest'
import { disposeMaterialRoot, renderMarkup } from '../../src/ui/runtime.mjs'
import { statComparisonMarkup } from '../../web/ui/data-display.mjs'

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

function mountMarkup(markup) {
  const host = document.createElement('div')
  document.body.append(host)
  renderMarkup(host, markup)
  return host
}

it('labels every slider step only when the step is finite', () => {
  const host = mountMarkup(
    `<input type="range" min="0" max="4" step="2" value="2" data-marks="labels" aria-label="Rank">
    <input type="range" min="0" max="4" step="any" value="2" data-marks="labels" aria-label="Free">
    <input type="range" min="0" max="4" step="1" value="2" data-marks="" aria-label="Dots">`,
  )
  const [labelled, free, dotted] = host.querySelectorAll('.ui-native-slider')
  expect(
    [...labelled.querySelectorAll('.MuiSlider-markLabel')].map(
      (mark) => mark.textContent,
    ),
  ).toEqual(['0', '2', '4'])
  expect(free.querySelectorAll('.MuiSlider-markLabel')).toHaveLength(0)
  expect(dotted.querySelectorAll('.MuiSlider-mark')).toHaveLength(5)
  expect(dotted.querySelectorAll('.MuiSlider-markLabel')).toHaveLength(0)
})

it('draws a buffer gauge and colours toned chips', () => {
  const host = mountMarkup(
    `<progress value="20" data-buffer="60" max="100" aria-label="Gain"></progress>
    <progress data-buffer="60" max="100" aria-label="Busy"></progress>
    <span data-ui-chip data-ui-tone="success">Up</span>
    <span data-ui-chip data-ui-tone="error">Down</span>
    <span data-ui-chip data-ui-tone="info">Same</span>`,
  )
  const [gain, busy] = host.querySelectorAll('[role="progressbar"]')
  expect(gain.className).toContain('MuiLinearProgress-buffer')
  expect(gain.querySelector('.MuiLinearProgress-bar2').style.transform).toBe(
    'translateX(-40%)',
  )
  expect(busy.className).toContain('MuiLinearProgress-indeterminate')
  const chips = [...host.querySelectorAll('.MuiChip-root')]
  expect(chips[0].className).toContain('MuiChip-colorSuccess')
  expect(chips[1].className).toContain('MuiChip-colorError')
  expect(chips[2].className).toContain('MuiChip-colorDefault')
})

it('leaves out the gain chip and gauge of a plain comparison row', () => {
  const template = document.createElement('template')
  template.innerHTML = statComparisonMarkup({
    rows: [{ name: 'Speed', short: 'SPD', value: 6 }],
  })
  expect(template.content.querySelector('[data-ui-chip]')).toBeNull()
  expect(template.content.querySelector('progress')).toBeNull()
  expect(template.content.querySelector('dd').textContent).toBe('6')
})
