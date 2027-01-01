import { SPELL_ARTS } from './art/spell-arts.mjs'
import { OTHER_NAMES } from './spell-names.mjs'
import type { CastSpell } from '../contracts/spells.types.mjs'
import type { SpellArt } from './art/spell-art.types.mjs'
import type { SpellLook } from './spells.types.mjs'

const FIRE: SpellLook['colour'] = [5.4, 1.9, 0.32]
const FROST: SpellLook['colour'] = [1.5, 2.8, 4.6]
const STORM: SpellLook['colour'] = [2.2, 3.4, 6.6]
const GOLD: SpellLook['colour'] = [4.6, 3.1, 0.85]
const SILVER: SpellLook['colour'] = [2.7, 3, 3.6]
const VIOLET: SpellLook['colour'] = [2.9, 1.1, 4.8]
const BLOOD: SpellLook['colour'] = [4.6, 0.45, 0.3]
const VENOM: SpellLook['colour'] = [1.2, 3.8, 0.55]
const EARTH: SpellLook['colour'] = [2.3, 1.5, 0.65]
const WATER: SpellLook['colour'] = [0.8, 2.1, 4.9]

export const SPELL_LOOKS = {
  quicksand: { shape: 'quake', colour: EARTH },
  landmine: { shape: 'fireball', colour: FIRE },
  forcefield: { shape: 'summon', colour: WATER },
  firewall: { shape: 'summon', colour: FIRE },
  earthquake: { shape: 'quake', colour: EARTH },
  magicarrow: { shape: 'comet', colour: [2, 2.1, 6.4] },
  icebolt: { shape: 'frostComet', colour: FROST },
  lightningbolt: { shape: 'lightning', colour: STORM },
  titanslightningbolt: { shape: 'lightning', colour: [3.4, 3.2, 6.8] },
  thunderbolt: { shape: 'lightning', colour: STORM },
  implosion: { shape: 'implosion', colour: [4.2, 2.2, 1.2] },
  chainlightning: { shape: 'chain', colour: STORM },
  frostring: { shape: 'frostRing', colour: FROST },
  fireball: { shape: 'fireball', colour: FIRE },
  inferno: { shape: 'inferno', colour: [5.8, 1.4, 0.2] },
  meteorshower: { shape: 'meteors', colour: FIRE },
  deathripple: { shape: 'ripple', colour: BLOOD },
  destroyundead: { shape: 'judgement', colour: [4.4, 4.2, 3] },
  armageddon: { shape: 'armageddon', colour: FIRE },
  shield: { shape: 'aura', colour: GOLD },
  airshield: { shape: 'aura', colour: SILVER },
  fireshield: { shape: 'fireDome', colour: FIRE },
  protectionfromair: { shape: 'aura', colour: STORM },
  protectionfromfire: { shape: 'aura', colour: FIRE },
  protectionfromwater: { shape: 'aura', colour: WATER },
  protectionfromearth: { shape: 'aura', colour: [1.8, 2.6, 0.7] },
  antimagic: { shape: 'aura', colour: VIOLET },
  magicmirror: { shape: 'aura', colour: [3.4, 3.6, 4.2] },
  dispel: { shape: 'swirl', colour: SILVER },
  dispelhelpful: { shape: 'swirl', colour: VIOLET },
  cure: { shape: 'healing', colour: [1.7, 3.2, 5.2] },
  firstaid: { shape: 'healing', colour: [3.4, 3.8, 3] },
  regeneration: { shape: 'healing', colour: VENOM },
  resurrection: { shape: 'rebirth', colour: [4.8, 4, 2.2] },
  animatedead: { shape: 'rebirth', colour: [1.5, 3.8, 1.3] },
  sacrifice: { shape: 'rebirth', colour: BLOOD },
  bless: { shape: 'grace', colour: GOLD },
  prayer: { shape: 'blessing', colour: [4.6, 4, 2.4] },
  mirth: { shape: 'grace', colour: [4.8, 3.6, 0.5] },
  fortune: { shape: 'grace', colour: [1.7, 4.2, 2.2] },
  curse: { shape: 'grace', colour: [3.6, 0.5, 0.9] },
  sorrow: { shape: 'grace', colour: [0.9, 1.3, 3.6] },
  misfortune: { shape: 'grace', colour: BLOOD },
  weakness: { shape: 'grace', colour: VENOM },
  slow: { shape: 'aura', colour: [3.8, 2.6, 0.5] },
  disruptingray: { shape: 'grace', colour: [4.4, 1.7, 1.6] },
  deathstare: { shape: 'curse', colour: VENOM },
  disease: { shape: 'cloud', colour: VENOM },
  poison: { shape: 'cloud', colour: VENOM },
  deathcloud: { shape: 'cloud', colour: [1.3, 2.4, 0.7] },
  acidbreath: { shape: 'cloud', colour: [2, 3.8, 0.4] },
  age: { shape: 'aura', colour: SILVER },
  stoneskin: { shape: 'aura', colour: EARTH },
  stonegaze: { shape: 'stone', colour: [2, 2, 1.9] },
  bind: { shape: 'stone', colour: [1.3, 2.2, 0.6] },
  bloodlust: { shape: 'rage', colour: BLOOD },
  frenzy: { shape: 'aura', colour: [5.2, 1, 0.25] },
  berserk: { shape: 'aura', colour: BLOOD },
  slayer: { shape: 'aura', colour: GOLD },
  counterstrike: { shape: 'aura', colour: [3.2, 3.4, 4.6] },
  haste: { shape: 'swirl', colour: [1.3, 3.8, 4.9] },
  precision: { shape: 'aura', colour: [4.8, 2.6, 0.6] },
  teleport: { shape: 'swirl', colour: VIOLET },
  hypnotize: { shape: 'aura', colour: VIOLET },
  forgetfulness: { shape: 'aura', colour: [2.6, 1.8, 4.2] },
  blind: { shape: 'aura', colour: [4.4, 4.2, 3.4] },
  paralyze: { shape: 'aura', colour: [3.6, 3.8, 1.4] },
  clone: { shape: 'summon', colour: SILVER },
  fireelemental: { shape: 'summon', colour: FIRE },
  earthelemental: { shape: 'summon', colour: EARTH },
  waterelemental: { shape: 'summon', colour: WATER },
  airelemental: { shape: 'summon', colour: SILVER },
  removeobstacle: { shape: 'quake', colour: SILVER },
} satisfies Readonly<Record<string, SpellLook>>

const KNOWN_LOOKS: ReadonlyMap<string, SpellLook> = new Map(
  Object.entries(SPELL_LOOKS),
)
const NOT_A_LETTER = /[^a-z]/gu

function plainName(name: string): string {
  const parted = name.normalize('NFD').toLowerCase()
  const plain = parted.replaceAll(NOT_A_LETTER, '')

  return OTHER_NAMES.get(plain) ?? plain
}

const KNOWN_ARTS: ReadonlyMap<string, SpellArt> = SPELL_ARTS

export function artOf(name: string): SpellArt | undefined {
  return KNOWN_ARTS.get(plainName(name))
}

export function drawnSpell(cast: CastSpell | undefined): CastSpell | undefined {
  return lookOf(cast?.name ?? '') && cast
}

export function lookOf(name: string): SpellLook | undefined {
  return KNOWN_LOOKS.get(plainName(name))
}
