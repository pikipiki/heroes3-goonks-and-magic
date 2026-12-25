import { heroOrders } from './engine/hero-orders.mjs'
import { focusPart } from './hero-army-view.mjs'
import {
  clearSelection,
  destinationOf,
  heroArmyOf,
  heroIdOf,
  heroOf,
  isOwned,
  listedArtifacts,
  translated,
} from './hero-sheet-data.mjs'
const spellbookSlot = 17
export function createHeroArmyDockActions(
  session,
  army,
  manage,
  troopEquipment,
) {
  const {
    changeSplit: onStepSplit,
    showDetails: onInspect,
    toggleSplit: onToggleSplit,
  } = army
  function onEquipment(trigger) {
    troopEquipment.show(session.armySlot, trigger)
  }
  function onManage() {
    const troops = heroArmyOf(session)
    const { armySlot } = session
    if (troops && armySlot !== null) {
      manage(troops.id, armySlot)
    }
  }
  function onTypeSplit(rawValue) {
    army.typeSplit(Number(rawValue))
  }
  return {
    onEquipment,
    onManage,
    onInspect,
    onToggleSplit,
    onTypeSplit,
    onStepSplit,
  }
}
function heroActions(options) {
  const { command, notify, render, session } = options
  return [
    ['data-hero-espionage', () => heroOrders.spy(command, heroIdOf(session))],
    [
      'data-war-machine',
      ({ dataset }) =>
        heroOrders.setWarMachine(
          command,
          heroIdOf(session),
          Number(dataset['warMachine']),
          Number(dataset['warMachineActive']),
        ),
    ],
    [
      'data-henchman-action',
      ({ dataset }) => {
        const { henchmanPending, state } = session
        const hero = state.heroWindow
        const locked = !!henchmanPending || !state.turn
        if (!hero?.henchman || locked || !isOwned(hero)) return
        const { revision } = hero.henchman
        session.henchmanPending = { hero: hero.id, revision }
        heroOrders.commandHenchman(command, hero.id, {
          action: Number(dataset['henchmanAction']),
          slot: Number(dataset['henchmanSlot'] ?? -1),
          creature: Number(dataset['henchmanCreature'] ?? -1),
          revision,
        })
        render()
      },
    ],
    [
      'data-hero-combine',
      (button) => {
        const { selected } = session
        if (selected === null || heroOf(session).picked) return
        button.disabled = true
        const combination = Number(button.dataset['heroCombine'])
        heroOrders.combineArtifact(
          command,
          heroIdOf(session),
          selected,
          combination,
        )
      },
    ],
    [
      'data-hero-source-rebalance',
      () => {
        heroOrders.refreshArtifacts(command, heroIdOf(session))
        notify(
          translated(
            'Artifact refresh requested.',
            'Actualisation des bonus demandée.',
          ),
        )
      },
    ],
  ]
}
function sheetActions(options) {
  const { army, command, render, session } = options
  return [
    [
      'data-hero-upgrade-all',
      () => {
        const troops = heroArmyOf(session)
        if (troops) options.onUpgradeAll(troops.id)
      },
    ],
    ['data-hero-commander', () => heroOrders.openCommander(command)],
    ['data-hero-classic', options.showClassic],
    ['data-hero-close', () => heroOrders.close(command)],
    [
      'data-hero-tab',
      ({ dataset }) => {
        session.destination = null
        session.tab = String(dataset['heroTab'])
        clearSelection(session)
        render()
      },
    ],
    [
      'data-army-slot',
      ({ dataset }, { target }) =>
        army.pressSlot(
          Number(dataset['armySlot']),
          target instanceof Element && !!target.closest('.hero-army-slot-art'),
        ),
    ],
  ]
}
function artifactActions(options) {
  const { command, panel, render, session, swapReturn } = options
  let pickedSource = null
  const isReadableSpellbook = (slot) =>
    slot === spellbookSlot &&
    !!listedArtifacts(session).find((artifact) => artifact.slot === slot)
      ?.name &&
    (!isOwned(heroOf(session)) || !!session.state.turn)
  return [
    [
      'data-hero-slot',
      ({ dataset }) => {
        if (session.confirming) return
        const slot = Number(dataset['heroSlot'])
        if (heroOf(session).picked) {
          session.destination = slot
          render()
          focusPart(panel, '[data-hero-confirm-move]:not([disabled])')
        } else if (isReadableSpellbook(slot))
          heroOrders.pressArtifact(command, slot)
        else {
          session.selected = slot
          render()
        }
      },
    ],
    [
      'data-hero-move',
      () => {
        const { selected } = session
        if (selected === null) return
        pickedSource = selected
        heroOrders.pressArtifact(command, selected)
      },
    ],
    [
      'data-hero-confirm-move',
      () => {
        const target = destinationOf(session)
        if (!target) return
        swapReturn.begin(pickedSource, target, heroOf(session).picked?.name)
        session.destination = null
        session.selected = null
        session.confirming = true
        render()
        heroOrders.pressArtifact(command, target.slot)
      },
    ],
    [
      'data-hero-cancel',
      () => {
        session.destination = null
        session.selected = null
        render()
        heroOrders.returnHeldArtifact(command)
      },
    ],
  ]
}
export const createSheetActions = (options) => [
  ...heroActions(options),
  ...sheetActions(options),
  ...artifactActions(options),
]
