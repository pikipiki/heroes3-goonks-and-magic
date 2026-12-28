import { heroOrders } from './engine/hero-orders.mjs'
import { focusPart } from './hero-army-view.mjs'
import {
  ASSEMBLE_ARTIFACT,
  DISASSEMBLE_ARTIFACT,
  selectedArtifact,
  showsArtifactCard,
} from './hero-artifact-card-model.mjs'
import {
  destinationOf,
  heroIdOf,
  heroOf,
  isOwned,
  listedArtifacts,
} from './hero-sheet-data.mjs'
import type { HeroArtifactCombination } from '../components/hero/HeroArtifactCard/HeroArtifactCard.types'
import type {
  HeroArtifactActionOptions,
  HeroArtifactInteraction,
} from './hero-artifact-actions.types.mjs'
import type { HeroArtifactActions } from './hero-artifact-card.types.mjs'

const SPELLBOOK_SLOT = 17

function isCurrent(
  panel: HTMLElement,
  session: HeroArtifactActionOptions['session'],
): boolean {
  return panel.isConnected && showsArtifactCard(session)
}

function canMove(
  panel: HTMLElement,
  session: HeroArtifactActionOptions['session'],
): boolean {
  const hero = heroOf(session)
  const ownsTurn = isOwned(hero) && session.state.turn

  return isCurrent(panel, session) && Boolean(ownsTurn) && !hero.picked
}

function createArtifactSelection({
  session,
  panel,
  command,
  render,
}: HeroArtifactActionOptions): HeroArtifactActions['selectSlot'] {
  function selectSlot(slot: number): void {
    if (!isCurrent(panel, session) || session.confirming) {
      return
    }

    const hero = heroOf(session)
    if (hero.picked) {
      session.destination = slot
      render()
      focusPart(panel, '[data-hero-confirm-move]:not([disabled])')

      return
    }

    const artifact = listedArtifacts(session).find(
      (candidate) => candidate.slot === slot,
    )
    const hasSpellbook = slot === SPELLBOOK_SLOT && Boolean(artifact?.name)
    const canRead = !isOwned(hero) || session.state.turn
    if (hasSpellbook && canRead) {
      heroOrders.pressArtifact(command, slot)

      return
    }

    session.selected = slot
    render()
  }

  return selectSlot
}

function createMovementActions(
  options: HeroArtifactActionOptions,
  interaction: HeroArtifactInteraction,
): Omit<HeroArtifactActions, 'selectSlot'> {
  const { session, panel, command, swapReturn, render, refreshArtifactCard } =
    options

  function combinationPending(): boolean {
    return interaction.combining
  }

  function resetCombination(): void {
    interaction.combining = false
  }

  function move(): void {
    const artifact = selectedArtifact(session)
    const blocked = artifact?.locked || artifact?.movable === false
    const canPress = !blocked && canMove(panel, session)
    if (!artifact?.name || !canPress) {
      return
    }

    interaction.pickedSource = artifact.slot
    heroOrders.pressArtifact(command, artifact.slot)
  }

  function combine(kind: HeroArtifactCombination): void {
    const artifact = selectedArtifact(session)
    const availableKind = artifact?.canDisassemble
      ? DISASSEMBLE_ARTIFACT
      : ASSEMBLE_ARTIFACT
    const available = artifact?.canDisassemble || artifact?.canAssemble
    const validKind = available && availableKind === kind
    if (!artifact?.name || !validKind) {
      return
    }

    if (interaction.combining || !canMove(panel, session)) {
      return
    }

    interaction.combining = true
    refreshArtifactCard()
    heroOrders.combineArtifact(command, heroIdOf(session), artifact.slot, kind)
  }

  function confirm(): void {
    const target = destinationOf(session)
    const canConfirm = isCurrent(panel, session) && !session.confirming
    if (!target || !canConfirm) {
      return
    }

    swapReturn.begin(
      interaction.pickedSource,
      target,
      heroOf(session).picked?.name,
    )
    session.destination = null
    session.selected = null
    session.confirming = true
    render()
    heroOrders.pressArtifact(command, target.slot)
  }

  function cancel(): void {
    const hero = heroOf(session)
    const isHolding = Boolean(hero.picked) && isOwned(hero)
    const canCancel = isCurrent(panel, session) && !session.confirming
    if (!canCancel || !isHolding) {
      return
    }

    session.destination = null
    session.selected = null
    render()
    heroOrders.returnHeldArtifact(command)
  }

  return {
    move,
    confirm,
    cancel,
    combine,
    combinationPending,
    resetCombination,
  }
}

export function createHeroArtifactActions(
  options: HeroArtifactActionOptions,
): HeroArtifactActions {
  const interaction = { pickedSource: null, combining: false }
  const selectSlot = createArtifactSelection(options)
  const movement = createMovementActions(options, interaction)

  return { selectSlot, ...movement }
}
