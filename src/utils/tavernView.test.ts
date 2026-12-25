import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { tavernView } from './tavernView'
import type { TavernState } from '../browser/engine/tavern-schema.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { MessageKey } from '../i18n/messages'
import type { TavernView } from './tavernView.types'

const AREA = { x: 1, y: 2, w: 3, h: 4 }
const OFFER = { cost: 12500, canRecruit: true }
const GUESTS = {
  1: { id: 9, name: '{Ryland}', className: 'Ranger', level: 4 },
}

function describe(state: TavernState, language: Language = 'en'): TavernView {
  function translate(messageKey: MessageKey): string {
    return readMessage(messageKey, language)
  }

  return tavernView(state, { language, translate })
}

it('describes the heroes, the price and the entrances', () => {
  const tavern = { ...OFFER, invite: AREA, rumor: '{Gold} here' }
  const state = { turn: true, tavern, tavernHeroes: GUESTS }

  expect(describe(state)).toEqual({
    price: '12,500 gold per hero',
    guests: [
      {
        place: 1,
        heroId: 9,
        name: 'Ryland',
        description: 'Ranger · Lv. 4',
      },
    ],
    canRecruit: true,
    entrances: [{ name: 'invite', area: AREA }],
    refusal: '',
    rumor: 'Gold here',
  })
  expect(describe(state, 'fr')).toMatchObject({
    price: '12\u202f500 or par héros',
    guests: [{ description: 'Ranger · Niv. 4' }],
  })
})

it.each<readonly [string, TavernState, string]>([
  [
    'another turn',
    { tavern: OFFER, tavernHeroes: GUESTS },
    'You can recruit on your turn.',
  ],
  ['an open offer', { turn: true, tavern: OFFER, tavernHeroes: GUESTS }, ''],
  ['an empty tavern', { turn: true }, ''],
  [
    'an unknown reason',
    { turn: true, tavernHeroes: GUESTS },
    'Recruitment unavailable.',
  ],
  [
    'a reason of the engine',
    {
      turn: true,
      tavern: { cost: 1, canRecruit: false, recruitReason: '{No} room' },
      tavernHeroes: GUESTS,
    },
    'No room',
  ],
])('explains the refusal for %s', (_situation, state, refusal) => {
  expect(describe(state).refusal).toBe(refusal)
})
