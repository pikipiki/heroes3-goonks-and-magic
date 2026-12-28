import { expect, it } from 'vitest'

import { battleActorFocus } from '../../generated/web/battle-actor-focus.mjs'
import { battlePanAvailable } from '../../generated/web/battle-pan-availability.mjs'
import { battlePanelVisibility } from '../../generated/web/battle-panel-visibility.mjs'
import {
  activePortraitBattle,
  orientedBattleView,
} from '../../generated/web/battle-view-orientation.mjs'
import { validRecruitmentQuantity } from '../../generated/web/recruitment-quantity.mjs'

const ORIGIN = { x: 0, y: 0 }
const ACTOR = { x: 2, y: 7, name: 'Archer' }

it('uses the engine focus only when a troop can be followed', () => {
  expect(battleActorFocus(null, ORIGIN)).toBeUndefined()
  expect(battleActorFocus(undefined, undefined)).toBeUndefined()
  expect(battleActorFocus(ACTOR, null)).toBe(ACTOR)
  expect(battleActorFocus(ACTOR, ORIGIN)).toBe(ORIGIN)
})

it('allows a drag only when the engine camera is idle and the mobile view permits it', () => {
  expect(battlePanAvailable(true, true, true)).toBe(false)
  expect(battlePanAvailable(false, true, false)).toBe(true)
  expect(battlePanAvailable(false, false, true)).toBe(true)
  expect(battlePanAvailable(false, false, false)).toBe(false)
})

it('shows combat controls only in battle when the target picker is closed', () => {
  expect(battlePanelVisibility('battle', false)).toEqual({
    inBattle: true,
    visible: true,
  })
  expect(battlePanelVisibility('battle', true)).toEqual({
    inBattle: true,
    visible: false,
  })
  expect(battlePanelVisibility('campaign', false)).toEqual({
    inBattle: false,
    visible: false,
  })
  expect(battlePanelVisibility('menu', true)).toEqual({
    inBattle: false,
    visible: false,
  })
})

it('treats a square battle view as landscape and respects the portrait toggle', () => {
  expect(activePortraitBattle(true, 390, 844, true)).toBe(true)
  expect(activePortraitBattle(false, 390, 844, true)).toBe(false)
  expect(activePortraitBattle(true, 390, 390, true)).toBe(false)
  expect(activePortraitBattle(true, 390, 844, false)).toBe(false)
  expect(orientedBattleView(390, 844, 'close')).toBe('whole')
  expect(orientedBattleView(390, 390, 'close')).toBe('close')
  expect(orientedBattleView(844, 390, 'whole')).toBe('whole')
})

it('accepts a whole recruitment quantity up to and including the available maximum', () => {
  expect(validRecruitmentQuantity('', 0)).toBe(0)
  expect(validRecruitmentQuantity(' 2 ', 2)).toBe(2)
  expect(validRecruitmentQuantity('1', undefined)).toBeUndefined()
  expect(validRecruitmentQuantity('4', 3)).toBeUndefined()
  expect(validRecruitmentQuantity('-1', 4)).toBeUndefined()
  expect(validRecruitmentQuantity('1.5', 4)).toBeUndefined()
  expect(validRecruitmentQuantity('two', 4)).toBeUndefined()
})
