import { townBuildingEffectFamily } from './town-building-effect-family.mjs'
export interface SummarizedBuilding {
  readonly key?: string | null | undefined
}

const effects = {
  spells: ['Learn new spells', 'Enseigne des sorts'],
  heroes: ['Recruit new heroes', 'Recrute des héros'],
  creatures: ['Recruit new creatures', 'Recrute des créatures'],
  growth: ['Increase creature growth', 'Croissance des créatures'],
  income: ['Daily gold income', 'Revenus d’or quotidiens'],
  trade: ['Trade your resources', 'Échange de ressources'],
  production: ['Produce extra resources', 'Production de ressources'],
  defenses: ['Strengthen town defenses', 'Défense de ville'],
  castle: ['Defenses and creature growth', 'Défense et croissance'],
  boats: ['Build new boats', 'Construction de bateaux'],
  machines: ['Buy war machines', 'Achat de machines'],
  grail: ['Powerful permanent bonuses', 'Puissants bonus permanents'],
  evolutions: ['Unlock advanced evolutions', 'Débloque les évolutions'],
  generic: ['Town bonus effects', 'Bonus de ville'],
  sea: ['Increase ship movement', 'Accélère les navires'],
  land: ['Increase hero movement', 'Accélère les héros'],
  morale: ['Increase garrison morale', 'Renforce le moral'],
  artifacts: ['Buy and sell artifacts', 'Achat et vente d’artefacts'],
  schools: ['Learn new magic schools', 'Enseigne la magie'],
  mana: ['Double hero mana', 'Double le mana'],
  reinforcements: ['Recruit summoned creatures', 'Recrutement de renforts'],
  experience: ['Gain hero experience', 'Expérience pour héros'],
  heroDefense: ['Increase hero defense', 'Défense des héros améliorée'],
  townAttack: ['Increase garrison attack', 'Attaque de garnison améliorée'],
  townDefense: ['Increase garrison defense', 'Défense de garnison améliorée'],
  townPower: [
    'Increase garrison spellpower',
    'Puissance de garnison améliorée',
  ],
  teleport: ['Teleport between towns', 'Relie les villes'],
  heroPower: ['Increase hero spellpower', 'Puissance des héros améliorée'],
  darkness: ['Hide nearby terrain', 'Voile la carte'],
  necromancy: ['Raise more undead', 'Améliore la nécromancie'],
  skeletons: ['Transform troops into skeletons', 'Troupes vers squelettes'],
  pond: ['Random weekly resources', 'Ressources aléatoires par semaine'],
  luck: ['Increase garrison luck', 'Chance de garnison améliorée'],
  interest: ['Weekly gold interest', 'Intérêts d’or chaque semaine'],
  escape: ['Allow heroes to flee', 'Fuite des héros'],
  sellTroops: [
    'Trade troops for resources',
    'Échange troupes contre ressources',
  ],
  ballista: ['Buy new ballistas', 'Achat de balistes'],
  heroAttack: ['Increase hero attack', 'Attaque des héros améliorée'],
  vision: ['Reveal nearby terrain', 'Vision de carte étendue'],
  library: ['Additional available spells', 'Ajoute des sorts'],
  knowledge: ['Increase hero knowledge', 'Renforce le savoir'],
} satisfies Readonly<Record<string, readonly [string, string]>>

type Effect = keyof typeof effects

const specials: Readonly<Record<string, readonly (Effect | null)[]>> = {
  castle: ['sea', 'land', 'morale'],
  goonk: ['sea', 'land', 'morale'],
  rampart: ['pond', 'luck', 'interest'],
  tower: ['artifacts', 'vision', 'library', 'knowledge'],
  inferno: [null, 'townPower', 'teleport', 'heroPower'],
  necropolis: ['darkness', 'necromancy', 'skeletons'],
  dungeon: ['artifacts', 'mana', 'reinforcements', 'experience'],
  stronghold: ['escape', 'sellTroops', 'ballista', 'heroAttack'],
  fortress: ['heroDefense', 'townAttack', 'townDefense'],
  conflux: ['artifacts', 'schools'],
}

const namedEffects = new Map<string, Effect>([
  ['villageHall', 'income'],
  ['townHall', 'income'],
  ['cityHall', 'income'],
  ['capitol', 'income'],
  ['marketplace', 'trade'],
  ['resourceSilo', 'production'],
  ['fort', 'defenses'],
  ['citadel', 'castle'],
  ['castle', 'castle'],
  ['tavern', 'heroes'],
  ['blacksmith', 'machines'],
  ['shipyard', 'boats'],
  ['grail', 'grail'],
  ['extraCapitol', 'evolutions'],
])

function effectOf(key: string, faction: string): Effect {
  const family = townBuildingEffectFamily(key)
  if (family !== undefined) return family

  if (/^special\d+$/.test(key))
    return specials[faction]?.[Number(key.slice(7)) - 1] || 'generic'

  return namedEffects.get(key) ?? 'generic'
}

export function buildingFunctionSummary<Building extends SummarizedBuilding>(
  building: Building,
  faction: string | undefined,
  language = 'en',
): string {
  const key = String(
    String(building.key || '')
      .split(':')
      .at(-1),
  )

  return effects[effectOf(key, faction ?? '')][language === 'fr' ? 1 : 0]
}
