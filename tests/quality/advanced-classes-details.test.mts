import { JSDOM } from 'jsdom'
import { expect, it, vi } from 'vitest'
import {
  artifactBonusView,
  artifactSetSources,
  careerEffects,
} from '../../web/advanced-classes-details.mjs'

const pieces = [
  { name: '<Book>', equipped: true, owned: true },
  { name: 'Orb', equipped: false, owned: true },
  { name: 'Staff', equipped: false, owned: false },
]

it.each<
  [
    false | true,
    'Equipped' | 'Équipé',
    'In backpack' | 'Dans le sac',
    'Missing' | 'À trouver',
    'Changed totals at 4 pieces' | 'Nouveaux totaux à 4 pièces',
    'No active set' | 'Aucun bonus',
  ]
>([
  [
    false,
    'Equipped',
    'In backpack',
    'Missing',
    'Changed totals at 4 pieces',
    'No active set',
  ],
  [
    true,
    'Équipé',
    'Dans le sac',
    'À trouver',
    'Nouveaux totaux à 4 pièces',
    'Aucun bonus',
  ],
])(
  'displays the current and upcoming set thresholds in both languages',
  (french, equipped, bag, missing, next, empty) => {
    const sets = [
      {
        key: 'wizard',
        equipped: 3,
        pieces,
        active: [
          { key: 'extraCast', amount: 50 },
          { key: 'morale', amount: -1 },
          { key: 'bless', amount: 1 },
          { key: 'unlistedEffect', amount: 2 },
        ],
        nextCount: 4,
        next: [
          { key: 'extraCast', amount: 100 },
          { key: 'morale', amount: -1 },
          { key: 'extraAttack', amount: 25 },
        ],
      },
      { key: 'dragon', equipped: 1, pieces: [], active: [], next: [] },
      { key: 'dragon', equipped: 0, pieces: [] },
    ]
    const dom = new JSDOM()

    vi.stubGlobal('document', dom.window.document)

    try {
      const cards = artifactSetSources(sets, french)
      const bonuses = sets.map((set) => artifactBonusView(set, french))
      const view = cards.outerHTML + JSON.stringify(bonuses)

      for (const label of [
        equipped,
        bag,
        missing,
        next,
        empty,
        '&lt;Book&gt;',
        '50',
        '25',
      ])
        expect(view).toContain(label)

      expect(view).not.toContain('<Book>')
      expect(view.match(/(?:army morale|moral de l’armée) -1/g)).toHaveLength(1)
    } finally {
      vi.unstubAllGlobals()
      dom.window.close()
    }
  },
)

it('only describes growth and special rules for profiles that have them', () => {
  expect(careerEffects({ role: 3 }, false)).toMatchObject({
    modifiers: '',
    growing: '',
  })

  const mage = {
    role: 4,
    growth: ['magic'],
    stats: [
      { key: 'defense', amount: -15 },
      { key: 'flatSpeed', amount: 1 },
      { key: 'resistSpell', amount: 20 },
    ],
  }

  expect(careerEffects(mage, false).modifiers).toContain('Defense -15%')

  const { modifiers, growing, unique } = careerEffects(mage, true)

  expect(modifiers).toContain('Points de vitesse +1')
  expect(growing).not.toBe('')
  expect(unique).toContain('+15 points')
  expect(careerEffects({ role: 99 }, true).unique).toBe('')
})
