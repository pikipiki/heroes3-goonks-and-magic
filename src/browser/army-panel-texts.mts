import { getLanguage } from './locale-state.mjs'

export interface NamedStack {
  readonly name: string
  readonly count: number
}

const stackOf = ({ name, count }: NamedStack) => `${name} × ${count}`

const english = {
  waiting: 'Available on your turn',
  choose: 'Choose a unit, then choose its destination.',
  destination: (unit: NamedStack) =>
    `${stackOf(unit)} · Choose the destination.`,
  split: 'Split',
  amount: 'Number of creatures to split',
  manage: 'Manage',
  details: 'Details',
  more: 'More',
  troopActions: 'Troop actions',
  allTo: 'All to ',
  transferToHero: 'Transfer to hero',
  transferHelp:
    'Merge matching creatures. Units that do not fit stay in their army; the hero keeps at least one creature.',
  transferAll: 'Transfer all: ',
  noVisitor: 'No visiting hero',
  transferring: 'Transferring and merging…',
  slot: 'slot',
  creatures: 'creatures',
  emptySlot: 'empty',
  empty: 'Empty',
  chooseEmpty: 'Choose an empty slot to split.',
  chooseAmount: (maximum: number) =>
    `Choose an amount between 1 and ${maximum}.`,
  moving: 'Moving…',
  upgradeAll: 'Upgrade all',
  visitor: 'Visiting hero',
  visitorHelp:
    'No visiting hero. Move your hero into this town to exchange troops.',
}

export type ArmyTexts = typeof english

const french: ArmyTexts = {
  waiting: 'Disponible à ton tour',
  choose: 'Choisis une troupe, puis sa destination.',
  destination: (unit) => `${stackOf(unit)} · Choisis la destination.`,
  split: 'Scinder',
  amount: 'Nombre de créatures à séparer',
  manage: 'Gérer',
  details: 'Fiche',
  more: 'Plus',
  troopActions: 'Actions sur la troupe',
  allTo: 'Tout vers ',
  transferToHero: 'Transférer vers le héros',
  transferHelp:
    'Fusionne les créatures identiques. Les troupes sans place restent dans leur armée ; le héros garde au moins une créature.',
  transferAll: 'Tout transférer : ',
  noVisitor: 'Aucun héros en visite',
  transferring: 'Transfert et fusion en cours…',
  slot: 'emplacement',
  creatures: 'créatures',
  emptySlot: 'libre',
  empty: 'Libre',
  chooseEmpty: 'Choisis un emplacement libre pour scinder.',
  chooseAmount: (maximum) => `Choisis une quantité entre 1 et ${maximum}.`,
  moving: 'Déplacement en cours…',
  upgradeAll: 'Tout améliorer',
  visitor: 'Héros en visite',
  visitorHelp:
    'Aucun héros en visite. Fais entrer ton héros dans ce château pour échanger les troupes.',
}

export const armyTexts = (): ArmyTexts =>
  getLanguage() === 'fr' ? french : english

export function statusText(
  texts: ArmyTexts,
  readOnly: boolean,
  unit?: NamedStack,
): string {
  if (readOnly) return unit ? stackOf(unit) : texts.waiting

  return unit ? texts.destination(unit) : texts.choose
}
