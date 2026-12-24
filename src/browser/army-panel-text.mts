import { getLanguage } from './locale-state.mjs'

export interface ArmyUnit {
  readonly id: number
  readonly name: string
  readonly count: number
}

export interface Army {
  readonly id: number
  readonly name: string
  readonly slots?: readonly (ArmyUnit | null | undefined)[]
  readonly needsLastStack?: boolean
}

export interface ArmyMove {
  readonly fromArmy: number
  readonly fromSlot: number
  readonly toArmy: number
  readonly toSlot: number
  readonly amount: number
}

export interface ArmySelection {
  readonly army: number
  readonly slot: number
  readonly unit: ArmyUnit
}

export interface ArmySession {
  armies: readonly Army[]
  selection: ArmySelection | null
  pending: boolean
}

const english = {
  unavailable: 'Available on your turn',
  choose: 'Choose a unit, then choose its destination.',
  destination: 'Choose the destination.',
  split: 'Split',
  splitCount: 'Number of creatures to split',
  splitNeedsEmpty: 'Choose an empty slot to split.',
  splitAmount: (most: number) => `Choose an amount between 1 and ${most}.`,
  manage: 'Manage',
  details: 'Details',
  more: 'More',
  actions: 'Troop actions',
  moving: 'Moving…',
  transferring: 'Transferring and merging…',
  allTo: 'All to ',
  transferAll: 'Transfer all: ',
  transferToHero: 'Transfer to hero',
  transferHelp:
    'Merge matching creatures. Units that do not fit stay in their army; the hero keeps at least one creature.',
  noVisitor: 'No visiting hero',
  visitingHero: 'Visiting hero',
  visitorHelp:
    'No visiting hero. Move your hero into this town to exchange troops.',
  upgradeAll: 'Upgrade all',
  free: 'Empty',
  slotLabel: (army: string, slot: number, unit: ArmyUnit | null) =>
    `${army}, slot ${slot + 1} : ${unit ? `${unit.name}, ${unit.count} creatures` : 'empty'}`,
}

export type ArmyText = typeof english

const french: ArmyText = {
  unavailable: 'Disponible à ton tour',
  choose: 'Choisis une troupe, puis sa destination.',
  destination: 'Choisis la destination.',
  split: 'Scinder',
  splitCount: 'Nombre de créatures à séparer',
  splitNeedsEmpty: 'Choisis un emplacement libre pour scinder.',
  splitAmount: (most) => `Choisis une quantité entre 1 et ${most}.`,
  manage: 'Gérer',
  details: 'Fiche',
  more: 'Plus',
  actions: 'Actions sur la troupe',
  moving: 'Déplacement en cours…',
  transferring: 'Transfert et fusion en cours…',
  allTo: 'Tout vers ',
  transferAll: 'Tout transférer : ',
  transferToHero: 'Transférer vers le héros',
  transferHelp:
    'Fusionne les créatures identiques. Les troupes sans place restent dans leur armée ; le héros garde au moins une créature.',
  noVisitor: 'Aucun héros en visite',
  visitingHero: 'Héros en visite',
  visitorHelp:
    'Aucun héros en visite. Fais entrer ton héros dans ce château pour échanger les troupes.',
  upgradeAll: 'Tout améliorer',
  free: 'Libre',
  slotLabel: (army, slot, unit) =>
    `${army}, emplacement ${slot + 1} : ${unit ? `${unit.name}, ${unit.count} créatures` : 'libre'}`,
}

export const armyText = (): ArmyText =>
  getLanguage() === 'fr' ? french : english
