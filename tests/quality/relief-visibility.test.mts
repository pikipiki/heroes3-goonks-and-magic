import { expect, it } from 'vitest'

import { fadeHidden } from '../../generated/web/relief/maths/visibility.mjs'
import { FRONT_CAMERA, sceneItem } from './relief/scene-fixtures.mts'

import type { FadeScene } from '../../src/browser/relief/contracts/maths.types.mts'
import type { SceneItem } from '../../src/browser/relief/contracts/relief.types.mts'

const LONG = 100
const HERO = sceneItem({ name: 'hero', place: [0, 0, 100] })
const COVER = sceneItem({ name: 'cover', place: [0, 0, 90] })

const HARMLESS: readonly {
  readonly reason: string
  readonly place: SceneItem['place']
}[] = [
  { reason: 'behind', place: [0, 0, 110] },
  { reason: 'beside', place: [40, 0, 90] },
  { reason: 'above', place: [0, 60, 90] },
  { reason: 'on the edge only', place: [17, 0, 90] },
  { reason: 'behind the camera', place: [0, 0, -5] },
]

function sceneOf(
  items: readonly SceneItem[],
  alwaysVisible: readonly string[] = ['hero'],
): FadeScene {
  return { camera: FRONT_CAMERA, items, alwaysVisible }
}

it('fades an item that covers someone who must stay visible', () => {
  const faded = fadeHidden(sceneOf([HERO, COVER]), new Map(), LONG)

  expect(faded.get('cover')).toBeCloseTo(0.14, 6)
  expect(faded.get('hero')).toBe(1)
})

it('fades little by little, then comes back', () => {
  const first = fadeHidden(sceneOf([HERO, COVER]), new Map(), 0.1)
  const second = fadeHidden(sceneOf([HERO, COVER]), first, 0.1)
  const back = fadeHidden(sceneOf([HERO, COVER], []), second, LONG)

  expect(first.get('cover')).toBeCloseTo(0.14 + 0.86 * Math.exp(-0.7), 9)
  expect(second.get('cover')).toBeCloseTo(0.14 + 0.86 * Math.exp(-1.4), 9)
  expect(back.get('cover')).toBeCloseTo(1, 6)
})

it('does not change the opacities it receives', () => {
  const before = new Map([['cover', 0.5]])

  fadeHidden(sceneOf([HERO, COVER]), before, 0.1)

  expect(before).toEqual(new Map([['cover', 0.5]]))
})

it.each(HARMLESS)('keeps an item that is $reason', ({ place }) => {
  const scene = sceneOf([HERO, { ...COVER, place }])

  expect(fadeHidden(scene, new Map(), LONG).get('cover')).toBeCloseTo(1, 9)
})

it('never fades two fighters that cover each other', () => {
  const scene = sceneOf([HERO, COVER], ['hero', 'cover'])

  expect(fadeHidden(scene, new Map(), LONG).get('cover')).toBe(1)
})

it('forgets items that left the scene', () => {
  const kept = fadeHidden(sceneOf([HERO]), new Map([['gone', 0.3]]), 0.1)

  expect([...kept.keys()]).toEqual(['hero'])
})
