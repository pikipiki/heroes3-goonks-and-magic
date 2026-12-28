import {
  equipmentSlotNames,
  firstBackpackSlot,
  frenchSlotNames,
} from './hero-artifact-markup.mjs'
import {
  canPlaceArtifact,
  heroOf,
  listedArtifacts,
} from './hero-sheet-data.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type {
  HeroArtifactInventorySlot,
  HeroArtifactInventoryState,
} from '../components/hero/HeroArtifactInventory/HeroArtifactInventory.types'
import type { MessageKey } from '../i18n/messages.js'
import type { HeroArtifact, HeroSession } from './hero-sheet-data.mjs'

const LAST_BODY_SLOT = 8
const EXTRA_SLOTS = [9, 10, 11, 12, 18, 13, 14, 15, 16, 17]
const SILHOUETTE_SOURCE = './web/h3-theme/hero-silhouette.svg'

function message(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

function slotName(slot: number, backpack: boolean): string {
  if (backpack) {
    const number = String(slot - firstBackpackSlot)

    return message('heroArtifact.backpackSlot').replace('{number}', number)
  }

  const names = getLanguage() === 'fr' ? frenchSlotNames : equipmentSlotNames

  return names[slot] ?? ''
}

function describeSlot(
  session: HeroSession,
  artifact: HeroArtifact,
): HeroArtifactInventorySlot {
  const { allowed, icon, locked, name, slot } = artifact
  const backpack = session.tab === 'backpack'
  const holding = Boolean(heroOf(session).picked)
  const permitted = Boolean(allowed) && canPlaceArtifact(session)
  const baseCaption = slotName(slot, backpack)
  const lockedSuffix = locked ? message('heroInventory.lockedSuffix') : ''
  const caption = baseCaption + lockedSuffix
  const label = name || message('heroInventory.empty')
  const accessibleLabel = `${caption}: ${label}`
  const artwork = name ? { icon } : null
  const pressed = holding
    ? slot === session.destination && permitted
    : slot === session.selected
  const disabled = holding && !permitted
  const canReceive = holding && Boolean(allowed)

  return {
    slot,
    caption,
    accessibleLabel,
    label,
    artwork,
    pressed,
    disabled,
    canReceive,
  }
}

function wornInventory(
  session: HeroSession,
  artifacts: readonly HeroArtifact[],
): HeroArtifactInventoryState {
  const bodyLabel = message('heroInventory.body')
  const extrasLabel = message('heroInventory.extras')
  const nativeBody = artifacts.filter(
    ({ slot }) => Number.isInteger(slot) && slot >= 0 && slot <= LAST_BODY_SLOT,
  )
  const nativeExtras = EXTRA_SLOTS.flatMap((position) =>
    artifacts.filter(({ slot }) => slot === position),
  )
  const bodySlots = nativeBody.map((artifact) =>
    describeSlot(session, artifact),
  )
  const extraSlots = nativeExtras.map((artifact) =>
    describeSlot(session, artifact),
  )

  return {
    kind: 'worn',
    bodyLabel,
    extrasLabel,
    silhouetteSource: SILHOUETTE_SOURCE,
    bodySlots,
    extraSlots,
  }
}

export function describeHeroArtifactInventory(
  session: HeroSession,
): HeroArtifactInventoryState {
  const artifacts = listedArtifacts(session)

  if (session.tab === 'backpack') {
    const help = message('heroInventory.backpackHelp')
    const slots = artifacts.map((artifact) => describeSlot(session, artifact))

    return { kind: 'backpack', help, slots }
  }

  return wornInventory(session, artifacts)
}
