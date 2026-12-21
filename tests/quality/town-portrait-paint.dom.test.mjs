import { within } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  FakeImage,
  goonkTown,
  loadAll,
  mountPortrait,
  paintContext,
} from './town-portrait-fixtures.mjs'

const outline = vi.hoisted(() => ({ paint: vi.fn() }))
vi.mock('../../web/image-outline.mjs', () => ({
  paintBuildingOutline: outline.paint,
}))

const { createTownPortrait } = await import('../../web/town-portrait.mjs')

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
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const buildings = [
  { id: 1, key: 'goonk:fort', name: 'Fort', built: true },
  { id: 2, key: 'goonk:grail', name: 'Grail', built: true },
  { id: 3, key: 'goonk:tavern', name: 'Tavern', built: false },
]

it('waits for the backdrop and building art before painting', async () => {
  const view = mountPortrait(createTownPortrait, goonkTown(buildings))
  expect(view.portrait.prepare(goonkTown(buildings), false)).toBe(true)
  expect(view.portrait.prepare({ mode: 'map' })).toBe(true)
  expect(view.portrait.prepare({ mode: 'town' })).toBe(true)
  Object.defineProperty(view.root, 'clientWidth', {
    configurable: true,
    value: 390,
  })
  Object.defineProperty(view.root, 'clientHeight', {
    configurable: true,
    value: 700,
  })
  expect(view.portrait.prepare(goonkTown(buildings))).toBe(false)
  expect(
    view.portrait.paint(context, 390, 700, goonkTown(buildings), false),
  ).toBe(false)
  expect(view.overlay).toBeNull()
  expect(
    view.portrait.paint(context, 390, 700, goonkTown(buildings), true),
  ).toBe(true)
  expect(view.overlay).toBeNull()
  await loadAll()
  expect(view.portrait.prepare(goonkTown(buildings))).toBe(true)
  expect(
    view.portrait.paint(context, 390, 700, goonkTown(buildings), true),
  ).toBe(true)
  expect(view.root.dataset.townLayout).toBe('portrait')
  expect(view.overlay.dataset.faction).toBe('goonk')
  expect(context.drawImage.mock.calls.length).toBeGreaterThanOrEqual(3)
  view.portrait.paint(context, 390, 700, { mode: 'map' }, true)
  expect(view.root.dataset.townLayout).toBeUndefined()
  expect(view.overlay).toBeNull()
})

it('remounts the town controls without retaining listeners or replacing the canvas', async () => {
  const town = goonkTown(buildings)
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
    await userEvent.click(fort)
    expect(view.command).toHaveBeenLastCalledWith(39, 1)
    expect(view.command).toHaveBeenCalledTimes(cycle + 1)
    draw({ mode: 'map' })
    expect(within(view.root).queryByRole('region', { hidden: true })).toBeNull()
    expect(view.scene.isConnected).toBe(true)
    await userEvent.click(fort)
    expect(view.command).toHaveBeenCalledTimes(cycle + 1)
  }
})

it('creates labelled touch targets that open built buildings', async () => {
  const view = mountPortrait(createTownPortrait, goonkTown(buildings))
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  await loadAll()
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  const fort = view.overlay.querySelector('[data-town-building="1"]')
  const grail = view.overlay.querySelector('[data-town-building="2"]')
  expect(fort.getAttribute('aria-label')).toBe('Fort')
  expect(grail.hasAttribute('data-town-grail')).toBe(true)
  fort.click()
  expect(view.command).toHaveBeenLastCalledWith(39, 1)
  view.setState({ mode: 'map' })
  fort.click()
  view.setState(goonkTown([{ ...buildings[0], built: false }]))
  fort.click()
  expect(view.command).toHaveBeenCalledOnce()
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  fort.dispatchEvent(new Event('pointerenter'))
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  fort.dispatchEvent(new Event('pointerleave'))
  grail.dispatchEvent(new Event('focus'))
  grail.dispatchEvent(new Event('blur'))
  grail.dispatchEvent(new Event('focus'))
  view.portrait.paint(context, 390, 700, goonkTown([buildings[0]]), true)
  expect(view.overlay.querySelector('[data-town-building="2"]')).toBeNull()
  view.portrait.highlight(1)
  view.portrait.paint(context, 390, 700, goonkTown([buildings[0]]), true)
  expect(outline.paint).toHaveBeenCalled()
})

it('falls back to a glow when the hover outline is missing and skips unloaded art', async () => {
  const view = mountPortrait(createTownPortrait, goonkTown(buildings))
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  const outlines = FakeImage.all.filter((image) =>
    image.url.includes('outline-'),
  )
  await loadAll(FakeImage.all.filter((image) => !outlines.includes(image)))
  outlines[0].fail()
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  view.overlay
    .querySelector('[data-town-building="1"]')
    .dispatchEvent(new Event('pointerenter'))
  context.save.mockClear()
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  expect(context.save).toHaveBeenCalled()
})

it('switches factions, recomputes layouts and opens the eighth dwelling', async () => {
  const castle = [
    { id: 1, key: 'core:fort', name: 'Fort', built: true, upgradeId: -1 },
    {
      id: 150,
      key: 'core:dwellingLvl8',
      name: 'Cathedral',
      built: true,
      upgradeId: -1,
      unlocksCreature: { id: 4 },
    },
    {
      id: 151,
      key: 'core:dwellingUpLvl8',
      name: 'Cathedral II',
      built: false,
      upgradeId: 150,
    },
  ]
  const state = { mode: 'town', townFaction: 'core:castle', buildings: castle }
  const view = mountPortrait(createTownPortrait, state)
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  view.portrait.paint(context, 390, 700, state, true)
  await loadAll()
  view.portrait.paint(context, 390, 700, state, true)
  view.portrait.paint(context, 390, 700, state, true)
  view.overlay.querySelector('[data-town-building="150"]').click()
  expect(view.command).toHaveBeenLastCalledWith(30, 7)
  localeSession.language = 'fr'
  view.portrait.paint(context, 390, 700, state, true)
  view.portrait.paint(
    context,
    400,
    700,
    { ...state, buildings: [...castle] },
    true,
  )
  const rampart = {
    mode: 'town',
    townFaction: 'core:rampart',
    buildings: [
      { id: 1, key: 'core:fort', name: 'Fort', built: true, upgradeId: -1 },
    ],
  }
  view.portrait.paint(context, 390, 700, rampart, true)
  expect(
    FakeImage.all.some((image) =>
      image.url.includes('rampart/portrait-v1.webp'),
    ),
  ).toBe(true)
})

it('treats decode failures and missing decode support as settled', async () => {
  FakeImage.decodeMode = 'reject'
  const view = mountPortrait(createTownPortrait, goonkTown(buildings))
  Object.defineProperty(view.scene, 'clientWidth', {
    configurable: true,
    value: 390,
  })
  Object.defineProperty(view.scene, 'clientHeight', {
    configurable: true,
    value: 700,
  })
  view.portrait.prepare(goonkTown(buildings))
  await loadAll()
  expect(view.portrait.prepare(goonkTown(buildings))).toBe(true)
  FakeImage.decodeMode = 'missing'
  const other = mountPortrait(createTownPortrait, goonkTown(buildings))
  other.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  await loadAll()
  expect(
    other.portrait.paint(context, 390, 700, goonkTown(buildings), true),
  ).toBe(true)
  expect(context.drawImage).toHaveBeenCalled()
})

it('skips missing art, failed backdrops and keyless labels', async () => {
  const view = mountPortrait(createTownPortrait, goonkTown(undefined))
  expect(
    view.portrait.paint(context, 390, 700, goonkTown(undefined), true),
  ).toBe(true)
  const odd = [
    { id: 4, key: 'goonk:fort', name: '', built: true },
    { id: 5, key: 'goonk:grail', name: 'Grail', built: true },
  ]
  const empty = mountPortrait(createTownPortrait, goonkTown(odd))
  empty.portrait.paint(context, 390, 700, goonkTown(odd), true)
  const backgrounds = FakeImage.all.filter((image) =>
    image.url.includes('portrait-v'),
  )
  for (const image of backgrounds) image.fail()
  await loadAll(
    FakeImage.all.filter(
      (image) =>
        !backgrounds.includes(image) && !image.url.includes('structure-grail'),
    ),
  )
  context.drawImage.mockClear()
  expect(empty.portrait.paint(context, 390, 700, goonkTown(odd), true)).toBe(
    true,
  )
  const fort = empty.overlay.querySelector('[data-town-building="4"]')
  fort.dispatchEvent(new Event('pointerenter'))
  empty.portrait.paint(context, 390, 700, goonkTown([odd[0]]), true)
  expect(empty.overlay.querySelector('[data-town-building="5"]')).toBeNull()
})

it('ignores buildings without art and keeps fallback captions in a cramped view', async () => {
  const view = mountPortrait(createTownPortrait, goonkTown(buildings), () => '')
  view.portrait.paint(context, 390, 700, goonkTown(buildings), true)
  await loadAll()
  expect(
    view.portrait.paint(context, 390, 700, goonkTown(buildings), true),
  ).toBe(true)
  const named = [
    { id: 1, key: 'goonk:fort', name: 'Fort', built: true },
    { id: 2, key: 'goonk:mystery', name: '', built: true },
  ]
  view.portrait.paint(context, 40, 40, goonkTown(named), true)
  expect(
    view.overlay.querySelector('[data-town-building="1"] span').textContent,
  ).not.toBe('')
})
