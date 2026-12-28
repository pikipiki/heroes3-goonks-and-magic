import { heroOrders } from './engine/hero-orders.mjs'
import { isOwned } from './hero-sheet-data.mjs'
import type { HeroSession, HeroWindow } from './hero-sheet-data.mjs'
import type {
  HeroWarMachineActionOptions,
  HeroWarMachineActions,
} from './hero-war-machine-actions.types.mjs'

const ASK_TO_DESTROY = 2

function heroWithMachineControls(session: HeroSession): HeroWindow | undefined {
  const { mode, heroWindow, turn } = session.state
  const machineTabIsOpen = mode === 'hero' && session.tab === 'war-machines'
  if (!machineTabIsOpen || !heroWindow) {
    return undefined
  }

  const mayManage = turn && isOwned(heroWindow)
  if (!mayManage || heroWindow.picked) {
    return undefined
  }

  return heroWindow
}

export function createHeroWarMachineActions({
  session,
  command,
}: HeroWarMachineActionOptions): HeroWarMachineActions {
  function changeParticipation(artifact: number, active: boolean): void {
    const hero = heroWithMachineControls(session)
    if (!hero) {
      return
    }

    const machine = hero.warMachines?.find(
      (entry) => entry.artifact === artifact,
    )
    if (!machine || Boolean(machine.active) === active) {
      return
    }

    heroOrders.setWarMachine(command, hero.id, artifact, active ? 1 : 0)
  }

  function requestDestruction(artifact: number): void {
    const hero = heroWithMachineControls(session)
    if (!hero) {
      return
    }

    const canDiscard = hero.warMachines?.some(
      (entry) => entry.discard === artifact,
    )
    if (canDiscard) {
      heroOrders.setWarMachine(command, hero.id, artifact, ASK_TO_DESTROY)
    }
  }

  return { changeParticipation, requestDestruction }
}
