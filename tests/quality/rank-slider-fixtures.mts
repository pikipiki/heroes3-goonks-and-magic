import { waitFor, within } from 'storybook/test'
import { pressSliderKey } from './browser-signal-fixtures.mjs'

export function rankCells(area: HTMLElement): (string | null)[] {
  const definitions = within(area).queryAllByRole('definition')
  const values = definitions.filter(
    (cell) => within(cell).queryByRole('progressbar') === null,
  )

  return values.map((cell) => cell.textContent)
}

async function stepTo(
  slider: HTMLInputElement,
  rank: number,
  key: string,
): Promise<void> {
  pressSliderKey(slider, key)
  await waitFor(() => {
    if (Number(slider.value) !== rank)
      throw new Error(`The slider did not reach rank ${rank}`)
  })
}

export async function slideTo(
  slider: HTMLInputElement,
  target: number,
): Promise<void> {
  const direction = Math.sign(target - Number(slider.value))
  const key = direction > 0 ? 'ArrowRight' : 'ArrowLeft'
  while (Number(slider.value) !== target)
    await stepTo(slider, Number(slider.value) + direction, key)
}
