import { userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createTownPortrait } from '../../web/town-portrait.mjs'
import {
  FakeImage,
  goonkTown,
  loadAll,
  mountPortrait,
  paintContext,
} from './town-portrait-fixtures.mts'

import type { TownState } from '../../src/browser/town-portrait-layout.mts'

type PaintContext = ReturnType<typeof paintContext>

interface CanvasElementDouble {
  prototype: {
    getContext(): PaintContext | null
  }
}

declare const HTMLCanvasElement: CanvasElementDouble

interface Portrait {
  paint(
    context: PaintContext,
    width: number,
    height: number,
    state: TownState,
    enabled: boolean,
  ): boolean
}

interface PortraitView {
  root: HTMLDivElement
  scene: HTMLCanvasElement
  command: unknown
  portrait: Portrait
}

let context: PaintContext

beforeEach((): void => {
  FakeImage.all = []
  FakeImage.decodeMode = 'resolve'
  vi.stubGlobal('Image', FakeImage)
  context = paintContext()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
})
afterEach((): void => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('remounts the town controls without retaining listeners or replacing the canvas', async (): Promise<void> => {
  const user = userEvent.setup()
  const town = goonkTown([
    { id: 1, key: 'goonk:fort', name: 'Fort', built: true },
  ])
  const view: PortraitView = mountPortrait(createTownPortrait, town)

  const draw = (state: TownState): boolean =>
    view.portrait.paint(context, 390, 700, state, true)

  draw(town)
  await loadAll()

  let prior: Element | undefined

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
