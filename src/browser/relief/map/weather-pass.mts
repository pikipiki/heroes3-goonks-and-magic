import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { MAP_WEATHER_SHADER } from './shaders/map-weather-shader.mjs'
import type { MapWeather } from '../contracts/map.types.mjs'
import type { ReliefQuality } from '../contracts/relief.types.mjs'
import type { MapBindings } from './map-bindings.types.mjs'
import type { WeatherPass } from './weather-pass.types.mjs'

const NUMBERS_PER_DROP = 4
const SCATTER = [0.754877666, 0.569840296, 0.618033989, 0.414213562]
const SURFACE = 0
const DROP_COUNTS: Readonly<
  Record<MapWeather, Readonly<Record<ReliefQuality, number>>>
> = {
  off: { high: 0, light: 0 },
  light: { high: 360, light: 200 },
  strong: { high: 900, light: 450 },
}

export function scatterDrops(count: number): Float32Array {
  const numbers = new Float32Array(count * NUMBERS_PER_DROP)

  for (let drop = 0; drop < count; drop += 1) {
    const places = SCATTER.map((step) => ((drop + 1) * step) % 1)

    numbers.set(places, drop * NUMBERS_PER_DROP)
  }

  return numbers
}

export function createWeatherPass(
  context: WebGL2RenderingContext,
  { start, useGround, useHero }: MapBindings,
): WeatherPass {
  const weather = createProgram(context, MAP_WEATHER_SHADER)
  const drops = createSpriteList(context, NUMBERS_PER_DROP)
  let filled = 0

  return (drawing) => {
    const isOutside = drawing.level === SURFACE
    const wanted = DROP_COUNTS[drawing.weather][drawing.quality]

    if (wanted === 0 || !isOutside) {
      return
    }

    if (wanted !== filled) {
      drops.fill(scatterDrops(wanted))
      filled = wanted
    }

    start(weather, drawing)
    useGround(weather)
    useHero(weather, drawing)
    drops.draw()
  }
}
