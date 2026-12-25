import { translate } from './i18n.mjs'

type LocalizedText = readonly [english: string, french: string]

interface CareerChoice {
  readonly career?: { readonly role?: number }
  readonly label: string
}

const careerTitles: LocalizedText = [
  'Commander career',
  'Carrière du commandant',
]
const careerPrompts: LocalizedText = [
  'Choose a specialization for your commander.',
  'Choisis une spécialisation pour ton commandant.',
]

const careerNames: Readonly<Record<string, LocalizedText>> = {
  1: ['Fighter', 'Combattant'],
  2: ['Ranger', 'Rôdeur'],
  3: ['Defender', 'Défenseur'],
  4: ['Caster', 'Lanceur de sorts'],
  5: ['Supporter', 'Soutien'],
  6: ['Leader', 'Meneur'],
  7: ['Scout', 'Éclaireur'],
  8: ['Undead', 'Mort-vivant'],
  9: ['Fire Mage', 'Mage de feu'],
  11: ['Dragonslayer', 'Tueur de dragons'],
  12: ['Sniper', 'Tireur d’élite'],
  13: ['Retaliator', 'Riposteur'],
  14: ['Archmage', 'Archimage'],
  15: ['Constructor', 'Constructeur'],
  16: ['King', 'Roi'],
  17: ['Prospector', 'Prospecteur'],
  18: ['Lich', 'Liche'],
  19: ['Vampire', 'Vampire'],
  21: ['Paladin', 'Paladin'],
  22: ['Marksman', 'Franc-tireur'],
  23: ['Avenger', 'Vengeur'],
  24: ['Warden', 'Gardien'],
  25: ['Arcanist', 'Arcaniste'],
  26: ['General', 'Général'],
  27: ['Lancer', 'Lancier'],
  28: ['Necromancer', 'Nécromancien'],
  29: ['Ancient', 'Ancien'],
}

const classArtifactNames: readonly LocalizedText[] = [
  ['Helmet of the Commander', 'Casque du commandant'],
  ['Precious Longsword', 'Épée longue précieuse'],
  ['Boots of Quicksand', 'Bottes des sables mouvants'],
  ['Round Shield of the Commander', 'Bouclier rond du commandant'],
  ['Glittering Surcoat of Quicksand', 'Surcot scintillant des sables mouvants'],
  ['Crystal Ring of Magic', 'Anneau magique de cristal'],
  ['Noble Ring of Quicksand', 'Anneau noble des sables mouvants'],
  ['Commander’s Brooch', 'Broche du commandant'],
  ['Royal Armor', 'Armure royale'],
]

export function commanderCareerCopy(french: boolean) {
  const language = Number(french)

  return { title: careerTitles[language], prompt: careerPrompts[language] }
}

export function careerChoiceName(choice: CareerChoice, french: boolean) {
  const role = String(choice.career?.role)

  return careerNames[role]?.[Number(french)] ?? choice.label
}

export function artifactPieceName(name: string, french: boolean) {
  const localized = classArtifactNames.find((pair) => pair.includes(name))

  return localized?.[Number(french)] ?? translate(name, french ? 'fr' : 'en')
}
