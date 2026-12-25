import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { campaignSetupView } from './campaignSetupView'
import type { CampaignSetupData } from '../browser/engine/campaign-setup-schema.mjs'
import type { MessageKey } from '../i18n/messages'
import type { CampaignSetupView } from './campaignSetupView.types'

const CAMPAIGN: CampaignSetupData = {
  name: 'Castle',
  selected: 0,
  scenarioName: 'Dragon Pass',
  scenarioDescription: '{Defend} the coast',
  difficulty: 1,
  canStart: true,
  scenarios: [
    { id: 0, name: 'Dragon Pass', available: true, completed: true },
    { id: 1, name: 'Tower', available: true },
    { id: 2, name: 'map.third', available: false },
  ],
}

function translate(messageKey: MessageKey): string {
  return readMessage(messageKey, 'fr')
}

function viewOf(changes: Partial<CampaignSetupData>): CampaignSetupView {
  return campaignSetupView(
    { ...CAMPAIGN, ...changes },
    { language: 'fr', translate },
  )
}

it('lists the scenarios with their progress', () => {
  expect(viewOf({}).chapters).toEqual([
    {
      value: '0',
      label: 'Dragon Pass · Terminé',
      disabled: false,
      isProperName: true,
    },
    { value: '1', label: 'Tower', disabled: false, isProperName: true },
    {
      value: '2',
      label: 'Scénario 3 · Verrouillé',
      disabled: true,
      isProperName: false,
    },
  ])
})

it('removes the marks of the engine from the texts', () => {
  const view = viewOf({
    bonuses: [{ id: 0, description: '{Gold}' }, { id: 1 }],
  })

  expect(view.description).toBe('Defend the coast')
  expect(view.bonuses).toEqual([
    { id: 0, label: 'Gold' },
    { id: 1, label: 'Bonus 2' },
  ])
  expect(view.bonusHelp).toBe('Choisis un bonus pour activer le lancement.')
})

it('says when no bonus is needed', () => {
  expect(viewOf({}).bonusHelp).toBe(
    'Aucun bonus de départ n’est requis pour ce scénario.',
  )
})

it.each([
  [4, 'Impossible · Définie par la campagne'],
  [99, 'Normal · Définie par la campagne'],
])('names the difficulty %i set by the campaign', (difficulty, expected) => {
  expect(viewOf({ difficulty }).fixedLevel).toBe(expected)
})

it('lets the player choose the difficulty', () => {
  expect(viewOf({ chooseDifficulty: true }).fixedLevel).toBeUndefined()
})
