import { vi } from 'vitest'

import type { TownAsset } from '../../src/browser/town-portrait.mts'
import type {
  TownBuilding,
  TownState,
} from '../../src/browser/town-portrait-layout.mts'
import type {
  PortraitFixtureFactory,
  TownPortraitCanvasDouble,
  TownPortraitFixture,
} from './town-portrait-fixtures.types.mts'

export class FakeImage extends EventTarget {
  static all: FakeImage[] = []
  static decodeMode: 'resolve' | 'reject' | 'missing' = 'resolve'
  declare complete: boolean
  declare naturalWidth: number
  declare naturalHeight: number
  declare decode?: () => Promise<void>
  declare 'url': string | undefined

  constructor() {
    super()
    this.complete = false
    this.naturalWidth = 0
    this.naturalHeight = 0
    if (FakeImage.decodeMode !== 'missing') {
      this.decode = () =>
        FakeImage.decodeMode === 'reject'
          ? Promise.reject(new Error('decode'))
          : Promise.resolve()
    }
    FakeImage.all.push(this)
  }

  set src(value: string | undefined) {
    this.url = value
  }

  get src(): string | undefined {
    return this.url
  }

  load(width = 800, height = 600): void {
    this.complete = true
    this.naturalWidth = width
    this.naturalHeight = height
    this.dispatchEvent(new Event('load'))
  }

  fail(): void {
    this.dispatchEvent(new Event('error'))
  }
}

export async function loadAll(images = FakeImage.all): Promise<void> {
  for (const image of images) if (!image.complete) image.load()
  await Promise.resolve()
  await Promise.resolve()
}

export function paintContext(): TownPortraitCanvasDouble {
  return {
    drawImage:
      vi.fn<(image: CanvasImageSource, ...coordinates: number[]) => void>(),
    save: vi.fn<() => void>(),
    restore: vi.fn<() => void>(),
    measureText: (text: string) => ({ width: text.length * 5 }),
  }
}

export function mountPortrait(
  createTownPortrait: PortraitFixtureFactory,
  state: TownState,
  asset: TownAsset = (name) => `asset:${name}`,
): TownPortraitFixture {
  const root = document.createElement('div')
  root.innerHTML = '<div class="mobile-play"></div>'
  const scene = document.createElement('canvas')
  scene.setAttribute('aria-label', 'Town canvas')
  root.append(scene)
  document.body.append(root)
  const command = vi.fn<(action: number, value: number) => void>()
  let current = state
  const portrait = createTownPortrait({
    root,
    scene,
    asset,
    command,
    getState: () => current,
    openBuildings: vi.fn(),
  })
  return {
    root,
    scene,
    command,
    portrait,
    get overlay() {
      return root.querySelector('.town-portrait-buildings')
    },
    setState(next: TownState): void {
      current = next
    },
  }
}

export const goonkTown: (
  buildings: readonly TownBuilding[] | undefined,
  extra?: Partial<TownState>,
) => TownState = (buildings, extra = {}) => ({
  mode: 'town',
  townFaction: 'goonk:goonk',
  buildings,
  ...extra,
})
