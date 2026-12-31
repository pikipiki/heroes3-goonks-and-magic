import { it, expect, vi, afterEach } from 'vitest'
import goonkPortraits from '../../web/goonk-hd-portraits-data.mjs'
import castlePortraits from '../../web/castle-hd-portraits-data.mjs'
import factionPortraits from '../../web/faction-hd-portraits-data.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { announceGameEvent } from './browser-signal-fixtures.mts'

import type { PreviewCatalogue } from './portraits-and-previews.dom.test.types.mts'

declare const globalThis: { Module?: unknown }
declare const window: Pick<Window, 'addEventListener'> & {
  goonkPortraitVersion?: number
}

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  delete globalThis.Module
  delete window.goonkPortraitVersion
})

it('maps castle and faction HD portrait atlases and paints scaled portraits', async () => {
  expect(Object.keys(castlePortraits).length).toBeGreaterThan(0)
  expect(Object.keys(factionPortraits).length).toBeGreaterThan(0)

  vi.resetModules()
  vi.stubGlobal('Image', undefined)

  const goonkName = Object.keys(goonkPortraits)[0]
  const noImgMod = await import('../../web/goonk-hd-portraits.mjs')

  expect(noImgMod.hasHDCreaturePortrait({ key: 'goonk:' + goonkName })).toBe(
    true,
  )
  expect(noImgMod.hasHDCreaturePortrait({ key: goonkName })).toBe(true)
  expect(noImgMod.hasHDCreaturePortrait({ key: 'unknown:missing' })).toBe(false)
  expect(noImgMod.hdCreaturePortrait({ key: 'goonk:' + goonkName })).toBeNull()
  expect(noImgMod.hdCreaturePortrait({})).toBeNull()

  vi.resetModules()

  let decoded = 0

  class StubImage {
    declare complete: boolean
    declare naturalWidth: number
    declare loadedSrc: unknown
    constructor() {
      this.complete = true
      this.naturalWidth = 256
    }
    set src(value: unknown) {
      this.loadedSrc = value
    }
    decode() {
      decoded += 1

      return decoded === 1
        ? Promise.reject(new Error('decode'))
        : Promise.resolve()
    }
  }

  vi.stubGlobal('Image', StubImage)

  const portraitMod = await import('../../web/goonk-hd-portraits.mjs')

  await Promise.resolve()
  await Promise.resolve()

  expect(window.goonkPortraitVersion).toBeGreaterThan(0)

  const castleKey = Object.keys(castlePortraits)[0]
  const factionKey = Object.keys(factionPortraits)[0]
  const castleHit = portraitMod.hdCreaturePortrait({ key: castleKey })
  const castleCached = portraitMod.hdCreaturePortrait({ key: castleKey })
  const factionHit = portraitMod.hdCreaturePortrait({ key: factionKey })

  expect(castleHit?.image).toBeInstanceOf(StubImage)
  expect(castleCached?.image).toBe(castleHit?.image)
  expect(factionHit?.image).toBeInstanceOf(StubImage)

  const calls: unknown[][] = []
  const fakeCtx: Parameters<typeof portraitMod.paintHDCreature>[0] = {
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    drawImage: (...args: unknown[]) => calls.push(args),
  }

  if (castleHit === null) {
    throw new Error('Missing castle portrait')
  }

  portraitMod.paintHDCreature(fakeCtx, castleHit, 100, 80)

  expect(fakeCtx.imageSmoothingEnabled).toBe(true)
  expect(fakeCtx.imageSmoothingQuality).toBe('high')
  expect(calls).toHaveLength(1)
})

function stubPreviewCatalogue() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({
        images: ['data:image/webp;base64,AAA'],
        previews: {
          'MAPS/DEMO.H3M': [0],
          'MAPS/RAW.VMAP': ['data:image/webp;base64,BBB'],
        },
      }),
    })),
  )
}

it('loads scenario preview catalogue, falls back to native preview and updates img nodes', async () => {
  vi.resetModules()
  stubPreviewCatalogue()

  const previewMod = await import('../../web/scenario-preview.mjs')

  expect(await previewMod.warmScenarioPreviews()).toBe(true)
  expect(await previewMod.scenarioPreview('')).toEqual([])
  expect(await previewMod.scenarioPreview('maps/demo.h3m')).toEqual([
    'data:image/webp;base64,AAA',
  ])
  expect(
    await previewMod.scenarioPreview('maps/missing.h3m', {
      catalogueOnly: true,
    }),
  ).toEqual([])
  expect(await previewMod.scenarioPreview('maps/missing.h3m')).toEqual([])

  globalThis.Module = {
    lengthBytesUTF8: (text: string) => text.length,
    _malloc: vi.fn(() => 64),
    stringToUTF8: vi.fn(),
    _vcmiMobilePreviewMap: vi.fn(),
    _free: vi.fn(),
  }

  const firstPending = previewMod.scenarioPreview('maps/live.h3m')
  const secondPending = previewMod.scenarioPreview('maps/live.h3m')

  await Promise.resolve()
  announceGameEvent('goonk-map-preview', {
    key: 'MAPS/LIVE.H3M',
    images: ['data:image/webp;base64,CCC'],
  })

  expect(await firstPending).toEqual(['data:image/webp;base64,CCC'])
  expect(await secondPending).toEqual(['data:image/webp;base64,CCC'])

  const card = document.createElement('div')

  card.setAttribute('data-choice-value', '1')

  const copy = document.createElement('div')

  copy.className = 'lobby-choice-copy'

  const img = document.createElement('img')
  const bareImg = document.createElement('img')

  card.append(img, copy)
  document.body.append(card, bareImg)

  localeSession.language = 'fr'
  previewMod.showScenarioPreview(null, 'maps/demo.h3m')
  previewMod.showScenarioPreview(img, '')
  previewMod.showScenarioPreview(img, 'maps/demo.h3m')
  previewMod.showScenarioPreview(img, 'maps/demo.h3m')
  previewMod.showScenarioPreview(bareImg, 'maps/absent.h3m', {
    catalogueOnly: true,
  })
  await Promise.resolve()
  await Promise.resolve()

  expect(img.dataset.previewReady).toBe('true')
  expect(img.src).toBe('data:image/webp;base64,AAA')
  expect(bareImg.alt).toBe('Aperçu indisponible')

  localeSession.language = 'en'
  previewMod.showScenarioPreview(img, 'maps/absent.h3m', {
    catalogueOnly: true,
  })
  await Promise.resolve()
  await Promise.resolve()

  expect(copy.dataset.previewError).toBe('Preview unavailable')

  previewMod.showScenarioPreview(img, 'maps/stale.h3m', { catalogueOnly: true })
  previewMod.showScenarioPreview(img, 'maps/raw.vmap')
  await Promise.resolve()
  await Promise.resolve()

  expect(img.src).toBe('data:image/webp;base64,BBB')
  expect(img.alt).toBe('Map terrain preview')

  announceGameEvent('goonk-map-preview', { key: 'MAPS/EMPTY.H3M' })

  expect(await previewMod.scenarioPreview('maps/empty.h3m')).toEqual([])
})

it('handles empty, pre-cached and failed preview catalogue fetches cleanly', async () => {
  vi.resetModules()

  let resolveFetch: ((value: unknown) => void) | undefined

  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve
        }),
    ),
  )

  const dupMod = await import('../../web/scenario-preview.mjs')

  announceGameEvent('goonk-map-preview', {
    key: 'MAPS/PRE.H3M',
    images: ['data:image/webp;base64,PRE'],
  })

  if (resolveFetch === undefined) {
    throw new Error('Missing fetch resolver')
  }

  resolveFetch({
    ok: true,
    json: async () => ({
      images: [],
      previews: { 'MAPS/PRE.H3M': ['data:image/webp;base64,NEW'] },
    }),
  })

  expect(await dupMod.warmScenarioPreviews()).toBe(true)
  expect(await dupMod.scenarioPreview('maps/pre.h3m')).toEqual([
    'data:image/webp;base64,PRE',
  ])

  vi.resetModules()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => ({}) })),
  )

  const emptyMod = await import('../../web/scenario-preview.mjs')

  expect(await emptyMod.warmScenarioPreviews()).toBe(true)

  vi.resetModules()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false })),
  )

  const failedMod = await import('../../web/scenario-preview.mjs')

  expect(await failedMod.warmScenarioPreviews()).toBe(false)

  vi.resetModules()
  vi.stubGlobal('window', undefined)

  const serverMod = await import('../../web/scenario-preview.mjs')

  expect(typeof serverMod.scenarioPreview).toBe('function')

  vi.resetModules()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('offline')
    }),
  )

  const offlineMod = await import('../../web/scenario-preview.mjs')

  expect(await offlineMod.warmScenarioPreviews()).toBe(false)
})

it('ignores unreadable preview messages and catalogues', async () => {
  vi.resetModules()

  const listen = vi.spyOn(window, 'addEventListener')
  let catalogue: PreviewCatalogue | null = null

  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => catalogue })),
  )

  const emptyMod = await import('../../web/scenario-preview.mjs')

  expect(await emptyMod.warmScenarioPreviews()).toBe(false)

  const listenerCall = listen.mock.calls.find(
    ([name]) => name === 'goonk-map-preview',
  )

  if (listenerCall === undefined) {
    throw new Error('Missing map preview listener')
  }

  const receive = listenerCall[1]

  if (typeof receive !== 'function') {
    throw new Error('Expected map preview listener')
  }

  receive(new Event('goonk-map-preview'))
  receive(new CustomEvent('goonk-map-preview'))
  receive(new CustomEvent('goonk-map-preview', { detail: { key: 3 } }))

  expect(await emptyMod.scenarioPreview('3', { catalogueOnly: true })).toEqual(
    [],
  )

  vi.resetModules()
  catalogue = { previews: { 'MAPS/BROKEN.H3M': 'x', 'MAPS/LOST.H3M': [4] } }

  const brokenMod = await import('../../web/scenario-preview.mjs')

  expect(await brokenMod.warmScenarioPreviews()).toBe(true)
  expect(await brokenMod.scenarioPreview('maps/broken.h3m')).toEqual([])
  expect(await brokenMod.scenarioPreview('maps/lost.h3m')).toEqual([])
})
