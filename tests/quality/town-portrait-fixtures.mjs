import { vi } from 'vitest'

export class FakeImage extends EventTarget {
  static all = []
  static decodeMode = 'resolve'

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

  set src(value) {
    this.url = value
  }

  get src() {
    return this.url
  }

  load(width = 800, height = 600) {
    this.complete = true
    this.naturalWidth = width
    this.naturalHeight = height
    this.dispatchEvent(new Event('load'))
  }

  fail() {
    this.dispatchEvent(new Event('error'))
  }
}

export async function loadAll(images = FakeImage.all) {
  for (const image of images) if (!image.complete) image.load()
  await Promise.resolve()
  await Promise.resolve()
}

export function paintContext() {
  return {
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    measureText: (text) => ({ width: text.length * 5 }),
  }
}

export function mountPortrait(
  createTownPortrait,
  state,
  asset = (name) => `asset:${name}`,
) {
  const root = document.createElement('div')
  root.innerHTML = '<div class="mobile-play"></div>'
  const scene = document.createElement('canvas')
  scene.setAttribute('aria-label', 'Town canvas')
  root.append(scene)
  document.body.append(root)
  const command = vi.fn()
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
    setState(next) {
      current = next
    },
  }
}

export const goonkTown = (buildings, extra = {}) => ({
  mode: 'town',
  townFaction: 'goonk:goonk',
  buildings,
  ...extra,
})
