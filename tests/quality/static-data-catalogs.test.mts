import { it, expect } from 'vitest'
import { townBuildingArt } from '../../web/town/building-art.mjs'
import spellIconsData from '../../web/spell-icons-data.mjs'
import { townBuildingCrops } from '../../web/town-building-crops.mjs'
import { buildingSizes } from '../../web/town-building-sizes.mjs'
import temporaryStartup from '../../web/temporary-startup.mjs'
import goonkHeroPortraits from '../../web/goonk-hero-portraits-data.mjs'
import goonkHdPortraits from '../../web/goonk-hd-portraits-data.mjs'
import { campaignMovieMedia } from '../../web/campaign-movie-data.mjs'
import { campaignMedia } from '../../web/campaign-media-data.mjs'
import { eighthTownArt } from '../../web/town/eighth/building-art.mjs'
import {
  combatRules,
  damageSpells,
} from '../../web/creature-combat-profiles-data.mjs'

it('validates town building art, crops and sprite size tables', () => {
  expect(Object.keys(townBuildingArt)).toContain('castle')

  for (const buildings of Object.values(townBuildingArt)) {
    for (const entry of Object.values(buildings)) {
      expect(entry.width).toBeGreaterThan(0)
      expect(entry.height).toBeGreaterThan(0)
    }
  }

  expect(Object.keys(townBuildingCrops)).toContain('goonk')

  for (const faction of Object.values(townBuildingCrops)) {
    for (const bounds of Object.values(faction)) {
      expect(bounds).toHaveLength(4)
      expect(bounds[2]).toBeGreaterThan(0)
      expect(bounds[3]).toBeGreaterThan(0)
    }
  }

  expect(Object.keys(buildingSizes)).toContain('capitol')

  for (const [width, height] of Object.values(buildingSizes)) {
    expect(width).toBeGreaterThan(0)
    expect(height).toBeGreaterThan(0)
  }
})

it('validates spell icon, startup, hero portrait and campaign movie catalogs', () => {
  const spellKeys = Object.keys(spellIconsData)

  expect(spellKeys.length).toBeGreaterThan(50)

  if (spellKeys[0] === undefined) {
    throw new Error('Missing spell icon key')
  }

  expect(spellIconsData[spellKeys[0]]).toMatch(/^data:image\/png;base64,/)

  expect(Array.isArray(temporaryStartup)).toBe(true)
  expect(temporaryStartup.length).toBeGreaterThan(100)

  if (temporaryStartup[0] === undefined) {
    throw new Error('Missing startup entry')
  }

  expect(typeof temporaryStartup[0][0]).toBe('string')
  expect(typeof temporaryStartup[0][1]).toBe('number')

  expect(goonkHeroPortraits['Goonk Guardian']).toBe('goonk:paingpaing')
  expect(goonkHeroPortraits['Gardien des Goonks']).toBe('goonk:paingpaing')

  expect(campaignMovieMedia['cmp.res/11_out.avi']).toMatchObject({
    width: 160,
    height: 120,
    frames: 6,
    fps: 15,
  })
  expect(Object.keys(campaignMedia).length).toBeGreaterThan(10)
  expect(Object.keys(eighthTownArt)).toContain('castle')
  expect(Object.keys(goonkHdPortraits)).toContain('paingpaing')
  expect(combatRules.moraleDiceSize).toBe(24)

  if (damageSpells.magicarrow === undefined) {
    throw new Error('Missing magic arrow spell')
  }

  expect(damageSpells.magicarrow.power).toBe(10)
})
