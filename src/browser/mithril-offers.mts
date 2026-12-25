import { getLanguage } from './locale-state.mjs'
import { escapeUI } from './ui/material-components.mjs'

export interface MithrilOffer {
  readonly id: number
  readonly name?: string
  readonly x?: number
  readonly y?: number
  readonly kind?: number
  readonly choice?: number | null
  readonly cost?: number
  readonly available?: boolean
  readonly active?: boolean
  readonly days?: number
  readonly protection?: boolean
  readonly description?: string
  readonly current?: string
  readonly upgrade?: string
  readonly upgrades?: readonly string[]
  readonly dailyIncome?: number
  readonly resource?: string
  readonly incomePercent?: number
}

interface ListedOffer extends MithrilOffer {
  readonly terrainChoices?: readonly MithrilOffer[]
}

interface MithrilInformation {
  readonly total?: string
  readonly title?: string
  readonly help?: string
  readonly prices?: readonly string[]
}

export interface MithrilData {
  readonly amount?: number
  readonly revision?: number
  readonly information?: MithrilInformation | null
  readonly offers?: readonly MithrilOffer[]
}

interface OfferOptions {
  readonly pending?: boolean
  readonly canAct?: boolean | undefined
  readonly selectedTerrains?: Readonly<Record<string, number>>
}

const terrainKind = 8
const english = {
  kinds: [
    'Double production for 7 days',
    'Upgrade creatures',
    'Double weekly production',
    'Advanced University: upgrade Basic skills for 3000 gold',
    'Change the offered spell',
    'Change the offered skill',
    'Explore exits',
    'Build a lighthouse',
    'Magical siege terrain',
  ],
  terrains: [
    'Holy Ground',
    'Clover Field',
    'Evil Fog',
    'Fiery Fields',
    'Lucid Pools',
    'Magic Clouds',
    'Rocklands',
    'Magic Plains',
    'Cursed Ground',
  ],
  protection: 'Protect against the next weekly resource change',
  current: 'Current',
  day: 'day',
  handicap: 'Before income handicap',
  terrain: 'Siege terrain',
  remaining: 'days remaining',
  enhanced: 'Enhanced',
  enhance: 'Enhance',
  none: 'No eligible site is accessible. Mines and dwellings must belong to your team; move a hero next to other sites.',
}
const french: typeof english = {
  kinds: [
    'Production doublée pendant 7 jours',
    'Améliorer les créatures',
    'Production hebdomadaire doublée',
    'Université avancée : compétences de base améliorables pour 3000 or',
    'Changer le sort proposé',
    'Changer la compétence proposée',
    'Explorer les sorties',
    'Construire un phare',
    'Terrain magique de siège',
  ],
  terrains: [
    'Terres saintes',
    'Trèfles',
    'Brouillard maléfique',
    'Champs de feu',
    'Lacs lucides',
    'Nuages magiques',
    'Rocailles',
    'Plaines magiques',
    'Terre maudite',
  ],
  protection:
    'Protéger contre le prochain changement hebdomadaire de ressource',
  current: 'Actuellement',
  day: 'jour',
  handicap: 'Avant handicap de revenus',
  terrain: 'Terrain de siège',
  remaining: 'jours restants',
  enhanced: 'Amélioré',
  enhance: 'Améliorer',
  none: 'Aucun site améliorable accessible. Les mines et logements doivent appartenir à ton équipe ; place un héros à côté des autres sites.',
}

type MithrilText = typeof english

export const choiceOf = ({ choice }: MithrilOffer) => choice ?? 0

const upgradeText = ({ upgrade, upgrades }: MithrilOffer) =>
  Array.isArray(upgrades) && upgrades.length
    ? upgrades.join(', ')
    : upgrade || ''

function listedOffers(
  offers: readonly MithrilOffer[],
  selectedTerrains: Readonly<Record<string, number>>,
) {
  const seenTowns = new Set<number>()
  const listed: ListedOffer[] = []
  for (const offer of offers) {
    if (offer.kind !== terrainKind) {
      listed.push(offer)
      continue
    }

    if (seenTowns.has(offer.id)) continue

    seenTowns.add(offer.id)
    const terrainChoices = offers.filter(
      (row) => row.kind === terrainKind && row.id === offer.id,
    )
    const selected =
      terrainChoices.find(
        (row) => choiceOf(row) === selectedTerrains[offer.id],
      ) || offer
    listed.push({ ...selected, terrainChoices })
  }

  return listed
}

function effectMarkup(offer: ListedOffer, text: MithrilText) {
  const { kind } = offer
  const effect =
    kind === 0 && offer.protection
      ? text.protection
      : (kind !== undefined && text.kinds[kind]) || offer.description || ''
  const terrain =
    kind === terrainKind ? ` · ${text.terrains[choiceOf(offer)]}` : ''
  const upgrade = upgradeText(offer)

  return `<p>${escapeUI(effect)}${terrain}${upgrade ? ` · ${escapeUI(upgrade)}` : ''}</p>`
}

function incomeMarkup(offer: ListedOffer, text: MithrilText) {
  const { dailyIncome, incomePercent, resource } = offer
  if (dailyIncome === undefined) return ''

  const handicap =
    incomePercent !== undefined && incomePercent !== 100
      ? ` · ${text.handicap} (${incomePercent} %)`
      : ''

  return `<p>${dailyIncome} ${escapeUI(resource)} / ${text.day}${handicap}</p>`
}

function terrainMarkup(offer: ListedOffer, text: MithrilText, locked: boolean) {
  if (!offer.terrainChoices) return ''

  const options = offer.terrainChoices.map((row) => {
    const choice = choiceOf(row)
    const selected = choice === choiceOf(offer) ? 'selected' : ''

    return `<option value="${choice}" ${selected}>${escapeUI(text.terrains[choice])} · ${row.cost} Mithril</option>`
  })

  return `<label>${text.terrain}<select data-mithril-terrain="${offer.id}" ${locked ? 'disabled' : ''}>${options.join('')}</select></label>`
}

function purchaseMarkup(
  offer: ListedOffer,
  text: MithrilText,
  locked: boolean,
) {
  if (offer.active)
    return `<p>${offer.days ? `${offer.days} ${text.remaining}` : text.enhanced}</p>`

  const disabled = locked || !offer.available ? 'disabled' : ''

  return `<button data-mithril-buy="${offer.id}" data-mithril-choice="${choiceOf(offer)}" ${disabled}>${text.enhance} · ${offer.cost} Mithril</button>`
}

const offerMarkup = (
  offer: ListedOffer,
  text: MithrilText,
  locked: boolean,
) => `<article>
 <h3>${escapeUI(offer.name)} <small>(${offer.x}, ${offer.y})</small></h3>
 ${effectMarkup(offer, text)}
 ${offer.current ? `<p>${text.current} : ${escapeUI(offer.current)}</p>` : ''}
 ${incomeMarkup(offer, text)}
 ${terrainMarkup(offer, text, locked)}
 ${purchaseMarkup(offer, text, locked)}
 </article>`

export function renderMithrilOffers(
  data: MithrilData,
  { pending = false, canAct = false, selectedTerrains = {} }: OfferOptions = {},
): string {
  const text = getLanguage() === 'fr' ? french : english
  const locked = pending || !canAct
  const offers = listedOffers(data.offers || [], selectedTerrains)
  const amount = data.information ? '' : `<p>${data.amount ?? 0} Mithril</p>`
  const articles = offers.map((offer) => offerMarkup(offer, text, locked))

  return `${amount}<div class="mithril-offers">${articles.join('')}</div>${data.offers?.length ? '' : `<p>${text.none}</p>`}`
}

export function mithrilInformationMarkup(
  information: MithrilInformation | null | undefined,
  pricesOpen: boolean,
) {
  if (!information) return ''

  const { help, prices, title, total } = information
  const priceList =
    pricesOpen && prices?.length
      ? `<section id="mithril-price-list"><h3>${escapeUI(title)}</h3><p>${escapeUI(help)}</p><ol>${prices.map((row) => `<li>${escapeUI(row)}</li>`).join('')}</ol></section>`
      : ''
  const attributes = priceList ? ' aria-controls="mithril-price-list"' : ''
  const toggle = prices?.length
    ? `<button data-mithril-prices aria-expanded="${Boolean(priceList)}"${attributes}>${escapeUI(title)}</button>`
    : ''

  return `<section class="mithril-information"><p>${escapeUI(total)}</p>${toggle}${priceList}</section>`
}
