import { plainGameText } from './game-text.mjs'
import { getLanguage, translate } from './i18n.mjs'
import { paintProgressionArtifacts } from './progression-choices.mjs'
import { required } from './required-value.mjs'
import {
  paintEquippedTroop,
  releaseEquippedTroop,
} from './troop-equipment-current.mjs'
import { createUIElement, uiText } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  readMessage,
  showTroopEquipmentOffer,
} from './ui/mui-runtime.mjs'

import type { TroopEquipmentItemView } from '../components/hero/TroopEquipmentCurrent/TroopEquipmentCurrent.types.js'

interface EquippedItem {
  readonly id: number
  readonly icon: number
  readonly name: string
  readonly description?: string
}

interface InventoryItem extends EquippedItem {
  readonly backpackSlot: number
  readonly allowed?: boolean
}

interface EquipmentTroop {
  readonly slot: number
  readonly name?: string
  readonly attack: number
  readonly defense: number
  readonly health: number
  readonly speed: number
  readonly shooter?: boolean
  readonly magicDamageReduction?: number
  readonly physicalDamageBonus?: number
  readonly rangedDamageBonus?: number
  readonly canRemove?: boolean
  readonly equipped?: EquippedItem | null
  readonly inventory?: readonly InventoryItem[]
}

export interface EquipmentData {
  readonly heroId: number
  readonly canAct?: boolean
  readonly troops: readonly EquipmentTroop[]
}

export interface Choice {
  readonly picked: number | null
  readonly removing: boolean
}

export interface EquipmentView extends Choice {
  readonly data: EquipmentData
  readonly troop: EquipmentTroop
  readonly pending: boolean
}

interface PlannedChange {
  readonly backpackSlot: number
  readonly itemId: number
  readonly expected: number | null
}

interface KeyedSelect extends HTMLSelectElement {
  _key?: string
}

if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./ui/troop-equipment-layout.css', import.meta.url).href
  document.head.append(link)
}

const elementIn = <Kind extends HTMLElement>(
  panel: Element,
  selector: string,
) => required(panel.querySelector<Kind>(selector), `equipment ${selector}`)

function writeText(element: Element, value: string) {
  const text = translate(value)
  if (element.textContent !== text) element.textContent = text
}

function selectionStatus(choice: InventoryItem, troop: EquipmentTroop) {
  const { equipped } = troop
  const action = equipped
    ? uiText('Replace ', 'Remplacer ') +
      equipped.name +
      uiText(' with ', ' par ')
    : uiText('Equip ', 'Équiper ')

  return action + choice.name
}

function inventoryStatus(items: readonly InventoryItem[]) {
  if (!items.length)
    return uiText(
      'There are no troop items in this hero’s backpack. Ordinary hero artifacts go in hero equipment. Find a WoG troop item or buy a banner from the banner outfitter.',
      'Ce héros n’a aucun objet de troupe dans son sac. Les artefacts de héros s’équipent sur le héros. Trouve un objet de troupe WoG ou achète une bannière au marchand.',
    )

  if (!items.some((item) => item.allowed))
    return uiText(
      'None of these items can be equipped on this troop. Select another troop to check its equipment.',
      'Aucun de ces objets ne peut être équipé sur cette troupe. Choisis une autre troupe pour vérifier son équipement.',
    )

  return uiText(
    'Select an available item, then confirm.',
    'Choisis un objet disponible, puis confirme.',
  )
}

function equipmentStatus({
  data,
  troop,
  picked,
  removing,
  pending,
}: EquipmentView) {
  if (pending) return uiText('Waiting for the game…', 'En attente du jeu…')

  if (!data.canAct)
    return uiText(
      'You can change equipment during your turn.',
      'Tu peux changer l’équipement pendant ton tour.',
    )

  if (removing)
    return uiText(
      'The item returns to your backpack.',
      'L’objet retourne dans ton sac.',
    )

  const items = troop.inventory || []
  const choice = items.find((item) => item.id === picked)

  return choice?.allowed
    ? selectionStatus(choice, troop)
    : inventoryStatus(items)
}

function statsText(troop: EquipmentTroop) {
  const {
    magicDamageReduction,
    physicalDamageBonus,
    rangedDamageBonus,
    shooter,
  } = troop
  const lines = [
    `ATK ${troop.attack} · DEF ${troop.defense} · ${uiText('HP', 'PV')} ${troop.health} · ${uiText('SPD', 'VIT')} ${troop.speed}`,
  ]
  if (magicDamageReduction)
    lines.push(
      `${uiText('Magic damage −', 'Dégâts magiques −')}${magicDamageReduction}%`,
    )

  if (physicalDamageBonus)
    lines.push(
      `${uiText('Physical bonus +', 'Bonus physique +')}${physicalDamageBonus}%`,
    )

  if (shooter && rangedDamageBonus)
    lines.push(
      `${uiText('Ranged bonus +', 'Bonus aux tirs +')}${rangedDamageBonus}%`,
    )

  return lines.join('\n')
}

function equippedItem({
  troop,
  data,
  pending,
}: EquipmentView): TroopEquipmentItemView | undefined {
  const { equipped } = troop
  if (!equipped) {
    return undefined
  }

  const { name, icon } = equipped
  const description = plainGameText(equipped.description)
  const removeLabel = readMessage('troopEquipment.remove', getLanguage())
  const canAct = data.canAct && !pending
  const removeDisabled = !canAct || !troop.canRemove

  return { name, icon, description, removeLabel, removeDisabled }
}

function paintTroops(panel: Element, { data, troop }: EquipmentView) {
  const selector = elementIn<KeyedSelect>(panel, '[data-troop-select]')
  const key = JSON.stringify(data.troops.map(({ slot, name }) => [slot, name]))
  if (selector._key !== key) {
    selector._key = key
    const options = data.troops.map(({ slot, name = '' }) => {
      const option = document.createElement('option')
      option.value = String(slot)
      option.textContent = name

      return option
    })
    selector.replaceChildren(...options)
  }

  if (document.activeElement !== selector) selector.value = String(troop.slot)
}

function paintCurrent(panel: Element, view: EquipmentView): void {
  const current = elementIn(panel, '.troop-current')
  const name = view.troop.name ?? ''
  const stats = statsText(view.troop)
  const emptyInstruction = readMessage(
    'troopEquipment.emptyCurrent',
    getLanguage(),
  )
  const equippedObject = equippedItem(view)
  paintEquippedTroop(current, { name, stats, emptyInstruction, equippedObject })
}

export function disposeEquipmentPage(panel: Element): void {
  const current = panel.querySelector('.troop-current')
  if (current) {
    releaseEquippedTroop(current)
  }

  for (const offer of panel.querySelectorAll('[data-troop-item]')) {
    disposeMaterialRoot(offer, false)
  }
}

function createOffer(entry: InventoryItem): HTMLButtonElement {
  const offer = createUIElement('button')
  offer.className = 'progression-offer'
  offer.dataset['troopItem'] = String(entry.id)
  const description = plainGameText(entry.description)
  showTroopEquipmentOffer(offer, entry.icon, { label: entry.name, description })

  return offer
}

function paintInventory(panel: Element, view: EquipmentView) {
  const inventory = elementIn(panel, '.troop-inventory')
  const items = view.troop.inventory || []
  const kept = new Set<string | undefined>(items.map((item) => String(item.id)))
  for (const offer of inventory.querySelectorAll<HTMLElement>(
    '[data-troop-item]',
  ))
    if (!kept.has(offer.dataset['troopItem'])) {
      disposeMaterialRoot(offer, false)
      offer.remove()
    }

  for (const item of items) {
    let offer = inventory.querySelector<HTMLButtonElement>(
      `[data-troop-item="${item.id}"]`,
    )
    if (!offer) {
      offer = createOffer(item)
      inventory.append(offer)
    }

    offer.disabled = view.pending || !item.allowed
    offer.setAttribute('aria-pressed', String(view.picked === item.id))
  }
}

export function plannedChange({
  troop,
  picked,
  removing,
}: EquipmentView): PlannedChange | null {
  const { equipped, canRemove, inventory } = troop
  if (removing)
    return equipped && canRemove
      ? { backpackSlot: -1, itemId: equipped.id, expected: null }
      : null

  const item = inventory?.find((entry) => entry.id === picked)

  return item?.allowed
    ? { backpackSlot: item.backpackSlot, itemId: item.id, expected: item.id }
    : null
}

function paintActions(panel: Element, view: EquipmentView) {
  const { data, troop, pending, removing } = view
  const canAct = data.canAct && !pending
  const confirm = elementIn<HTMLButtonElement>(panel, '[data-troop-confirm]')
  confirm.disabled = !canAct || !plannedChange(view)
  const replacing = troop.equipped
    ? uiText('Confirm replacement', 'Confirmer le remplacement')
    : uiText('Confirm equipment', 'Confirmer l’équipement')
  writeText(
    confirm,
    removing ? uiText('Confirm removal', 'Confirmer le retrait') : replacing,
  )
  writeText(elementIn(panel, '.progression-summary'), equipmentStatus(view))
}

export function paintPage(panel: Element, view: EquipmentView) {
  writeText(
    elementIn(panel, 'h2'),
    uiText('Troop equipment', 'Équipement des troupes'),
  )
  writeText(elementIn(panel, '[data-troop-label]'), uiText('Troop', 'Troupe'))
  writeText(
    elementIn(panel, '[data-inventory-title]'),
    uiText('Troop items in your backpack', 'Objets de troupe dans ton sac'),
  )
  writeText(
    elementIn(panel, '[data-troop-back]'),
    uiText('← Back to hero', '← Retour au héros'),
  )
  paintTroops(panel, view)
  paintCurrent(panel, view)
  paintInventory(panel, view)
  paintActions(panel, view)
  paintProgressionArtifacts(panel)
}
