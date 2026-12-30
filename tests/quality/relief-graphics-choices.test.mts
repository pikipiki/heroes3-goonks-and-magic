import { describe, expect, it } from 'vitest'

import { reliefObstacle } from '../../generated/web/relief/graphics/device-support.mjs'
import {
  countPicture,
  startCount,
} from '../../generated/web/relief/graphics/frame-rate.mjs'
import { pictureSizes } from '../../generated/web/relief/graphics/picture-size.mjs'
import { choiceAfterLoss } from '../../generated/web/relief/graphics/restart-policy.mjs'

import type {
  FrameCount,
  FrameReading,
} from '../../src/browser/relief/contracts/graphics.types.mts'

const PHONE = { width: 390, height: 844, density: 3 }

describe('picture sizes', () => {
  it('keeps the shape of the screen and the budget of each quality', () => {
    const light = pictureSizes(PHONE, { quality: 'light', scale: 1 })
    const high = pictureSizes(PHONE, { quality: 'high', scale: 1 })

    expect(light.canvas).toEqual({ width: 780, height: 1688 })
    expect(high.canvas).toEqual({ width: 1014, height: 2194 })
    expect(light.scene.width * light.scene.height).toBeLessThan(1_052_000)
    expect(high.scene).toEqual(high.canvas)
    expect(light.scene.width / light.scene.height).toBeCloseTo(390 / 844, 2)
  })

  it('draws half of the points at half scale', () => {
    const full = pictureSizes(PHONE, { quality: 'light', scale: 1 })
    const half = pictureSizes(PHONE, { quality: 'light', scale: 0.5 })
    const points = full.scene.width * full.scene.height

    expect(half.canvas).toEqual(full.canvas)
    expect((half.scene.width * half.scene.height) / points).toBeCloseTo(0.5, 2)
  })

  it('never asks for an empty picture', () => {
    const hidden = { width: 0, height: 0, density: 1 }
    const { canvas, scene } = pictureSizes(hidden, {
      quality: 'high',
      scale: 1,
    })

    expect(canvas).toEqual({ width: 1, height: 1 })
    expect(scene).toEqual({ width: 1, height: 1 })
  })
})

describe('frame rate', () => {
  interface FirstRate {
    readonly rate: number
    readonly now: number
  }

  function rateAfter(
    start: FrameCount,
    from: number,
    step: number,
  ): FirstRate | undefined {
    let count = start

    for (let now = from + step; now < from + 10_000; now += step) {
      const reading: FrameReading = countPicture(count, now)

      count = reading.count

      if (reading.rate !== undefined) {
        return { rate: reading.rate, now }
      }
    }

    return undefined
  }

  it('gives a rate twice per second', () => {
    const start = { ...startCount(0), quietUntil: 0 }

    expect(rateAfter(start, 0, 20)).toEqual({ rate: 50, now: 500 })
  })

  it('stays quiet for two seconds after a start', () => {
    expect(rateAfter(startCount(1000), 1000, 20)).toEqual({
      rate: 50,
      now: 3000,
    })
  })
})

describe('device support', () => {
  const PHONE_CARD = { webgl: true, largestTexture: 4096, sceneTextures: 16 }

  it('accepts a phone with WebGL 2', () => {
    expect(reliefObstacle(PHONE_CARD)).toBeUndefined()
  })

  it.each([
    { change: { webgl: false }, obstacle: 'webgl' },
    { change: { largestTexture: 2048 }, obstacle: 'memory' },
    { change: { sceneTextures: 8 }, obstacle: 'memory' },
  ])('names the obstacle $obstacle', ({ change, obstacle }) => {
    expect(reliefObstacle({ ...PHONE_CARD, ...change })).toBe(obstacle)
  })
})

it.each([
  { losses: 1, choice: 'restart' },
  { losses: 2, choice: 'restart-light' },
  { losses: 3, choice: 'restart-light' },
  { losses: 4, choice: 'give-up' },
])('chooses $choice after loss $losses', ({ losses, choice }) => {
  expect(choiceAfterLoss(losses)).toBe(choice)
})
