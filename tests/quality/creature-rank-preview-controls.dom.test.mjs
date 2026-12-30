import { userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'
import { pressSliderKey } from './browser-signal-fixtures.mjs'
import { rankCells, slideTo } from './rank-slider-fixtures.mts'

const radar = vi.hoisted(() => ({ models: [], dispose: null }))

vi.mock('../../web/ui/material-components.mjs', async (importOriginal) => ({
  ...(await importOriginal()),
  useRadarChart: (host, model) => {
    radar.models.push(model)

    return radar.dispose
  },
}))

const { mountRankPreview } = await import('../../web/creature-rank-preview.mjs')

afterEach(() => {
  for (const element of [...document.body.children]) {
    disposeMaterialRoot(element, false)
    element.remove()
  }

  radar.models.length = 0
})

const statsAt = (rank) => ({
  attack: 10 + rank,
  defense: 10,
  damageMin: rank === 2 ? 4 : 5,
  damageMax: rank === 2 ? 8 : 9,
  health: 50,
  speed: 0,
})

const ladder = [0, 1, 2, 3].map((rank) => ({
  rank,
  threshold: rank * 1000,
  bonuses: rank === 1 ? ['{Fearless}'] : undefined,
  stats: statsAt(rank),
}))

function mountLadder(currentRank) {
  const host = document.createElement('div')

  document.body.append(host)

  const dispose = mountRankPreview(host, {
    ranks: ladder,
    currentRank,
    language: 'en',
  })
  const block = within(host)
  const user = userEvent.setup()

  const slider = () => block.getByRole('slider', { name: 'Rank to preview' })

  const slide = (rank) => slideTo(slider(), rank)

  const cells = () => rankCells(host)

  const showTab = (name) => user.click(block.getByRole('tab', { name }))

  return { host, block, user, dispose, slider, slide, cells, showTab }
}

it('lists lost abilities, damage losses and unchanged attributes in English', async () => {
  const view = mountLadder(1)

  expect(view.host.textContent).toContain('Preview at rank 2 · 2,000 XP')
  expect(view.cells()).toEqual(['12▲ 1', '10', '4–8▼ 1/1', '50', '0'])
  expect(view.block.getByLabelText('Changed abilities').textContent).toBe(
    '▼ Fearless',
  )

  await view.slide(3)

  expect(view.cells()[2]).toBe('5–9')

  await view.slide(0)

  expect(view.host.textContent).toContain('Rank 0 · already passed')

  await view.slide(1)

  expect(view.host.textContent).toContain('Current values')
})

it('ignores foreign inputs, unknown ranks and repeated tab clicks', async () => {
  const view = mountLadder(1)

  const caption = () => view.block.getByText(/^Preview at rank/u)

  const field = document.createElement('input')

  caption().parentElement.append(field)
  await view.user.type(field, '3')

  expect(caption().textContent).toContain('rank 2')

  await view.slide(2)
  pressSliderKey(view.slider(), 'End')

  expect(caption().textContent).toBe('Preview at rank 2 · 2,000 XP')

  await view.user.click(caption())
  await view.showTab('Details')

  expect(radar.models).toHaveLength(0)
})

it('describes the radar series and releases the chart', async () => {
  radar.dispose = vi.fn()

  const view = mountLadder(2)

  await view.showTab('5 attributes')

  const [first] = radar.models

  expect(first.label).toBe('Five attributes radar: rank 2 compared with rank 3')
  expect(first.metrics.map((metric) => metric.name)).toEqual([
    'ATK',
    'DEF',
    'DMG',
    'HP',
    'SPD',
  ])

  const [current, preview] = first.series

  expect(current.label).toBe('Rank 2')
  expect(preview.color).toBe('#b5f07a')
  expect(preview.valueFormatter(0, { dataIndex: 2 })).toBe('5–9')
  expect(preview.valueFormatter(0, { dataIndex: 0 })).toBe('13')
  expect(current.data[4]).toBe(0)

  await view.slide(0)

  expect(radar.models.at(-1).series[1].color).toBe('#ffb4ab')

  await view.slide(2)

  expect(radar.models.at(-1).series).toHaveLength(1)

  view.dispose()

  expect(radar.dispose).toHaveBeenCalled()
})

it('returns harmless disposers without a host or a radar', () => {
  expect(mountRankPreview(null, { ranks: ladder })()).toBeUndefined()
  expect(mountLadder(1).dispose()).toBeUndefined()
})

it('shows nothing for a rank outside the ladder', () => {
  expect(mountLadder(12).host.childElementCount).toBe(0)

  const host = document.createElement('div')

  mountRankPreview(host, { ranks: ladder.slice(1), currentRank: 1 })

  expect(host.childElementCount).toBe(0)
})
