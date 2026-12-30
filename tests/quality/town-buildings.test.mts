import { describe, expect, it } from 'vitest'
import {
  localizedTownBuildingName,
  townBuildingNames,
} from '../../web/town-building-names.mjs'
import { buildingFunctionSummary } from '../../web/town-building-summary.mjs'

describe('town-building-names', () => {
  it('localizes known faction buildings and falls back to translator for custom or unknown buildings', () => {
    if (townBuildingNames.goonk === undefined) {
      throw new Error('Missing Goonk buildings')
    }

    if (townBuildingNames.goonk.capitol === undefined) {
      throw new Error('Missing Goonk capitol')
    }

    expect(townBuildingNames.goonk.capitol.fr).toBe('Grand palais Goonk')
    expect(
      localizedTownBuildingName(
        { key: 'core:tavern', name: '' },
        'castle',
        'fr',
      ),
    ).toBe('Taverne')
    expect(
      localizedTownBuildingName(
        { key: 'tavern', name: '{Tavern}' },
        'castle',
        'fr',
      ),
    ).toBe('Taverne')
    expect(
      localizedTownBuildingName(
        { key: 'tavern', name: 'Taverne' },
        'castle',
        'en',
      ),
    ).toBe('Tavern')
    expect(
      localizedTownBuildingName(
        { key: 'tavern', name: 'Tavern' },
        'castle',
        'de',
      ),
    ).toBe('Tavern')
    expect(
      localizedTownBuildingName(
        { key: 'tavern', name: '{Custom Hall}' },
        'castle',
        'fr',
      ),
    ).toBe('Custom Hall')
    expect(
      localizedTownBuildingName(
        { key: 'unknown', name: '{Mystery}' },
        'unknown',
        'fr',
        (name, lang) => `${name}:${lang}`,
      ),
    ).toBe('Mystery:fr')
    expect(localizedTownBuildingName({}, 'castle', 'en')).toBe('')
  })
})

describe('town-building-summary', () => {
  it('maps every building family and faction special to functional EN and FR summaries', () => {
    expect(
      buildingFunctionSummary({ key: 'core:dwellingLvl1' }, 'castle'),
    ).toBe('Recruit new creatures')
    expect(buildingFunctionSummary({ key: 'mageGuild2' }, 'castle', 'fr')).toBe(
      'Enseigne des sorts',
    )
    expect(buildingFunctionSummary({ key: 'horde1' }, 'castle', 'en')).toBe(
      'Increase creature growth',
    )
    expect(buildingFunctionSummary({ key: 'capitol' }, 'castle', 'fr')).toBe(
      'Revenus d’or quotidiens',
    )
    expect(
      buildingFunctionSummary({ key: 'marketplace' }, 'castle', 'en'),
    ).toBe('Trade your resources')
    expect(
      buildingFunctionSummary({ key: 'resourceSilo' }, 'castle', 'fr'),
    ).toBe('Production de ressources')
    expect(buildingFunctionSummary({ key: 'fort' }, 'castle', 'en')).toBe(
      'Strengthen town defenses',
    )
    expect(buildingFunctionSummary({ key: 'castle' }, 'castle', 'fr')).toBe(
      'Défense et croissance',
    )
    expect(buildingFunctionSummary({ key: 'tavern' }, 'castle', 'en')).toBe(
      'Recruit new heroes',
    )
    expect(buildingFunctionSummary({ key: 'blacksmith' }, 'castle', 'fr')).toBe(
      'Achat de machines',
    )
    expect(buildingFunctionSummary({ key: 'shipyard' }, 'castle', 'en')).toBe(
      'Build new boats',
    )
    expect(buildingFunctionSummary({ key: 'grail' }, 'castle', 'fr')).toBe(
      'Puissants bonus permanents',
    )
    expect(
      buildingFunctionSummary({ key: 'extraCapitol' }, 'castle', 'en'),
    ).toBe('Unlock advanced evolutions')
    expect(buildingFunctionSummary({ key: 'special2' }, 'goonk', 'fr')).toBe(
      'Accélère les héros',
    )
    expect(buildingFunctionSummary({ key: 'special1' }, 'inferno', 'en')).toBe(
      'Town bonus effects',
    )
    expect(buildingFunctionSummary({ key: 'special1' }, 'unknown', 'fr')).toBe(
      'Bonus de ville',
    )
    expect(buildingFunctionSummary({}, 'castle', 'en')).toBe(
      'Town bonus effects',
    )
  })
})
