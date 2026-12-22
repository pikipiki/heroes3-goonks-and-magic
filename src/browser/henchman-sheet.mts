import { getLanguage } from './locale-state.mjs'

export interface HenchmanCreature {
  readonly name?: string | null
}

export interface HenchmanUnit extends HenchmanCreature {
  readonly attack: number
  readonly defense: number
  readonly damageMin: number
  readonly damageMax: number
  readonly health: number
  readonly speed: number
}

export interface HenchmanCandidate extends HenchmanCreature {
  readonly slot: number
  readonly id?: number
  readonly available?: unknown
}

export interface HenchmanState {
  readonly unit?: HenchmanUnit | null
  readonly alive?: unknown
  readonly level?: number
  readonly experience?: number
  readonly nextLevel?: number
  readonly stackExperienceEnabled?: unknown
  readonly stackExperience?: number
  readonly rank?: number
  readonly canResurrect?: unknown
  readonly resurrectionCost?: number
  readonly reviveAnywhere?: unknown
  readonly returnToArmy?: unknown
  readonly replacementLossPercent?: number | null
  readonly bannerEnabled?: unknown
  readonly bannerStyle?: number | null
  readonly canEquipHeldBanner?: unknown
  readonly canReturnBanner?: unknown
  readonly canEquipBanner?: unknown
  readonly candidates?: readonly HenchmanCandidate[] | null
}

export interface HenchmanHero {
  readonly henchman?: HenchmanState | null
  readonly picked?: unknown
}

type Portrait = (creature: HenchmanCreature) => string

export interface HenchmanSheetOptions {
  readonly portrait?: Portrait
  readonly canAct?: unknown
  readonly pending?: unknown
}

interface SheetContext {
  readonly state: HenchmanState
  readonly french: boolean
  readonly disabled: boolean
  readonly held: boolean
  readonly locked: boolean
  readonly portrait: Portrait
}

const entities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const escapeText = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (char) => String(entities[char]))

const frenchBanners = [
  'Vitalité',
  'Attaque',
  'Défense',
  'Dégâts',
  'Vitesse',
  'Expérience',
  'Réduction de défense',
  'Blocage partiel',
  'Ripostes',
]
const englishBanners = [
  'Health',
  'Attack',
  'Defence',
  'Damage',
  'Speed',
  'Experience',
  'Defence reduction',
  'Partial block',
  'Retaliations',
]
const disabledWhen = (condition: unknown): string =>
  condition ? 'disabled' : ''
const hasBanner = (state: HenchmanState): boolean =>
  Number(state.bannerStyle) >= 0

function unitMarkup(
  unit: HenchmanUnit,
  { state, french, disabled, portrait }: SheetContext,
): string {
  return `${portrait(unit)}<h4>${escapeText(unit.name)} · ${french ? 'Niveau' : 'Level'} ${state.level}</h4>
   <p>${state.alive ? (french ? 'En vie' : 'Alive') : french ? 'Mort' : 'Dead'} · ${state.experience} XP · ${state.nextLevel} ${french ? 'XP avant le niveau suivant' : 'XP until next level'}</p>
   ${state.stackExperienceEnabled ? `<p>${french ? 'Expérience de troupe' : 'Stack experience'} : ${state.stackExperience} · ${french ? 'Rang' : 'Rank'} ${state.rank}</p>` : ''}
   <dl class="creature-stats"><div><dt>ATK</dt><dd>${unit.attack}</dd></div><div><dt>DEF</dt><dd>${unit.defense}</dd></div><div><dt>DMG</dt><dd>${unit.damageMin}–${unit.damageMax}</dd></div><div><dt>HP</dt><dd>${unit.health}</dd></div><div><dt>SPD</dt><dd>${unit.speed}</dd></div></dl>
   <div class="henchman-actions">${state.alive ? '' : `<button data-henchman-action="2" ${disabledWhen(disabled || !state.canResurrect)}>${french ? 'Ressusciter' : 'Resurrect'} · ${state.resurrectionCost} ${french ? 'or' : 'gold'}</button>`}
   <button data-henchman-action="1" ${disabledWhen(disabled)}>${french ? 'Renvoyer' : 'Dismiss'}</button></div>
   ${state.bannerEnabled && hasBanner(state) ? `<p>${french ? 'Renvoyer le compagnon fait perdre sa bannière. Tu peux d’abord la remettre dans le sac.' : 'Dismissing the henchman loses its banner. You can return it to your backpack first.'}</p>` : ''}
   ${state.alive ? '' : `<p>${state.reviveAnywhere ? (french ? 'Tu peux ressusciter ton compagnon ici.' : 'You can resurrect your henchman here.') : french ? 'La résurrection se fait dans une ville qui t’appartient.' : 'Resurrection requires visiting one of your towns.'}</p>`}`
}

function equippedBannerMarkup({
  state,
  french,
  disabled,
}: SheetContext): string {
  const banners = french ? frenchBanners : englishBanners
  const names = Object.fromEntries(Object.entries(banners))
  return `<p>${french ? 'Style équipé' : 'Equipped style'} : ${names[String(state.bannerStyle)] || ''}</p>
  <div class="henchman-candidates">${banners.map((name, style) => `<button data-henchman-action="4" data-henchman-slot="${style}" aria-pressed="${state.bannerStyle === style}" ${disabledWhen(disabled || state.bannerStyle === style)}>${name}</button>`).join('')}</div>
  <button data-henchman-action="5" ${disabledWhen(disabled || !state.canReturnBanner)}>${french ? 'Remettre dans le sac' : 'Return to backpack'}</button>`
}

function bannerMarkup(context: SheetContext): string {
  const { state, french, disabled, held, locked } = context
  return `<section class="hero-secondary"><h3>${french ? 'Bannière de guerre' : 'Warlord’s Banner'}</h3>
  ${held && state.canEquipHeldBanner ? `<button data-henchman-action="6" ${disabledWhen(locked)}>${french ? 'Donner la bannière portée' : 'Give held banner'}</button>` : ''}
  ${
    hasBanner(state)
      ? equippedBannerMarkup(context)
      : `<p>${french ? 'Une bannière de guerre dans le sac peut être confiée au compagnon.' : 'A Warlord’s Banner in your backpack can be given to the henchman.'}</p><button data-henchman-action="3" ${disabledWhen(disabled || !state.canEquipBanner)}>${french ? 'Équiper la bannière' : 'Equip banner'}</button>`
  }</section>`
}

function candidatesMarkup({
  state,
  french,
  disabled,
  portrait,
}: SheetContext): string {
  return `<section class="hero-secondary"><h3>${french ? 'Choisir un compagnon' : 'Choose a henchman'}</h3>
  <p>${french ? 'Une créature quitte son groupe pour devenir ton compagnon.' : 'One creature leaves its stack to become your companion.'} ${state.returnToArmy === false ? (french ? 'Lors d’un remplacement, le précédent compagnon quitte le héros.' : 'When replaced, the previous henchman leaves the hero.') : french ? 'Lors d’un remplacement, ton ancien compagnon vivant retourne dans ton armée.' : 'Replacing a living henchman returns it to your army.'}</p>
  ${Number(state.replacementLossPercent) > 0 ? `<p>${french ? 'Un remplacement fait perdre' : 'Replacement loses'} ${state.replacementLossPercent} % ${french ? 'de l’expérience de combat du compagnon.' : 'of the henchman’s battle experience.'}</p>` : ''}
  <div class="henchman-candidates">${(state.candidates || []).map((candidate) => `<button data-henchman-action="0" data-henchman-slot="${candidate.slot}" data-henchman-creature="${candidate.id}" ${disabledWhen(disabled || !candidate.available)}>${portrait(candidate)}<span>${escapeText(candidate.name)}</span></button>`).join('')}</div></section>`
}

export function renderHenchmanSheet(
  hero: HenchmanHero,
  {
    portrait = () => '',
    canAct = false,
    pending = false,
  }: HenchmanSheetOptions = {},
): string {
  const french = getLanguage() === 'fr'
  const state = hero.henchman
  if (!state) return ''
  const { unit } = state
  const held = !!hero.picked
  const locked = !canAct || !!pending
  const context: SheetContext = {
    state,
    french,
    held,
    locked,
    disabled: locked || held,
    portrait,
  }
  return `<div class="henchman-sheet">
  <section class="hero-specialty"><div>
   <h3>${french ? 'Compagnon' : 'Henchman'}</h3>
   <p>${french ? 'Choisis une créature de ton armée : elle combat et progresse comme compagnon, en plus de ton commandant.' : 'Choose a creature from your army to fight and gain experience as a companion alongside your commander.'}</p>
   ${unit ? unitMarkup(unit, context) : `<p>${french ? 'Aucun compagnon choisi.' : 'No companion selected.'}</p>`}
  </div></section>
  ${unit && state.bannerEnabled ? bannerMarkup(context) : ''}
  ${candidatesMarkup(context)}
 </div>`
}
