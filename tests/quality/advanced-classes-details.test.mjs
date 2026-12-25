import { expect, it } from 'vitest'
import {
  artifactSetsMarkup,
  careerEffectsMarkup,
} from '../../web/advanced-classes-details.mjs'

const pieces = [
  { name: '<Book>', equipped: true, owned: true },
  { name: 'Orb', equipped: false, owned: true },
  { name: 'Staff', equipped: false, owned: false },
]

it.each([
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
    const view = artifactSetsMarkup(
      [
        {
          key: 'wizard',
          equipped: 3,
          pieces,
          active: [
            { key: 'extraCast', amount: 50 },
            { key: 'morale', amount: -1 },
            { key: 'bless', amount: 1 },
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
      ],
      french,
    )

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
  },
)

it('only shows growth and special rules for profiles that have them', () => {
  expect(careerEffectsMarkup(undefined, true)).toBe('')

  const defender = careerEffectsMarkup({ role: 3 }, false)

  expect(defender).not.toContain('Improves')

  const mage = {
    role: 4,
    growth: ['magic'],
    stats: [
      { key: 'defense', amount: -15 },
      { key: 'flatSpeed', amount: 1 },
      { key: 'resistSpell', amount: 20 },
    ],
  }

  expect(careerEffectsMarkup(mage, false)).toContain('Defense -15%')

  const french = careerEffectsMarkup(mage, true)

  expect(french).toContain('Points de vitesse +1')
  expect(french).toContain('Progresse avec les éliminations')
  expect(french).toContain('+15 points')
})
