import { afterEach, describe, expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { contextualBattleAction } from '../../web/battle-action.mjs'
import {
  canInspectBattle,
  describeBattleInspection,
  inspectionUnits,
} from '../../web/battle-inspection.mjs'
import { fortPreviewSources } from '../../web/creature-preview-source.mjs'
import { highScorePresentation } from '../../web/high-score-presentation.mjs'
import {
  BATTLE_REGION,
  TOWN_REGION,
  affordable,
  battleHex,
  buildReason,
  fitRegion,
  fitTown,
  mapDrag,
  scenePoint,
} from '../../web/mobile-layout.mjs'

afterEach(() => {
  localeSession.language = 'en'
})

describe('battle-action and battle-inspection', () => {
  it('resolves contextual battle actions for spell targeting, creature casts, and melee moves', () => {
    checkContextualActions()
  })

  it('filters inspectable stacks and renders escaped FR and EN battle inspection markup', () => {
    expect(canInspectBattle({ mode: 'battle', canAct: true })).toBe(true)
    expect(canInspectBattle({ mode: 'battle', canEndTactics: true })).toBe(true)
    expect(
      canInspectBattle({ mode: 'battle', manualControl: false, canAct: true }),
    ).toBe(false)
    expect(canInspectBattle({ mode: 'map', canAct: true })).toBe(false)

    expect(inspectionUnits({})).toEqual([])

    const state = {
      mode: 'battle',
      canAct: true,
      battleUnits: [
        {
          stackId: 1,
          name: 'Pikeman <A>',
          count: 10,
          currentHealth: 8,
          maximumHealth: 10,
          enemy: false,
        },
        { stackId: 2, name: 'Imp & "B"', count: 5, health: 4, enemy: true },
        { stackId: 3, name: null, count: 1, enemy: true },
        { stackId: -1, name: 'Dead', count: 5 },
        { stackId: 4, name: 'Zero', count: 0 },
      ],
    }

    expect(inspectionUnits(state)).toHaveLength(3)

    localeSession.language = 'fr'

    const french = describeBattleInspection(
      state,
      (unit) => `/portrait-${unit.stackId}.png`,
    )
    const [allies, enemies] = french.groups

    expect(french.helpText).toContain('Choisis une créature')

    if (allies === undefined) {
      throw new Error('Missing allies')
    }

    if (enemies === undefined) {
      throw new Error('Missing enemies')
    }

    expect(allies.title).toBe('Alliés')
    expect(enemies.title).toBe('Ennemis')
    expect(allies.entries[0]).toMatchObject({
      name: 'Pikeman <A>',
      summary: '× 10 · 8/10 PV',
      artwork: { kind: 'image', source: '/portrait-1.png' },
    })
    expect(enemies.entries[0]).toMatchObject({
      name: 'Imp & "B"',
      summary: '× 5 · 4/4 PV',
    })

    if (enemies.entries[1] === undefined) {
      throw new Error('Missing enemies.entries[1]')
    }

    expect(enemies.entries[1].summary).toBe('× 1 · 0/0 PV')

    localeSession.language = 'en'

    const englishDisabled = describeBattleInspection({
      ...state,
      canAct: false,
    })

    expect(englishDisabled.helpText).toBe(
      'Details are available when you can act.',
    )
    expect(englishDisabled.canInspect).toBe(false)
    expect(englishDisabled.inspectLabel).toBe('View details')

    localeSession.language = 'fr'

    expect(
      describeBattleInspection({ ...state, canAct: false }).helpText,
    ).toContain('Les fiches seront disponibles')

    localeSession.language = 'en'

    expect(describeBattleInspection(state).helpText).toContain(
      'Choose a creature to open its details.',
    )
  })
})

describe('mobile-layout, creature-preview-source, and high-score-presentation', () => {
  it('fits regions, converts scene points, evaluates town build rules, and snaps battle hexes', () => {
    checkSceneGeometry()
  })

  it('orders fort preview sources and formats FR and EN high-score presentations', () => {
    const uploaded = new Set(['live', 2])

    expect(
      fortPreviewSources(
        [{ id: 1, previewKey: 'live' }, { id: 3 }, { id: 2 }],
        uploaded,
      ).map((item) => item.id),
    ).toEqual([3, 1, 2])
    expect(fortPreviewSources(null, uploaded)).toEqual([])

    const winEn = highScorePresentation({
      won: true,
      queryId: 9,
      name: 'Map',
      campaign: true,
      completedScenarios: 3,
      days: 12,
      score: 450,
      unranked: true,
      playerName: 'Ada',
    })

    expect(winEn.title).toBe('Victory!')
    expect(winEn.lines).toEqual([
      'Map',
      '3 scenarios completed',
      '12 days · Score: 450',
      'Game with cheats',
    ])
    expect(winEn.scriptDialog).toMatchObject({
      inputLabel: 'Name',
      draft: { text: 'Ada', selection: 0 },
    })

    const winFr = highScorePresentation(
      {
        won: true,
        queryId: 2,
        name: 'Carte',
        campaign: true,
        completedScenarios: 2,
        days: 5,
        score: 100,
        unranked: true,
      },
      'fr',
    )

    expect(winFr.title).toBe('Victoire !')
    expect(winFr.lines).toEqual([
      'Carte',
      '2 scénarios terminés',
      '5 jours · Score : 100',
      'Partie avec codes de triche',
    ])

    if (winFr.scriptDialog === undefined) {
      throw new Error('Missing winFr.scriptDialog')
    }

    expect(winFr.scriptDialog.draft.text).toBe('')

    expect(
      highScorePresentation({ won: false, days: 4, score: 50 }, 'fr'),
    ).toMatchObject({ title: 'Défaite', lines: ['4 jours · Score : 50'] })
    expect(
      highScorePresentation({ won: false, days: 4, score: 50 }, 'en'),
    ).toMatchObject({ title: 'Defeat', lines: ['4 days · Score: 50'] })
  })
})

function checkSceneGeometry(): void {
  const fitted = fitRegion(400, 300, BATTLE_REGION)

  expect(fitted).toMatchObject({
    x: 0,
    y: 0,
    w: 800,
    h: 600,
    scale: 0.5,
    dx: 0,
    dy: 0,
  })

  const zoomed = fitRegion(400, 300, BATTLE_REGION, 2, { x: 100, y: 50 })

  expect(zoomed.scale).toBe(1)
  expect(scenePoint(200, 150, fitted)).toEqual({ x: 400, y: 300 })
  expect(scenePoint(-1, 10, fitted)).toBeNull()
  expect(scenePoint(500, 10, fitted)).toBeNull()

  expect(buildReason(6)).toBe('Ressources insuffisantes')
  expect(buildReason(999)).toBe('Prérequis non remplis')
  expect(affordable({ count: 5, cost: [2, 0, 100] }, [6, 0, 250])).toBe(2)
  expect(affordable({ count: 4, cost: [1] })).toBe(0)
  expect(affordable({ count: -2 })).toBe(0)

  expect(mapDrag(20, -10, 2)).toEqual({ x: -10, y: 5 })
  expect(battleHex({ x: 102, y: 112 })).toEqual({ x: 102, y: 112 })
  expect(fitTown(400, 300, undefined, true).w).toBe(TOWN_REGION.w)
  expect(fitTown(400, 300, { x: 400, y: 187 }).scale).toBeGreaterThan(0.5)
}

function checkContextualActions(): void {
  expect(
    contextualBattleAction(
      {
        spellTargeting: true,
        selectedSpell: 'Slow',
        battleCells: [{ x: 10, y: 10, hex: 42, spellTarget: true }],
      },
      { x: 12, y: 10 },
    ),
  ).toEqual({ label: 'Cast Slow', enabled: true, hex: 42 })
  expect(contextualBattleAction({ spellTargeting: true }, null)).toEqual({
    label: 'Cast spell',
    enabled: false,
    hex: undefined,
  })

  expect(
    contextualBattleAction(
      { battleCells: [{ x: 20, y: 20, hex: 11, actionLabel: 'Attack' }] },
      { x: 20, y: 20 },
    ),
  ).toEqual({ label: 'Attack', enabled: true, hex: 11 })
  expect(
    contextualBattleAction(
      {
        creatureCanCast: true,
        creatureSpellName: 'Cure',
        battleUnits: [{ enemy: false, x: 50, y: 50 }],
      },
      { x: 52, y: 50 },
    ),
  ).toEqual({ label: 'Cast Cure', enabled: false, hex: undefined })
  expect(contextualBattleAction({}, { x: 1, y: 1 })).toEqual({
    label: 'Move',
    enabled: false,
    hex: undefined,
  })
}
