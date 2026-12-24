import { townAction } from './scene-action.mjs'
import { townWarMachineIcon } from './town-action-icons.mjs'
const isBlacksmith = ({ built, key }) =>
  !!built && String(key).split(':').at(-1) === 'blacksmith'
export function townActions(state, wording) {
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
export const townExitActions = (state, wording) => [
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
