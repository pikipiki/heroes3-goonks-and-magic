import { describeHeroHenchman } from './hero-henchman-view.mjs'
import { getLanguage } from './locale-state.mjs'
import { escapeUI } from './ui/primitives.mjs'
import type {
  HeroHenchmanBanner,
  HeroHenchmanCandidate,
  HeroHenchmanCompanion,
  HeroHenchmanSource,
  HeroHenchmanView,
} from './hero-henchman-view.types.mjs'

export { hasHenchmanBanner } from './hero-henchman-view.mjs'

export interface HenchmanUnit {
  readonly id: number
  readonly name?: string | null
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly health?: number
  readonly speed?: number
}

export interface HenchmanCandidate extends HenchmanUnit {
  readonly slot: number
  readonly available?: boolean
}

export interface Henchman {
  readonly revision: number
  readonly unit?: HenchmanUnit | null
  readonly level?: number
  readonly rank?: number
  readonly alive?: boolean
  readonly experience?: number
  readonly nextLevel?: number
  readonly stackExperienceEnabled?: boolean
  readonly stackExperience?: number
  readonly canResurrect?: boolean
  readonly resurrectionCost?: number
  readonly reviveAnywhere?: boolean
  readonly bannerEnabled?: boolean
  readonly bannerStyle?: number
  readonly canEquipBanner?: boolean
  readonly canEquipHeldBanner?: boolean
  readonly canReturnBanner?: boolean
  readonly returnToArmy?: boolean
  readonly replacementLossPercent?: number
  readonly candidates?: readonly HenchmanCandidate[] | null
}

export interface HenchmanSheetOptions {
  readonly portrait?: (unit: HenchmanUnit) => string
  readonly canAct?: boolean
  readonly pending?: boolean
}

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

const say = (french: string, english: string) =>
  getLanguage() === 'fr' ? french : english

const disabledWhen = (condition: boolean) => (condition ? 'disabled' : '')

const statsMarkup = (unit: HenchmanUnit) =>
  `<dl class="creature-stats"><div><dt>ATK</dt><dd>${unit.attack}</dd></div><div><dt>DEF</dt><dd>${unit.defense}</dd></div><div><dt>DMG</dt><dd>${unit.damageMin}–${unit.damageMax}</dd></div><div><dt>HP</dt><dd>${unit.health}</dd></div><div><dt>SPD</dt><dd>${unit.speed}</dd></div></dl>`

function companionActions(state: Henchman, companion: HeroHenchmanCompanion) {
  const resurrect = companion.kind === 'alive'
    ? ''
    : `<button data-henchman-action="2" ${disabledWhen(!companion.canResurrect)}>${say('Ressusciter', 'Resurrect')} · ${state.resurrectionCost} ${say('or', 'gold')}</button>`

  return `<div class="henchman-actions">${resurrect}
   <button data-henchman-action="1" ${disabledWhen(!companion.canDismiss)}>${say('Renvoyer', 'Dismiss')}</button></div>`
}

function companionNotes(
  state: Henchman,
  companion: HeroHenchmanCompanion,
  banner: HeroHenchmanBanner | null,
) {
  const bannerLoss =
    banner?.equipped
      ? `<p>${say('Renvoyer le compagnon fait perdre sa bannière. Tu peux d’abord la remettre dans le sac.', 'Dismissing the henchman loses its banner. You can return it to your backpack first.')}</p>`
      : ''
  const resurrection = state.reviveAnywhere
    ? say(
        'Tu peux ressusciter ton compagnon ici.',
        'You can resurrect your henchman here.',
      )
    : say(
        'La résurrection se fait dans une ville qui t’appartient.',
        'Resurrection requires visiting one of your towns.',
      )

  return `${bannerLoss}
   ${companion.kind === 'alive' ? '' : `<p>${resurrection}</p>`}`
}

function companionMarkup(
  { state, banner }: HeroHenchmanView,
  companion: HeroHenchmanCompanion,
  portrait: (unit: HenchmanUnit) => string,
) {
  const { unit } = companion
  const stackExperience = state.stackExperienceEnabled
    ? `<p>${say('Expérience de troupe', 'Stack experience')} : ${state.stackExperience} · ${say('Rang', 'Rank')} ${state.rank}</p>`
    : ''

  return `${portrait(unit)}<h4>${escapeUI(unit.name)} · ${say('Niveau', 'Level')} ${state.level}</h4>
   <p>${companion.kind === 'alive' ? say('En vie', 'Alive') : say('Mort', 'Dead')} · ${state.experience} XP · ${state.nextLevel} ${say('XP avant le niveau suivant', 'XP until next level')}</p>
   ${stackExperience}
   ${statsMarkup(unit)}
   ${companionActions(state, companion)}
   ${companionNotes(state, companion, banner)}`
}

function equippedBanner({ styles, canReturn }: HeroHenchmanBanner) {
  const banners = getLanguage() === 'fr' ? frenchBanners : englishBanners
  const currentStyle = styles.find(({ selected }) => selected)
  const equipped = currentStyle ? banners[currentStyle.style] : undefined
  const choices = styles.map(
    ({ style, selected, enabled }) =>
      `<button data-henchman-action="4" data-henchman-slot="${style}" aria-pressed="${selected}" ${disabledWhen(!enabled)}>${banners[style]}</button>`,
  )

  return `<p>${say('Style équipé', 'Equipped style')} : ${equipped || ''}</p>
  <div class="henchman-candidates">${choices.join('')}</div>
  <button data-henchman-action="5" ${disabledWhen(!canReturn)}>${say('Remettre dans le sac', 'Return to backpack')}</button>`
}

function bannerMarkup(bannerView: HeroHenchmanBanner) {
  const { showGiveHeld, canGiveHeld, canEquip, equipped } = bannerView
  const heldBanner = showGiveHeld
    ? `<button data-henchman-action="6" ${disabledWhen(!canGiveHeld)}>${say('Donner la bannière portée', 'Give held banner')}</button>`
    : ''
  const banner = equipped
    ? equippedBanner(bannerView)
    : `<p>${say('Une bannière de guerre dans le sac peut être confiée au compagnon.', 'A Warlord’s Banner in your backpack can be given to the henchman.')}</p><button data-henchman-action="3" ${disabledWhen(!canEquip)}>${say('Équiper la bannière', 'Equip banner')}</button>`

  return `<section class="hero-secondary"><h3>${say('Bannière de guerre', 'Warlord’s Banner')}</h3>
  ${heldBanner}
  ${banner}</section>`
}

function candidateMarkup(
  { candidate, enabled }: HeroHenchmanCandidate,
  portrait: (unit: HenchmanUnit) => string,
) {
  return `<button data-henchman-action="0" data-henchman-slot="${candidate.slot}" data-henchman-creature="${candidate.id}" ${disabledWhen(!enabled)}>${portrait(candidate)}<span>${escapeUI(candidate.name)}</span></button>`
}

function choiceMarkup(
  { state, candidates: choices }: HeroHenchmanView,
  portrait: (unit: HenchmanUnit) => string,
) {
  const { replacementLossPercent: loss } = state
  const departure =
    state.returnToArmy === false
      ? say(
          'Lors d’un remplacement, le précédent compagnon quitte le héros.',
          'When replaced, the previous henchman leaves the hero.',
        )
      : say(
          'Lors d’un remplacement, ton ancien compagnon vivant retourne dans ton armée.',
          'Replacing a living henchman returns it to your army.',
        )
  const replacementLoss =
    loss !== undefined && loss > 0
      ? `<p>${say('Un remplacement fait perdre', 'Replacement loses')} ${loss} % ${say('de l’expérience de combat du compagnon.', 'of the henchman’s battle experience.')}</p>`
      : ''
  const candidates = choices.map((candidate) => candidateMarkup(candidate, portrait))

  return `<section class="hero-secondary"><h3>${say('Choisir un compagnon', 'Choose a henchman')}</h3>
  <p>${say('Une créature quitte son groupe pour devenir ton compagnon.', 'One creature leaves its stack to become your companion.')} ${departure}</p>
  ${replacementLoss}
  <div class="henchman-candidates">${candidates.join('')}</div></section>`
}

export function renderHenchmanSheet(
  hero: HeroHenchmanSource,
  {
    portrait = () => '',
    canAct = false,
    pending = false,
  }: HenchmanSheetOptions = {},
): string {
  const view = describeHeroHenchman(hero, { canAct, pending })
  if (!view) {
    return ''
  }

  const { companion, banner } = view
  const current = companion.kind === 'empty'
    ? `<p>${say('Aucun compagnon choisi.', 'No companion selected.')}</p>`
    : companionMarkup(view, companion, portrait)

  return `<div class="henchman-sheet">
  <section class="hero-specialty"><div>
   <h3>${say('Compagnon', 'Henchman')}</h3>
   <p>${say('Choisis une créature de ton armée : elle combat et progresse comme compagnon, en plus de ton commandant.', 'Choose a creature from your army to fight and gain experience as a companion alongside your commander.')}</p>
   ${current}
  </div></section>
  ${banner ? bannerMarkup(banner) : ''}
  ${choiceMarkup(view, portrait)}
 </div>`
}
