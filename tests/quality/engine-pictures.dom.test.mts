import { afterEach, expect, it, vi } from 'vitest'
import * as pictures from '../../web/engine/engine-pictures.mjs'

const globals = {
  goonkArtifactAtlas: 'artifacts',
  goonkArtifactIds: new Map([[7, 1]]),
  goonkCreaturePreviewAtlas: 'previews',
  goonkCreaturePreviewRects: new Map([[13, { x: 1 }]]),
  goonkCreaturePreviewVersion: 4,
  goonkPortraitAtlas: 'icons',
  goonkPortraitIds: new Map([[13, 2]]),
  goonkPortraitVersion: 5,
  goonkHeroIconAtlas: 'heroes',
  goonkVisitedObjectAtlas: 'object',
  goonkMinimapAtlas: 'minimap',
  goonkMinimapLevel: 1,
  goonkSiegeAtlas: 'walls',
  goonkSiegePieces: [{ id: 3 }],
  goonkBattlePlanes: { ground: 'ground' },
  goonkBattleAtlas: 'fighters',
  goonkBattleAtlasIds: new Map([[2, 0]]),
  goonkBattleSpriteBounds: [{ stackId: 2 }],
  goonkBattleSpriteBoundsComplete: false,
  goonkNativeWindowToken: 9,
}

const publish: (
  values: { [s: string]: unknown } | ArrayLike<unknown>,
) => void = (values: { [s: string]: unknown } | ArrayLike<unknown>) => {
  for (const [name, value] of Object.entries(values)) vi.stubGlobal(name, value)
}

afterEach(() => vi.unstubAllGlobals())

it('reads every picture the engine publishes', () => {
  publish(globals)

  expect({
    artifacts: pictures.artifactPictures(),
    previews: pictures.creaturePreviews(),
    icons: pictures.creatureIcons(),
    heroes: pictures.heroIconAtlas(),
    visited: pictures.visitedObjectPicture(),
    siege: pictures.siegePictures(),
    battle: pictures.battlePictures(),
    bounds: pictures.battleSpriteBounds(),
    complete: pictures.hasEverySpriteBounds(),
    token: pictures.shownWindowToken(),
  }).toEqual({
    artifacts: { atlas: 'artifacts', cells: globals.goonkArtifactIds },
    previews: {
      atlas: 'previews',
      rects: globals.goonkCreaturePreviewRects,
      version: 4,
    },
    icons: { atlas: 'icons', cells: globals.goonkPortraitIds, version: 5 },
    heroes: 'heroes',
    visited: 'object',
    siege: { atlas: 'walls', pieces: globals.goonkSiegePieces },
    battle: {
      planes: globals.goonkBattlePlanes,
      atlas: 'fighters',
      cells: globals.goonkBattleAtlasIds,
    },
    bounds: globals.goonkBattleSpriteBounds,
    complete: false,
    token: 9,
  })
})

it('shows the minimap of the requested level only', () => {
  publish(globals)

  expect(pictures.minimapPicture(1)).toBe('minimap')
  expect(pictures.minimapPicture(0)).toBeUndefined()
})

it('counts each new version of the creature icons', () => {
  publish({ goonkPortraitVersion: undefined })
  pictures.renewCreatureIcons()

  expect(pictures.creatureIcons().version).toBe(1)

  pictures.renewCreatureIcons()

  expect(pictures.creatureIcons().version).toBe(2)
})

it('forgets the pictures of the previous battle', () => {
  publish(globals)
  pictures.forgetBattlePictures()

  expect(pictures.battleSpriteBounds()).toEqual([])
  expect(pictures.battlePictures().planes).toBeNull()
})

it('answers without a page', () => {
  vi.stubGlobal('window', undefined)

  expect(pictures.artifactPictures()).toEqual({})
  expect(pictures.creaturePreviews()).toEqual({})
  expect(pictures.creatureIcons()).toEqual({})
  expect(pictures.battlePictures()).toEqual({})
  expect(pictures.siegePictures()).toEqual({ pieces: [] })
  expect(pictures.heroIconAtlas()).toBeUndefined()
  expect(pictures.visitedObjectPicture()).toBeUndefined()
  expect(pictures.minimapPicture(1)).toBeUndefined()
  expect(pictures.shownWindowToken()).toBeUndefined()
  expect(pictures.hasEverySpriteBounds()).toBe(true)
})
