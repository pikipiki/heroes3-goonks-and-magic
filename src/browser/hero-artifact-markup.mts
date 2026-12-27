import {
  canPlaceArtifact,
  destinationOf,
  heroOf,
  isFrench,
  isOwned,
  listedArtifacts,
  translated,
} from './hero-sheet-data.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  createButtonSource,
  createTonalButtonSource,
} from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { MessageKey } from '../i18n/messages.js'
import type { HeroArtifact, HeroSession } from './hero-sheet-data.mjs'

export const equipmentSlotNames = [
  'Head',
  'Shoulders',
  'Neck',
  'Right hand',
  'Left hand',
  'Torso',
  'Right ring',
  'Left ring',
  'Feet',
  'Accessory 1',
  'Accessory 2',
  'Accessory 3',
  'Accessory 4',
  'Ballista',
  'Ammo cart',
  'First aid tent',
  'Catapult',
  'Spellbook',
  'Accessory 5',
]
const frenchSlotNames = [
  'Tête',
  'Épaules',
  'Cou',
  'Main droite',
  'Main gauche',
  'Torse',
  'Anneau droit',
  'Anneau gauche',
  'Pieds',
  'Accessoire 1',
  'Accessoire 2',
  'Accessoire 3',
  'Accessoire 4',
  'Baliste',
  'Munitions',
  'Tente de soins',
  'Catapulte',
  'Grimoire',
  'Accessoire 5',
]
const firstBackpackSlot = 18
const lastBodySlot = 8
const ammoCartSlot = 14
const extraSlots = [9, 10, 11, 12, 18, 13, 14, 15, 16, 17]

const ARTIFACT_ICON_EDGE = 64
const HERO_SILHOUETTE = './web/h3-theme/hero-silhouette.svg'

function artifactText(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

function pressedArtifact(
  session: HeroSession,
  { allowed, slot }: HeroArtifact,
): boolean {
  if (!heroOf(session).picked) {
    return slot === session.selected
  }

  const isDestination = slot === session.destination && Boolean(allowed)

  return isDestination && canPlaceArtifact(session)
}

function artifactPicture(icon: number | null | undefined): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = ARTIFACT_ICON_EDGE
  canvas.height = ARTIFACT_ICON_EDGE
  canvas.dataset['artifactIcon'] = String(icon)
  canvas.setAttribute('aria-hidden', 'true')

  return canvas
}

function emptyArtifact(): HTMLSpanElement {
  const empty = document.createElement('span')
  empty.className = 'hero-empty'
  empty.setAttribute('aria-hidden', 'true')
  empty.textContent = '＋'

  return empty
}

function artifactSlotSource(
  session: HeroSession,
  artifact: HeroArtifact,
): HTMLButtonElement {
  const { allowed, icon, locked, name, slot } = artifact
  const { picked } = heroOf(session)
  const worn = session.tab === 'worn'
  const backpack = artifactText('heroArtifact.backpack')
  const label = worn
    ? equipmentSlotNames[slot]
    : `${backpack} ${slot - firstBackpackSlot}`
  const ammo = worn && slot === ammoCartSlot
  const caption = ammo ? artifactText('heroArtifact.ammoCart') : label
  const empty = artifactText('heroArtifact.empty')
  const title = `${label}: ${name || empty}`
  const canDrop = allowed && canPlaceArtifact(session)
  const blocked = Boolean(picked) && !canDrop
  const button = createButtonSource(blocked)
  button.className = 'hero-artifact-slot'
  button.classList.toggle('can-receive', Boolean(picked && allowed))
  button.dataset['heroSlot'] = String(slot)
  button.setAttribute(
    'aria-pressed',
    String(pressedArtifact(session, artifact)),
  )
  button.setAttribute('aria-label', title)
  button.title = title
  const brief = document.createElement('small')
  const lockLabel = locked ? ` · ${artifactText('heroArtifact.locked')}` : ''
  brief.textContent = `${caption}${lockLabel}`
  const photo = name ? artifactPicture(icon) : emptyArtifact()
  const itemName = document.createElement('strong')
  itemName.textContent = name || empty
  button.append(brief, photo, itemName)

  return button
}

export function backpackSources(session: HeroSession): HTMLElement[] {
  const help = document.createElement('p')
  help.className = 'hero-bag-help'
  help.textContent = artifactText('heroArtifact.backpackHelp')
  const slots = listedArtifacts(session).map((artifact) =>
    artifactSlotSource(session, artifact),
  )

  return [help, ...slots]
}

export function wornSource(session: HeroSession): HTMLDivElement {
  const artifacts = listedArtifacts(session)
  const body = artifacts.filter(({ slot }) => {
    const knownSlot = Number.isInteger(slot) && slot >= 0

    return knownSlot && slot <= lastBodySlot
  })
  const extra = extraSlots.flatMap((place) =>
    artifacts.filter(({ slot }) => slot === place),
  )
  const layout = document.createElement('div')
  layout.className = 'hero-body-layout'
  const stage = document.createElement('div')
  stage.className = 'hero-body-stage'
  stage.setAttribute('aria-label', artifactText('heroArtifact.body'))
  const silhouette = document.createElement('img')
  silhouette.className = 'hero-body-figure'
  silhouette.src = HERO_SILHOUETTE
  silhouette.alt = ''
  stage.append(
    silhouette,
    ...body.map((artifact) => artifactSlotSource(session, artifact)),
  )
  const accessory = document.createElement('section')
  accessory.className = 'hero-extra-equipment'
  const title = document.createElement('h3')
  title.textContent = artifactText('heroArtifact.accessories')
  const otherSlots = document.createElement('div')
  otherSlots.append(
    ...extra.map((artifact) => artifactSlotSource(session, artifact)),
  )
  accessory.append(title, otherSlots)
  layout.append(stage, accessory)

  return layout
}

function moveDetails(
  session: HeroSession,
  target: HeroArtifact | undefined,
): string {
  if (session.confirming) {
    return translated('Moving artefact…', 'Déplacement en cours…')
  }

  const names = isFrench() ? frenchSlotNames : equipmentSlotNames
  const place =
    target &&
    (session.tab === 'backpack'
      ? `${translated('Backpack ', 'Sac à dos ')}${target.slot - firstBackpackSlot}`
      : names[target.slot])
  if (!target || !place) {
    return translated(
      'Choose a highlighted slot, then confirm the move.',
      'Choisis un emplacement en surbrillance, puis valide le déplacement.',
    )
  }

  const occupant = target.name ? ` · ${target.name}` : ''

  return `${translated('Destination: ', 'Destination : ')}${place}${occupant}`
}

function artifactDetails(title: string, text: string): HTMLElement {
  const detail = document.createElement('section')
  detail.className = 'hero-artifact-detail'
  detail.setAttribute('aria-live', 'polite')
  const heading = document.createElement('h3')
  heading.textContent = title
  const description = document.createElement('p')
  description.className = 'hero-artifact-description'
  description.textContent = text
  detail.append(heading, description)

  return detail
}

function artifactActions(...buttons: HTMLButtonElement[]): HTMLDivElement {
  const actions = document.createElement('div')
  actions.className = 'hero-artifact-actions'
  actions.append(...buttons)

  return actions
}

export function moveSource(
  session: HeroSession,
  name: string | undefined,
): HTMLElement {
  const target = destinationOf(session)
  const title = `${translated('Moving: ', 'Déplacement : ')}${name}`
  const detail = artifactDetails(title, moveDetails(session, target))
  if (!session.confirming) {
    const confirm = createButtonSource(!target)
    confirm.type = 'button'
    confirm.className = 'primary'
    confirm.setAttribute('data-hero-confirm-move', '')
    confirm.textContent = artifactText('heroArtifact.confirm')
    const cancel = createTonalButtonSource(
      artifactText('heroArtifact.cancel'),
      false,
    )
    cancel.setAttribute('data-hero-cancel', '')
    detail.append(artifactActions(confirm, cancel))
  }

  return detail
}

function combineSource(
  artifact: HeroArtifact,
  turn: boolean | undefined,
): HTMLButtonElement | null {
  const { canAssemble, canDisassemble } = artifact
  if (!canAssemble && !canDisassemble) {
    return null
  }

  const button = createButtonSource(!turn)
  button.dataset['heroCombine'] = canDisassemble ? '1' : '0'
  const messageKey = canDisassemble
    ? 'heroArtifact.disassemble'
    : 'heroArtifact.assemble'
  button.textContent = artifactText(messageKey)

  return button
}

function hintText(
  session: HeroSession,
  artifact: HeroArtifact | undefined,
): string {
  const hero = heroOf(session)
  if (!artifact?.name && !hero.picked) {
    return artifactText('heroArtifact.hintEffects')
  }

  if (!isOwned(hero)) {
    return artifactText('heroArtifact.hintRead')
  }

  const messageKey =
    session.tab === 'backpack'
      ? 'heroArtifact.hintMove'
      : 'heroArtifact.hintSlots'

  return artifactText(messageKey)
}

export function artifactSource(
  session: HeroSession,
  artifact: HeroArtifact | undefined,
): HTMLElement {
  const { turn } = session.state
  const title = artifact?.name || artifactText('heroArtifact.choose')
  const text =
    artifact?.description?.replace(/[{}]/g, '') || hintText(session, artifact)
  const detail = artifactDetails(title, text)
  if (isOwned(heroOf(session)) && artifact?.name) {
    const locked = artifact.locked || artifact.movable === false
    const move = createButtonSource(Boolean(locked) || !turn)
    move.className = 'primary'
    move.setAttribute('data-hero-move', '')
    move.textContent = artifactText('heroArtifact.move')
    const controls = artifactActions(move)
    const combine = combineSource(artifact, turn)
    if (combine) {
      controls.append(combine)
    }

    detail.append(controls)
  }

  return detail
}
