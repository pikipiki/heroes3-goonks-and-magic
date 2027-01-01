import type { SpellName } from '../spells.types.mjs'
import type { ArtManner, SpellArt } from './spell-art.types.mjs'

const OBJECT: ArtManner = { stance: 'upright', scale: 1.3, glow: 0, thick: 9 }
const BARREL: ArtManner = { stance: 'upright', scale: 1.25, glow: 0, thick: 20 }
const FLAME: ArtManner = { stance: 'upright', scale: 1.3, glow: 0.6, thick: 16 }
const LIGHT: ArtManner = {
  stance: 'upright',
  scale: 1.25,
  glow: 0.8,
  thick: 14,
}
const SPHERE: ArtManner = {
  stance: 'upright',
  scale: 1.2,
  glow: 0.1,
  thick: 46,
}
const RING: ArtManner = { stance: 'flat', scale: 1.5, glow: 0.8, thick: 10 }
const ROOT: ArtManner = { stance: 'ground', scale: 1.3, glow: 0, thick: 16 }
const BLAST: ArtManner = { stance: 'ground', scale: 1.35, glow: 0.7, thick: 50 }

export const SPELL_ARTS: ReadonlyMap<SpellName, SpellArt> = new Map([
  ['shield', { ...OBJECT, file: 'C13SPE0' }],
  ['magicmirror', { ...OBJECT, file: 'C02SPA0' }],
  ['bless', { ...OBJECT, file: 'C01SPW' }],
  ['mirth', { ...OBJECT, file: 'C09SPW0' }],
  ['fortune', { ...OBJECT, file: 'C09SPA0' }],
  ['curse', { ...OBJECT, file: 'C04SPW' }],
  ['sorrow', { ...OBJECT, file: 'C14SPE0' }],
  ['misfortune', { ...OBJECT, file: 'C10SPF0' }],
  ['deathstare', { ...OBJECT, file: 'C07SPE0' }],
  ['age', { ...OBJECT, file: 'SP01_' }],
  ['stoneskin', { ...OBJECT, file: 'C16SPE' }],
  ['slayer', { ...OBJECT, file: 'C13SPW0' }],
  ['counterstrike', { ...OBJECT, file: 'C04SPA0' }],
  ['precision', { ...OBJECT, file: 'C12SPA0' }],
  ['hypnotize', { ...OBJECT, file: 'C10SPA0' }],
  ['berserk', { ...OBJECT, file: 'C01SPF' }],
  ['airshield', { ...BARREL, file: 'C01SPA0' }],
  ['protectionfromair', { ...BARREL, file: 'C11SPE0' }],
  ['protectionfromwater', { ...BARREL, file: 'C11SPF0' }],
  ['protectionfromearth', { ...BARREL, file: 'C13SPA0' }],
  ['frenzy', { ...BARREL, file: 'C08SPF0' }],
  ['haste', { ...BARREL, file: 'C15SPA0' }],
  ['disease', { ...BARREL, file: 'SP05_' }],
  ['poison', { ...BARREL, file: 'SP11_' }],
  ['deathcloud', { ...BARREL, file: 'SP04_' }],
  ['implosion', { ...BARREL, file: 'C05SPE0' }],
  ['forgetfulness', { ...BARREL, file: 'C06SPW' }],
  ['fireshield', { ...FLAME, file: 'C05SPF0' }],
  ['protectionfromfire', { ...FLAME, file: 'C11SPW0' }],
  ['antimagic', { ...LIGHT, file: 'C02SPE0' }],
  ['cure', { ...LIGHT, file: 'C03SPW' }],
  ['weakness', { ...LIGHT, file: 'C17SPW0' }],
  ['acidbreath', { ...LIGHT, file: 'C17SPW0' }],
  ['disruptingray', { ...LIGHT, file: 'C07SPA1' }],
  ['blind', { ...LIGHT, file: 'C02SPF0' }],
  ['magicarrow', { ...LIGHT, file: 'C20SPX' }],
  ['icebolt', { ...LIGHT, glow: 0.15, file: 'C08SPW5' }],
  ['deathripple', { ...LIGHT, file: 'C04SPE0' }],
  ['destroyundead', { ...LIGHT, file: 'C14SPA0' }],
  ['resurrection', { ...SPHERE, file: 'C01SPE0' }],
  ['animatedead', { ...SPHERE, file: 'C01SPE0' }],
  ['sacrifice', { ...SPHERE, file: 'C01SPE0' }],
  ['dispel', { ...RING, file: 'C05SPW' }],
  ['dispelhelpful', { ...RING, file: 'C05SPW' }],
  ['frostring', { ...RING, file: 'C07SPW' }],
  ['slow', { ...ROOT, file: 'C09SPE0' }],
  ['bind', { ...ROOT, file: 'SP02_' }],
  ['paralyze', { ...ROOT, file: 'SP10_' }],
  ['fireball', { ...BLAST, file: 'C13SPF' }],
  ['landmine', { ...BLAST, file: 'C09SPF3' }],
  ['inferno', { ...BLAST, file: 'C04SPF0' }],
])
