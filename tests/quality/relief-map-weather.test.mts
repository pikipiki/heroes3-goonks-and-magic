import { expect, it, vi } from 'vitest'

import { createMapBindings } from '../../generated/web/relief/map/map-bindings.mjs'
import {
  createWeatherPass,
  scatterDrops,
} from '../../generated/web/relief/map/weather-pass.mjs'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type { MapDrawing } from '../../src/browser/relief/map/map-passes.types.mts'
import type { WeatherPass } from '../../src/browser/relief/map/weather-pass.types.mts'

const NOTHING = new Float32Array(0)
const SURFACE = { texture: {}, frame: {}, width: 4, height: 4 }
const DRAWING: MapDrawing = {
  scene: SURFACE,
  shade: SURFACE,
  light: {
    towardsSun: [0, 1, 0],
    sunColour: [1, 1, 1],
    shadeColour: [1, 1, 1],
    skyColour: [1, 1, 1],
    hazeColour: [1, 1, 1],
    night: 0,
  },
  corner: { x: 0, y: 0 },
  mist: 'clouds',
  waves: 'gentle',
  weather: 'light',
  level: 0,
  quality: 'light',
  hero: { across: 0, upward: 0, radius: 1 },
  flat: NOTHING,
  standing: NOTHING,
  smoke: NOTHING,
}

function openWeather() {
  const { context, named } = createFakeContext()
  const pictures = { ground: {}, tiles: {}, bindSprites: vi.fn() }
  const bindings = createMapBindings(context, pictures)
  const drawWeather: WeatherPass = createWeatherPass(context, bindings)

  function dropsIn(changes: Partial<MapDrawing>): unknown {
    const before = named('drawArraysInstanced').length

    drawWeather({ ...DRAWING, ...changes })

    return named('drawArraysInstanced')[before]?.at(-1)
  }

  return { dropsIn, named }
}

it('scatters the drops over the whole view', () => {
  const drops: Float32Array = scatterDrops(100)
  const { length } = drops.filter((place) => place >= 0 && place < 1)

  expect(length).toBe(400)
  expect(new Set(drops).size).toBeGreaterThan(390)
})

it('shows more drops for a strong weather or a good phone', () => {
  const { dropsIn, named } = openWeather()
  const usual = Number(dropsIn({}))
  const sent = named('bufferData').length

  expect(usual).toBeGreaterThan(0)
  expect(dropsIn({})).toBe(usual)
  expect(named('bufferData')).toHaveLength(sent)
  expect(Number(dropsIn({ weather: 'strong' }))).toBeGreaterThan(usual)
  expect(Number(dropsIn({ quality: 'high' }))).toBeGreaterThan(usual)
})

it('draws nothing when it is off or underground', () => {
  const { dropsIn } = openWeather()

  expect(dropsIn({ weather: 'off' })).toBeUndefined()
  expect(dropsIn({ level: 1 })).toBeUndefined()
})
