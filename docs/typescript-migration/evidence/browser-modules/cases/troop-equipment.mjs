import { dialogCases } from '../dialog-inputs.mjs'
import { atlasGlobals } from '../progression-inputs.mjs'

const item = (id) => ({
  id,
  icon: id,
  name: `Item ${id} & <b>`,
  description: id % 2 ? `{Rule} ${id}` : undefined,
})

const createInventory = ({ pick }) =>
  [3, 5, 8].map((id) => ({
    ...item(id),
    backpackSlot: 16 + id,
    allowed: pick([true, true, false, undefined]),
  }))

function createTroop(random, slot) {
  const { pick } = random
  return {
    slot,
    name: pick(['Pike & <b>', 'Imp', undefined]),
    attack: 4,
    defense: 5,
    health: 10,
    speed: 6,
    shooter: pick([true, false]),
    magicDamageReduction: pick([undefined, 0, 20]),
    physicalDamageBonus: pick([undefined, 0, 20]),
    rangedDamageBonus: pick([undefined, 0, 20]),
    canRemove: pick([true, true, false]),
    equipped: pick([null, undefined, item(3), item(4)]),
    inventory: pick([createInventory(random), createInventory(random), []]),
  }
}

function createEquipment(random) {
  const { next, pick } = random
  const troops = (...slots) => slots.map((slot) => createTroop(random, slot))
  return {
    heroId: pick([4, 4, 4, 4, 9]),
    canAct: next(6) > 0,
    troops: pick([troops(0, 1, 4), troops(0, 1, 4), troops(1), [], undefined]),
  }
}

const calm = (random) => ({
  mode: 'hero',
  troopEquipment: {
    heroId: 4,
    canAct: true,
    troops: [0, 2].map((slot) => createTroop(random, slot)),
  },
})

const createState = (random) => ({
  mode: random.pick(['hero', 'hero', 'hero', 'town']),
  troopEquipment: random.pick([
    createEquipment(random),
    createEquipment(random),
    undefined,
    null,
  ]),
})

const scenario = {
  markup: '<button data-opener>Open</button><section></section>',
  globals: atlasGlobals,
  create(module, { stage, command, note, random }) {
    const equipment = module.createTroopEquipment({
      root: stage.querySelector('section'),
      command,
    })
    let state = calm(random)
    return {
      show: equipment.show,
      paint: () => note('paint', equipment.paint()),
      refresh: (next) => {
        state = next ?? { ...state }
        equipment.update(state)
      },
    }
  },
  start: (dialog, random) => [
    () => dialog.refresh(calm(random)),
    () => document.querySelector('[data-opener]').focus(),
    () =>
      dialog.show(
        random.next(4),
        random.pick([undefined, document.querySelector('[data-opener]')]),
      ),
  ],
  answer: (dialog, random) =>
    dialog.refresh(random.pick([calm, createState])(random)),
  finish: (dialog) => dialog.refresh({ mode: 'map' }),
  steps: (dialog, random) => [
    () => dialog.refresh(),
    () => dialog.refresh(createState(random)),
    () => dialog.refresh(calm(random)),
    () => dialog.refresh(calm(random)),
    () => dialog.show(random.next(4)),
    () => dialog.paint(),
    () => dialog.paint(),
    () => random.next(4) || document.querySelector('[data-opener]')?.remove(),
  ],
}

export default dialogCases(300, scenario)
