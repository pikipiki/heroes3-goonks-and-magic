import { afterEach, expect, it, vi } from 'vitest'
import { disposeMaterialRoot } from '../../src/ui/runtime.mjs'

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
  const block = host.querySelector('.creature-rank')
  const slide = (value) => {
    const slider = block.querySelector('input[data-rank-preview]')
    slider.value = String(value)
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const cells = () =>
    [...block.querySelectorAll('.ui-stat-compare dd')].map(
      (cell) => cell.textContent,
    )
  return { block, dispose, slide, cells }
}

it('lists lost abilities, damage losses and unchanged attributes in English', () => {
  const view = mountLadder(1)
  expect(view.block.textContent).toContain('Preview at rank 2 · 2,000 XP')
  expect(view.cells()).toEqual(['12▲ 1', '10', '4–8▼ 1/1', '50', '0'])
  expect(view.block.querySelector('.creature-rank__bonuses').textContent).toBe(
    '▼ Fearless',
  )
  view.slide(3)
  expect(view.cells()[2]).toBe('5–9')
  view.slide(0)
  expect(view.block.textContent).toContain('Rank 0 · already passed')
  view.slide(1)
  expect(view.block.textContent).toContain('Current values')
})

it('ignores foreign inputs, unknown ranks and repeated tab clicks', () => {
  const view = mountLadder(1)
  const caption = () =>
    view.block.querySelector('[data-rank-caption]').textContent
  const field = document.createElement('input')
  view.block.append(field)
  field.dispatchEvent(new Event('input', { bubbles: true }))
  view.slide(2)
  view.slide(9)
  expect(caption()).toBe('Preview at rank 2 · 2,000 XP')
  view.block.querySelector('[data-rank-caption]').click()
  view.block.querySelector('[data-rank-view="detail"]').click()
  expect(radar.models).toHaveLength(0)
})

it('describes the radar series and releases the chart', () => {
  radar.dispose = vi.fn()
  const view = mountLadder(2)
  view.block.querySelector('[data-rank-view="radar"]').click()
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
  view.slide(0)
  expect(radar.models.at(-1).series[1].color).toBe('#ffb4ab')
  view.slide(2)
  expect(radar.models.at(-1).series).toHaveLength(1)
  view.dispose()
  expect(radar.dispose).toHaveBeenCalled()
})

it('returns harmless disposers without a host or a radar', () => {
  expect(mountRankPreview(null, { ranks: ladder })()).toBeUndefined()
  expect(mountLadder(1).dispose()).toBeUndefined()
})
