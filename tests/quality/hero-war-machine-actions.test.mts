import { expect, it, vi } from 'vitest'
import { createHeroWarMachineActions } from '../../generated/web/hero-war-machine-actions.mjs'
import { createHeroSession } from '../../src/browser/hero-sheet-data.mts'
import type { HeroWindow } from '../../src/browser/hero-sheet-data.mts'

const MACHINE_ARTIFACT = 42
const CAPTURED_ARTIFACT = 44
const HERO: HeroWindow = {
  id: 21,
  slots: [],
  backpack: [],
  warMachines: [
    { name: 'Ballista', artifact: MACHINE_ARTIFACT, active: true },
    { name: 'First Aid Tent', discard: CAPTURED_ARTIFACT },
  ],
}

function prepareMachineControls(heroWindow: HeroWindow = HERO) {
  const command = vi.fn()
  const session = createHeroSession()

  session.tab = 'war-machines'
  session.state = { mode: 'hero', turn: true, heroWindow }

  const controls = createHeroWarMachineActions({ session, command })

  return { session, command, controls }
}

it('uses the last acknowledged participation rather than writing it locally', () => {
  const { session, command, controls } = prepareMachineControls()

  controls.changeParticipation(MACHINE_ARTIFACT, true)
  controls.changeParticipation(MACHINE_ARTIFACT, false)

  expect(command).toHaveBeenCalledExactlyOnceWith(
    117,
    HERO.id,
    MACHINE_ARTIFACT,
    0,
  )
  expect(session.state.heroWindow).toBe(HERO)

  const receipt = {
    ...HERO,
    warMachines: [
      { name: 'Ballista', artifact: MACHINE_ARTIFACT, active: false },
    ],
  }

  session.state = { ...session.state, heroWindow: receipt }
  controls.changeParticipation(MACHINE_ARTIFACT, true)

  expect(command).toHaveBeenCalledTimes(2)
  expect(command).toHaveBeenLastCalledWith(117, HERO.id, MACHINE_ARTIFACT, 1)
})

it('requests native destruction only for a machine with that capability', () => {
  const { session, command, controls } = prepareMachineControls()

  controls.requestDestruction(MACHINE_ARTIFACT)
  controls.changeParticipation(CAPTURED_ARTIFACT, true)
  controls.requestDestruction(CAPTURED_ARTIFACT)

  expect(command).toHaveBeenCalledExactlyOnceWith(
    117,
    HERO.id,
    CAPTURED_ARTIFACT,
    2,
  )
  expect(session.state.heroWindow).toBe(HERO)
})

it('refuses delayed actions after a tab change or while an artefact is held', () => {
  const { session, command, controls } = prepareMachineControls()

  session.tab = 'worn'
  controls.changeParticipation(MACHINE_ARTIFACT, false)
  session.tab = 'war-machines'
  session.state = {
    ...session.state,
    heroWindow: { ...HERO, picked: { name: 'Helm' } },
  }
  controls.requestDestruction(CAPTURED_ARTIFACT)

  expect(command).not.toHaveBeenCalled()
})
