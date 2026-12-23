import { waitFor, within } from 'storybook/test'
import { pressSliderKey } from './browser-signal-fixtures.mjs'

export function rankCells(area) {
  return within(area)
    .queryAllByRole('definition')
    .map((cell) => cell.textContent)
}

async function stepTo(slider, rank, key) {
  pressSliderKey(slider, key)
  await waitFor(() => {
    if (Number(slider.value) !== rank)
      throw new Error(`The slider did not reach rank ${rank}`)
  })
}

export async function slideTo(slider, target) {
  const direction = Math.sign(target - Number(slider.value))
  const key = direction > 0 ? 'ArrowRight' : 'ArrowLeft'
  while (Number(slider.value) !== target)
    await stepTo(slider, Number(slider.value) + direction, key)
}
