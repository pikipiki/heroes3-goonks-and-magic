import {
  canPlaceArtifact,
  destinationOf,
  heroOf,
  isFrench,
  isOwned,
  listedArtifacts,
  translated,
} from './hero-sheet-data.mjs'
import type { HeroArtifact, HeroSession } from './hero-sheet-data.mjs'
import { buttonMarkup, escapeUI } from './ui/material-components.mjs'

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

function pressedArtifact(
  session: HeroSession,
  { allowed, slot }: HeroArtifact,
) {
  if (!heroOf(session).picked) return slot === session.selected

  return slot === session.destination && allowed && canPlaceArtifact(session)
}

function artifactSlotMarkup(session: HeroSession, artifact: HeroArtifact) {
  const { allowed, icon, locked, name, slot } = artifact
  const { picked } = heroOf(session)
  const worn = session.tab === 'worn'
  const label = worn
    ? equipmentSlotNames[slot]
    : `Backpack ${slot - firstBackpackSlot}`
  const caption =
    worn && slot === ammoCartSlot ? translated('Ammo cart', 'Munitions') : label
  const title = escapeUI(`${label}: ${name || 'Empty'}`)
  const blocked = picked && (!allowed || !canPlaceArtifact(session))
  const content = name
    ? `<canvas width="64" height="64" data-artifact-icon="${icon}" aria-hidden="true"></canvas><strong>${escapeUI(name)}</strong>`
    : '<span class="hero-empty" aria-hidden="true">＋</span><strong>Empty</strong>'

  return `<button class="hero-artifact-slot${picked && allowed ? ' can-receive' : ''}" data-hero-slot="${slot}" aria-pressed="${pressedArtifact(session, artifact)}" ${blocked ? 'disabled' : ''} aria-label="${title}" title="${title}"><small>${caption}${locked ? ' · Locked' : ''}</small>${content}</button>`
}

const slotsMarkup = (
  session: HeroSession,
  artifacts: readonly HeroArtifact[],
) => artifacts.map((artifact) => artifactSlotMarkup(session, artifact)).join('')

export const backpackMarkup = (session: HeroSession): string =>
  `<p class="hero-bag-help">The backpack stores artefacts you are carrying but have not equipped. To equip one, move it from the backpack to a compatible slot.</p>${slotsMarkup(session, listedArtifacts(session))}`

export function wornMarkup(session: HeroSession): string {
  const artifacts = listedArtifacts(session)
  const body = artifacts.filter(
    ({ slot }) => Number.isInteger(slot) && slot >= 0 && slot <= lastBodySlot,
  )
  const extra = extraSlots.flatMap((place) =>
    artifacts.filter(({ slot }) => slot === place),
  )

  return `<div class="hero-body-layout">
    <div class="hero-body-stage" aria-label="Equipment on the hero’s body">
     <img class="hero-body-figure" src="./web/h3-theme/hero-silhouette.svg" alt="">${slotsMarkup(session, body)}
    </div>
    <section class="hero-extra-equipment"><h3>Accessories &amp; war machines</h3><div>${slotsMarkup(session, extra)}</div></section>
   </div>`
}

function moveDetails(session: HeroSession, target: HeroArtifact | undefined) {
  if (session.confirming)
    return translated('Moving artefact…', 'Déplacement en cours…')

  const names = isFrench() ? frenchSlotNames : equipmentSlotNames
  const place =
    target &&
    (session.tab === 'backpack'
      ? `${translated('Backpack ', 'Sac à dos ')}${target.slot - firstBackpackSlot}`
      : names[target.slot])
  if (!place)
    return translated(
      'Choose a highlighted slot, then confirm the move.',
      'Choisis un emplacement en surbrillance, puis valide le déplacement.',
    )

  const occupant = target.name ? ` · ${target.name}` : ''

  return `${translated('Destination: ', 'Destination : ')}${place}${occupant}`
}

export function moveMarkup(
  session: HeroSession,
  name: string | undefined,
): string {
  const target = destinationOf(session)
  const cancel = buttonMarkup({
    label: translated('Cancel', 'Annuler'),
    attributes: 'data-hero-cancel',
  })
  const actions = session.confirming
    ? ''
    : `<div class="hero-artifact-actions">
    <button type="button" class="primary" data-hero-confirm-move ${target ? '' : 'disabled'}>${translated('Confirm', 'Valider')}</button>
    ${cancel}
   </div>`

  return `<section class="hero-artifact-detail" aria-live="polite">
   <h3>${escapeUI(`${translated('Moving: ', 'Déplacement : ')}${name}`)}</h3>
   <p class="hero-artifact-description">${escapeUI(moveDetails(session, target))}</p>
   ${actions}
  </section>`
}

function combineMarkup(
  { canAssemble, canDisassemble }: HeroArtifact,
  turn: boolean | undefined,
) {
  const disabled = turn ? '' : 'disabled'
  if (canDisassemble)
    return `<button data-hero-combine="1" ${disabled}>${translated('Disassemble', 'Démonter')}</button>`

  return canAssemble
    ? `<button data-hero-combine="0" ${disabled}>${translated('Assemble', 'Assembler')}</button>`
    : ''
}

function hintText(session: HeroSession, item: HeroArtifact | undefined) {
  const hero = heroOf(session)
  if (!item?.name && !hero.picked)
    return translated(
      'Choose an item to read its effects.',
      'Choisis un objet pour lire ses effets.',
    )

  if (!isOwned(hero)) return 'Select an item to read its effects.'

  return session.tab === 'backpack'
    ? 'Select an item to read its effects or move it.'
    : 'Five slots hold accessories. Ballista, ammo cart, first aid tent and catapult have one slot each. The spellbook has its own slot.'
}

export function artifactMarkup(
  session: HeroSession,
  item: HeroArtifact | undefined,
): string {
  const { turn } = session.state
  const actions =
    isOwned(heroOf(session)) && item?.name
      ? `<div class="hero-artifact-actions">
     <button class="primary" data-hero-move ${item.locked || item.movable === false || !turn ? 'disabled' : ''}>Move item</button>
     ${combineMarkup(item, turn)}
    </div>`
      : ''

  return `<section class="hero-artifact-detail" aria-live="polite">
    <h3>${escapeUI(item?.name || 'Choose an artefact')}</h3>
    <p class="hero-artifact-description">${escapeUI(item?.description?.replace(/[{}]/g, '') || hintText(session, item))}</p>
    ${actions}
   </section>`
}
