import { townAction, type SceneAction, type Wording } from './scene-action.mjs'
import { townWarMachineIcon, type WarMachine } from './town-action-icons.mjs'

interface TownBuilding {
  readonly built?: boolean
  readonly key?: unknown
}

export interface TownActionsState {
  readonly townCommanderRecruitment?: unknown
  readonly buildings?: readonly TownBuilding[]
  readonly townWarMachine?: (WarMachine & { readonly name?: string }) | null
}

const isBlacksmith = ({ built, key }: TownBuilding) =>
  !!built && String(key).split(':').at(-1) === 'blacksmith'

export function townActions(
  state: TownActionsState,
  wording: Wording,
): readonly SceneAction[] {
  const commander = townAction(
    'hire-commander',
    wording('Engager un commandant', 'Hire a commander'),
    'heroes',
  )

  return [
    townAction('town-fort', wording('Recrutement', 'Recruitment hall'), 'hall'),
    townAction('army', wording('Armées', 'Armies'), 'armies'),
    townAction('build', wording('Construire', 'Build'), 'build'),
    townAction(
      'recruit-heroes',
      wording('Recruter des héros', 'Recruit heroes'),
      'heroes',
    ),
    townAction(
      'town-guild',
      wording('Guilde des mages', 'Mage guild'),
      'guild',
    ),
    townAction('town-market', wording('Marché', 'Marketplace'), 'market'),
    ...(state.townCommanderRecruitment ? [commander] : []),
  ]
}

export const townExitActions = (
  state: TownActionsState,
  wording: Wording,
): readonly SceneAction[] => [
  {
    action: 'town-blacksmith',
    label:
      state.townWarMachine?.name || wording('Machine de guerre', 'War machine'),
    townIcon: townWarMachineIcon(state.townWarMachine),
    machine: true,
    disabled: !state.buildings?.some(isBlacksmith),
  },
  { action: 'back', label: wording('Retour', 'Back') },
]
