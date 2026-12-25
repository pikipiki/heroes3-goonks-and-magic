import { evilTownNames } from './town/evil-building-names.mjs'
import { neutralTownNames } from './town/neutral-building-names.mjs'

export interface TownBuildingIdentity {
  readonly key?: unknown
  readonly name?: unknown
}

export interface LocalizedBuildingName {
  readonly en: string
  readonly fr: string
}

export type NamePair = readonly [english: string, french: string]
export type TownNamePairs = Readonly<
  Record<string, Readonly<Record<string, NamePair>>>
>

const namePairs: TownNamePairs = {
  castle: {
    mageGuild1: ['Mage Guild Level 1', 'Guilde des Mages Niveau 1'],
    mageGuild2: ['Mage Guild Level 2', 'Guilde des Mages Niveau 2'],
    mageGuild3: ['Mage Guild Level 3', 'Guilde des Mages Niveau 3'],
    mageGuild4: ['Mage Guild Level 4', 'Guilde des Mages Niveau 4'],
    tavern: ['Tavern', 'Taverne'],
    shipyard: ['Shipyard', 'Chantier Naval'],
    fort: ['Fort', 'Fort'],
    citadel: ['Citadel', 'Citadelle'],
    castle: ['Castle', 'Bastille'],
    villageHall: ['Village Hall', 'Village'],
    townHall: ['Town Hall', 'Ville'],
    cityHall: ['City Hall', 'Cité'],
    capitol: ['Capitol', 'Capitale'],
    marketplace: ['Marketplace', 'Marché'],
    ship: ['Shipyard', 'Chantier Naval'],
    blacksmith: ['Blacksmith', 'Forge'],
    special1: ['Lighthouse', 'Phare'],
    horde1: ['Griffin Bastion', 'Donjon des Griffons'],
    horde1Upgr: ['Griffin Bastion', 'Donjon des Griffons'],
    special2: ['Stables', 'Écuries'],
    special3: ['Brotherhood of the Sword', "Confrérie de l'Épée"],
    grail: ['Colossus', 'Colosse'],
    resourceSilo: ['Resource Silo', 'Entrepôt'],
    dwellingLvl1: ['Guardhouse', 'Salle des Gardes'],
    dwellingLvl2: ["Archers' Tower", 'Archerie'],
    dwellingLvl3: ['Griffin Tower', 'Tour des Griffons'],
    dwellingLvl4: ['Barracks', 'Caserne'],
    dwellingLvl5: ['Monastery', 'Monastère'],
    dwellingLvl6: ['Training Grounds', 'Lice'],
    dwellingLvl7: ['Portal of Glory', 'Arche Céleste'],
    dwellingUpLvl1: ['Upg. Guardhouse', 'Salle des Gardes Aml.'],
    dwellingUpLvl2: ["Upg. Archers' Tower", 'Archerie Aml.'],
    dwellingUpLvl3: ['Upg. Griffin Tower', 'Tour des Griffons Aml.'],
    dwellingUpLvl4: ['Upg. Barracks', 'Caserne Aml.'],
    dwellingUpLvl5: ['Upg. Monastery', 'Monastère Aml.'],
    dwellingUpLvl6: ['Upg. Training Grounds', 'Lice Aml.'],
    dwellingUpLvl7: ['Upg. Portal of Glory', 'Arche Céleste Aml.'],
    dwellingUp2Lvl1: ['Adv. Guardhouse', 'Salle des Gardes Aml. (niveau III)'],
    dwellingUp2Lvl2: ["Adv. Archers' Tower", 'Archerie Aml. (niveau III)'],
    dwellingUp2Lvl3: [
      'Adv. Griffin Tower',
      'Tour des Griffons Aml. (niveau III)',
    ],
    dwellingUp2Lvl4: ['Adv. Barracks', 'Caserne Aml. (niveau III)'],
    dwellingUp2Lvl5: ['Adv. Monastery', 'Monastère Aml. (niveau III)'],
    dwellingUp2Lvl6: ['Adv. Training Grounds', 'Lice Aml. (niveau III)'],
    dwellingUp2Lvl7: [
      'Adv. Portal of Glory',
      'Arche Céleste Aml. (niveau III)',
    ],
  },
  rampart: {
    mageGuild1: ['Mage Guild Level 1', 'Guilde des Mages Niveau 1'],
    mageGuild2: ['Mage Guild Level 2', 'Guilde des Mages Niveau 2'],
    mageGuild3: ['Mage Guild Level 3', 'Guilde des Mages Niveau 3'],
    mageGuild4: ['Mage Guild Level 4', 'Guilde des Mages Niveau 4'],
    mageGuild5: ['Mage Guild Level 5', 'Guilde des Mages Niveau 5'],
    tavern: ['Tavern', 'Taverne'],
    fort: ['Fort', 'Fort'],
    citadel: ['Citadel', 'Citadelle'],
    castle: ['Castle', 'Bastille'],
    villageHall: ['Village Hall', 'Village'],
    townHall: ['Town Hall', 'Ville'],
    cityHall: ['City Hall', 'Cité'],
    capitol: ['Capitol', 'Capitale'],
    marketplace: ['Marketplace', 'Marché'],
    blacksmith: ['Blacksmith', 'Forge'],
    special1: ['Mystic Pond', 'Bassin Mystique'],
    horde1: ["Miners' Guild", 'Guilde des Mineurs'],
    horde1Upgr: ["Miners' Guild", 'Guilde des Mineurs'],
    special2: ['Fountain of Fortune', 'Fontaine des Espérances'],
    special3: ['Treasury', "Corne d'Abondance"],
    horde2: ['Dendroid Saplings', 'Pépinière'],
    horde2Upgr: ['Dendroid Saplings', 'Pépinière'],
    grail: ['Spirit Guardian', 'Gardien des Esprits'],
    resourceSilo: ['Resource Silo', 'Entrepôt'],
    dwellingLvl1: ['Centaur Stables', 'Écuries des Centaures'],
    dwellingLvl2: ['Dwarf Cottage', 'Chaumières des Nains'],
    dwellingLvl3: ['Homestead', 'Gîte Sylvain'],
    dwellingLvl4: ['Enchanted Spring', 'Source Enchantée'],
    dwellingLvl5: ['Dendroid Arches', 'Dôme Sylvanien'],
    dwellingLvl6: ['Unicorn Glade', 'Clairière de Pureté'],
    dwellingLvl7: ['Dragon Cliffs', 'Falaises Dentelées'],
    dwellingUpLvl1: ['Upg. Centaur Stables', 'Écuries des Centaures Aml.'],
    dwellingUpLvl2: ['Upg. Dwarf Cottage', 'Chaumières des Nains Aml.'],
    dwellingUpLvl3: ['Upg. Homestead', 'Gîte Sylvain Aml.'],
    dwellingUpLvl4: ['Upg. Enchanted Spring', 'Source Enchantée Aml.'],
    dwellingUpLvl5: ['Upg. Dendroid Arches', 'Dôme Sylvanien Aml.'],
    dwellingUpLvl6: ['Upg. Unicorn Glade', 'Clairière de Pureté Aml.'],
    dwellingUpLvl7: ['Upg. Dragon Cliffs', 'Falaises Dentelées Aml.'],
    dwellingUp2Lvl1: [
      'Adv. Centaur Stables',
      'Écuries des Centaures Aml. (niveau III)',
    ],
    dwellingUp2Lvl2: [
      'Adv. Dwarf Cottage',
      'Chaumières des Nains Aml. (niveau III)',
    ],
    dwellingUp2Lvl3: ['Adv. Homestead', 'Gîte Sylvain Aml. (niveau III)'],
    dwellingUp2Lvl4: [
      'Adv. Enchanted Spring',
      'Source Enchantée Aml. (niveau III)',
    ],
    dwellingUp2Lvl5: [
      'Adv. Dendroid Arches',
      'Dôme Sylvanien Aml. (niveau III)',
    ],
    dwellingUp2Lvl6: [
      'Adv. Unicorn Glade',
      'Clairière de Pureté Aml. (niveau III)',
    ],
    dwellingUp2Lvl7: [
      'Adv. Dragon Cliffs',
      'Falaises Dentelées Aml. (niveau III)',
    ],
  },
  tower: {
    mageGuild1: ['Mage Guild Level 1', 'Guilde des Mages Niveau 1'],
    mageGuild2: ['Mage Guild Level 2', 'Guilde des Mages Niveau 2'],
    mageGuild3: ['Mage Guild Level 3', 'Guilde des Mages Niveau 3'],
    mageGuild4: ['Mage Guild Level 4', 'Guilde des Mages Niveau 4'],
    mageGuild5: ['Mage Guild Level 5', 'Guilde des Mages Niveau 5'],
    tavern: ['Tavern', 'Taverne'],
    fort: ['Fort', 'Fort'],
    citadel: ['Citadel', 'Citadelle'],
    castle: ['Castle', 'Bastille'],
    villageHall: ['Village Hall', 'Village'],
    townHall: ['Town Hall', 'Ville'],
    cityHall: ['City Hall', 'Cité'],
    capitol: ['Capitol', 'Capitale'],
    marketplace: ['Marketplace', 'Marché'],
    blacksmith: ['Blacksmith', 'Forge'],
    special1: ['Artifact Merchants', 'Échoppe'],
    horde1: ["Sculptor's Wings", 'Atelier de Sculpture'],
    horde1Upgr: ["Sculptor's Wings", 'Atelier de Sculpture'],
    special2: ['Lookout Tower', 'Observatoire'],
    special3: ['Library', 'Bibliothèque'],
    special4: ['Wall of Knowledge', 'Mur du Savoir'],
    grail: ['Skyship', 'Nef des Cieux'],
    resourceSilo: ['Resource Silo', 'Entrepôt'],
    dwellingLvl1: ['Workshop', 'Atelier'],
    dwellingLvl2: ['Parapet', 'Fronton'],
    dwellingLvl3: ['Golem Factory', 'Manufacture des Golems'],
    dwellingLvl4: ['Mage Tower', 'Tour des Mages'],
    dwellingLvl5: ['Altar of Wishes', 'Autel des Souhaits'],
    dwellingLvl6: ['Golden Pavilion', "Pavillon d'Or"],
    dwellingLvl7: ['Cloud Temple', 'Temple des Nuages'],
    dwellingUpLvl1: ['Upg. Workshop', 'Atelier Aml.'],
    dwellingUpLvl2: ['Upg. Parapet', 'Fronton Aml.'],
    dwellingUpLvl3: ['Upg. Golem Factory', 'Manufacture des Golems Aml.'],
    dwellingUpLvl4: ['Upg. Mage Tower', 'Tour des Mages Aml.'],
    dwellingUpLvl5: ['Upg. Altar of Wishes', 'Autel des Souhaits Aml.'],
    dwellingUpLvl6: ['Upg. Golden Pavilion', "Pavillon d'Or Aml."],
    dwellingUpLvl7: ['Upg. Cloud Temple', 'Temple des Nuages Aml.'],
    dwellingUp2Lvl1: ['Adv. Workshop', 'Atelier Aml. (niveau III)'],
    dwellingUp2Lvl2: ['Adv. Parapet', 'Fronton Aml. (niveau III)'],
    dwellingUp2Lvl3: [
      'Adv. Golem Factory',
      'Manufacture des Golems Aml. (niveau III)',
    ],
    dwellingUp2Lvl4: ['Adv. Mage Towers', 'Tour des Mages Aml. (niveau III)'],
    dwellingUp2Lvl5: [
      'Adv. Altar of Wishes',
      'Autel des Souhaits Aml. (niveau III)',
    ],
    dwellingUp2Lvl6: [
      'Adv. Golden Pavilion',
      "Pavillon d'Or Aml. (niveau III)",
    ],
    dwellingUp2Lvl7: [
      'Adv. Cloud Temple',
      'Temple des Nuages Aml. (niveau III)',
    ],
  },
  ...evilTownNames,
  ...neutralTownNames,
}

const mapValues = <Value, Result>(
  record: Readonly<Record<string, Value>>,
  convert: (value: Value) => Result,
): Readonly<Record<string, Result>> =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, convert(value)]),
  )

export const townBuildingNames = mapValues(namePairs, (names) =>
  mapValues(names, ([english, french]): LocalizedBuildingName => ({
    en: english,
    fr: french,
  })),
)

export function localizedTownBuildingName(
  building: TownBuildingIdentity,
  faction: string,
  language: string,
  translate: (name: string, language: string) => string = (name) => name,
) {
  const key = String(building.key || '').replace(/^.*:/s, '')
  const names = townBuildingNames[faction]?.[key]
  const name = String(building.name || '').replace(/[{}]/g, '')
  if (!names || (name && name !== names.en && name !== names.fr))
    return translate(name, language)

  return language === 'fr' ? names.fr : names.en
}
