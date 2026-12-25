import { beforeEach, expect, it, vi } from 'vitest'
import {
  createPreviewSource,
  previewSource,
} from '../../generated/web/scenario-preview-source.mjs'

const { scenarioPreview } = vi.hoisted(() => ({ scenarioPreview: vi.fn() }))

vi.mock('../../generated/web/scenario-preview.mjs', () => ({ scenarioPreview }))

beforeEach(() => {
  scenarioPreview.mockReset()
})

it('asks for a preview once it is shown', async () => {
  scenarioPreview.mockResolvedValue(['dragon.webp'])

  const source = createPreviewSource('dragon.h3m', { catalogueOnly: true })
  const listener = vi.fn()

  expect(source.read()).toEqual({ status: 'waiting' })
  expect(scenarioPreview).not.toHaveBeenCalled()

  source.subscribe(listener)

  await vi.waitFor(() => expect(listener).toHaveBeenCalledOnce())

  expect(source.read()).toEqual({ status: 'ready', source: 'dragon.webp' })
  expect(scenarioPreview).toHaveBeenCalledExactlyOnceWith('dragon.h3m', {
    catalogueOnly: true,
  })
})

it('shares one source for each map', () => {
  expect(previewSource('river.h3m')).toBe(previewSource('river.h3m'))
  expect(previewSource('river.h3m', { catalogueOnly: true })).not.toBe(
    previewSource('river.h3m'),
  )
})

it('asks again for a missing preview, never for a ready one', async () => {
  scenarioPreview.mockResolvedValueOnce([])

  const source = createPreviewSource('castle.h3m', { catalogueOnly: true })
  const leave = source.subscribe(vi.fn())

  await vi.waitFor(() => expect(source.read()).toEqual({ status: 'missing' }))
  leave()

  scenarioPreview.mockResolvedValue(['castle.webp'])
  source.subscribe(vi.fn())

  await vi.waitFor(() =>
    expect(source.read()).toEqual({ status: 'ready', source: 'castle.webp' }),
  )
  source.subscribe(vi.fn())

  expect(scenarioPreview).toHaveBeenCalledTimes(2)
})
