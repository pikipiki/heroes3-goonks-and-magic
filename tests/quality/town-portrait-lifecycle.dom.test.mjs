import { within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createTownPortrait } from '../../web/town-portrait.mjs'
import {
  FakeImage,
  goonkTown,
  loadAll,
  mountPortrait,
  paintContext,
} from './town-portrait-fixtures.mjs'

let context
beforeEach(() => {
  FakeImage.all = []
  FakeImage.decodeMode = 'resolve'
  vi.stubGlobal('Image', FakeImage)
  context = paintContext()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('remounts the town controls without retaining listeners or replacing the canvas', async () => {
  const user = userEvent.setup()
  const town = goonkTown([
    { id: 1, key: 'goonk:fort', name: 'Fort', built: true },
  ])
  const view = mountPortrait(createTownPortrait, town)
  const draw = (state) => view.portrait.paint(context, 390, 700, state, true)
  draw(town)
  await loadAll()

  let prior
  for (let cycle = 0; cycle < 3; cycle++) {
    draw(town)
    const overlay = within(view.root).getByRole('region', {
      name: 'Bâtiments de la ville',
    })
    expect(overlay).not.toBe(prior)
    prior = overlay
    const fort = within(overlay).getByRole('button', { name: 'Fort' })
    await user.click(fort)
    expect(view.command).toHaveBeenLastCalledWith(39, 1)
    expect(view.command).toHaveBeenCalledTimes(cycle + 1)
    draw({ mode: 'map' })
    expect(within(view.root).queryByRole('region', { hidden: true })).toBeNull()
    expect(within(view.root).getByLabelText('Town canvas')).toBe(view.scene)
    await user.click(fort)
    expect(view.command).toHaveBeenCalledTimes(cycle + 1)
  }
})
