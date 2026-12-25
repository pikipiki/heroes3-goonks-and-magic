import { fillMessage } from './gameText'
import type {
  MithrilInformation,
  MithrilOffer,
} from '../browser/engine/mithril-schema.mjs'
import type { MithrilSession } from '../browser/mithril-enhancements.mjs'
import type { MessageKey } from '../i18n/messages'
import type {
  MithrilOfferView,
  MithrilPricesView,
  MithrilView,
  TerrainChoiceView,
} from './mithrilView.types'

type Translate = (messageKey: MessageKey) => string

const MINE_KIND = 0
const TOWN_KIND = 8
const WHOLE_INCOME = 100
const SEPARATOR = ' · '

const EFFECTS: readonly MessageKey[] = [
  'mithril.effect.mine',
  'mithril.effect.dwelling',
  'mithril.effect.mill',
  'mithril.effect.university',
  'mithril.effect.shrine',
  'mithril.effect.hut',
  'mithril.effect.monolith',
  'mithril.effect.shipyard',
  'mithril.effect.town',
]

const TERRAINS: readonly MessageKey[] = [
  'mithril.terrain.holyGround',
  'mithril.terrain.cloverField',
  'mithril.terrain.evilFog',
  'mithril.terrain.fieryFields',
  'mithril.terrain.lucidPools',
  'mithril.terrain.magicClouds',
  'mithril.terrain.rocklands',
  'mithril.terrain.magicPlains',
  'mithril.terrain.cursedGround',
]

function listedText(
  messageKeys: readonly MessageKey[],
  place: number,
  translate: Translate,
): string {
  const messageKey = messageKeys[place]

  return messageKey ? translate(messageKey) : ''
}

function listedOffers(
  offers: readonly MithrilOffer[],
  selectedTerrains: MithrilSession['selectedTerrains'],
): readonly MithrilOffer[] {
  return offers.filter((offer) => {
    if (offer.kind !== TOWN_KIND) {
      return true
    }

    const sameTown = terrainOffers(offers, offer)
    const chosen = sameTown.find(
      ({ choice }) => choice === selectedTerrains[offer.id],
    )

    return offer === (chosen ?? sameTown[0])
  })
}

function terrainOffers(
  offers: readonly MithrilOffer[],
  town: MithrilOffer,
): readonly MithrilOffer[] {
  return offers.filter(
    ({ kind, id: siteId }) => kind === TOWN_KIND && siteId === town.id,
  )
}

function effectOf(offer: MithrilOffer, translate: Translate): string {
  const { kind, protection, choice, upgrade, upgrades = [] } = offer
  const isProtectedMine = kind === MINE_KIND && Boolean(protection)
  const effect = isProtectedMine
    ? translate('mithril.protection')
    : listedText(EFFECTS, kind, translate)
  const terrain =
    kind === TOWN_KIND ? listedText(TERRAINS, choice, translate) : ''
  const creatures = upgrades.join(', ') || upgrade

  const parts = [effect, terrain, creatures]
  const knownParts = parts.filter((part) => part !== undefined && part !== '')

  return knownParts.join(SEPARATOR)
}

function incomeOf(
  { dailyIncome, incomePercent = WHOLE_INCOME, resource = '' }: MithrilOffer,
  translate: Translate,
): string {
  if (dailyIncome === undefined) {
    return ''
  }

  const income = `${dailyIncome} ${resource} / ${translate('mithril.day')}`

  return incomePercent === WHOLE_INCOME
    ? income
    : income +
        SEPARATOR +
        fillMessage(translate('mithril.handicap'), incomePercent)
}

function terrainOf(
  offers: readonly MithrilOffer[],
  town: MithrilOffer,
  translate: Translate,
): TerrainChoiceView | null {
  if (town.kind !== TOWN_KIND) {
    return null
  }

  const choices = terrainOffers(offers, town).map(({ choice, cost }) => ({
    value: String(choice),
    label:
      listedText(TERRAINS, choice, translate) +
      SEPARATOR +
      fillMessage(translate('mithril.amount'), cost),
  }))

  const value = String(town.choice)

  return { value, choices }
}

function statusOf(
  { active, days }: MithrilOffer,
  translate: Translate,
): string {
  if (!active) {
    return ''
  }

  return days
    ? fillMessage(translate('mithril.remaining'), days)
    : translate('mithril.enhanced')
}

function detailsOf(
  offer: MithrilOffer,
  translate: Translate,
): readonly string[] {
  const { current } = offer
  const present = current
    ? fillMessage(translate('mithril.current'), current)
    : ''

  const details = [present, incomeOf(offer, translate)]

  return details.filter((detail) => detail !== '')
}

function offersView(
  { panel, pending, selectedTerrains }: MithrilSession,
  translate: Translate,
): readonly MithrilOfferView[] {
  const { offers = [] } = panel.mithril
  const isLocked = pending || !panel.turn

  return listedOffers(offers, selectedTerrains).map((offer) => ({
    offer,
    place: `(${offer.x}, ${offer.y})`,
    effect: effectOf(offer, translate),
    details: detailsOf(offer, translate),
    terrain: terrainOf(offers, offer, translate),
    status: statusOf(offer, translate),
    purchaseLabel: fillMessage(translate('mithril.enhance'), offer.cost),
    isLocked,
    canPurchase: !isLocked && offer.available,
  }))
}

function pricesView({
  title = '',
  help = '',
  prices = [],
}: MithrilInformation): MithrilPricesView | null {
  return prices.length ? { title, help, rows: prices } : null
}

export function mithrilView(
  session: MithrilSession,
  translate: Translate,
): MithrilView {
  const { mithrilEnabled, mithril } = session.panel
  const { amount, information } = mithril
  const sharedTotal = fillMessage(translate('mithril.amount'), amount)

  const total = information?.total ?? sharedTotal
  const hasInformation = Boolean(information)

  const shownPrices = information ? pricesView(information) : null
  const shownOffers = mithrilEnabled ? offersView(session, translate) : null

  return {
    total,
    hasInformation,
    prices: shownPrices,
    offers: shownOffers,
  }
}
