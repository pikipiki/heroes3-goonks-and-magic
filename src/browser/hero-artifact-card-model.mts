import {
  equipmentSlotNames,
  frenchSlotNames,
  firstBackpackSlot,
} from './hero-artifact-markup.mjs'
import {
  destinationOf,
  heroOf,
  isOwned,
  listedArtifacts,
} from './hero-sheet-data.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type {
  HeroArtifactCardState,
  HeroArtifactCombinationControl,
  HeroArtifactControls,
} from '../components/hero/HeroArtifactCard/HeroArtifactCard.types'
import type { HeroArtifact, HeroSession } from './hero-sheet-data.mjs'
import type { MessageKey } from '../i18n/messages.js'

export const ASSEMBLE_ARTIFACT = 0
export const DISASSEMBLE_ARTIFACT = 1

const NO_CONTROLS: HeroArtifactControls = { kind: 'none' }

function message(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

export function showsArtifactCard({ tab: currentTab }: HeroSession): boolean {
  return currentTab === 'worn' || currentTab === 'backpack'
}

export function selectedArtifact(
  session: HeroSession,
): HeroArtifact | undefined {
  return listedArtifacts(session).find(({ slot }) => slot === session.selected)
}

function ordinaryDescription(
  session: HeroSession,
  artifact: HeroArtifact | undefined,
): string {
  const hint = artifact?.description?.replace(/[{}]/g, '')

  if (hint) {
    return hint
  }

  if (!artifact?.name && !heroOf(session).picked) {
    return message('heroArtifact.read')
  }

  if (!isOwned(heroOf(session))) {
    return message('heroArtifact.readVisit')
  }

  if (session.tab === 'backpack') {
    return message('heroArtifact.readOrMove')
  }

  return message('heroArtifact.wornHelp')
}

function destinationName(
  session: HeroSession,
  target: HeroArtifact,
): string | undefined {
  const { slot } = target

  if (session.tab === 'backpack') {
    const number = String(slot - firstBackpackSlot)

    return message('heroArtifact.backpackSlot').replace('{number}', number)
  }

  const names = getLanguage() === 'fr' ? frenchSlotNames : equipmentSlotNames

  return names[slot]
}

function destinationDescription(
  session: HeroSession,
  target: HeroArtifact | undefined,
): string {
  if (session.confirming) {
    return message('heroArtifact.movingPending')
  }

  const place = target && destinationName(session, target)

  if (!place) {
    return message('heroArtifact.chooseDestination')
  }

  const destination = message('heroArtifact.destination').replace(
    '{place}',
    place,
  )
  const occupant = target?.name ? ` · ${target.name}` : ''

  return destination + occupant
}

function combinationControl(
  artifact: HeroArtifact,
  disabled: boolean,
): HeroArtifactCombinationControl | null {
  if (artifact.canDisassemble) {
    const label = message('heroArtifact.disassemble')

    return { kind: DISASSEMBLE_ARTIFACT, label, disabled }
  }

  if (artifact.canAssemble) {
    const label = message('heroArtifact.assemble')

    return { kind: ASSEMBLE_ARTIFACT, label, disabled }
  }

  return null
}

function ordinaryControls(
  session: HeroSession,
  artifact: HeroArtifact | undefined,
  combinationPending: boolean,
): HeroArtifactControls {
  if (!artifact?.name || !isOwned(heroOf(session))) {
    return NO_CONTROLS
  }

  const { turn } = session.state
  const cannotMove = Boolean(artifact.locked) || artifact.movable === false
  const moveDisabled = cannotMove || !turn
  const moveLabel = message('heroArtifact.move')
  const combination = combinationControl(artifact, !turn || combinationPending)

  return { kind: 'item', moveLabel, moveDisabled, combination }
}

function moveControls(
  session: HeroSession,
  target: HeroArtifact | undefined,
): HeroArtifactControls {
  if (session.confirming) {
    return NO_CONTROLS
  }

  const confirmLabel = message('heroArtifact.confirm')
  const confirmDisabled = target === undefined
  const cancelLabel = message('common.cancel')

  return { kind: 'move', confirmLabel, confirmDisabled, cancelLabel }
}

export function describeHeroArtifactCard(
  session: HeroSession,
  combinationPending: boolean,
): HeroArtifactCardState {
  const hero = heroOf(session)

  if (hero.picked && isOwned(hero)) {
    const movingName = String(hero.picked.name)
    const title = message('heroArtifact.moving').replace(
      '{name}',
      () => movingName,
    )
    const target = destinationOf(session)
    const description = destinationDescription(session, target)
    const controls = moveControls(session, target)

    return { title, description, controls }
  }

  const artifact = selectedArtifact(session)
  const title = artifact?.name || message('heroArtifact.choose')
  const description = ordinaryDescription(session, artifact)
  const controls = ordinaryControls(session, artifact, combinationPending)

  return { title, description, controls }
}
