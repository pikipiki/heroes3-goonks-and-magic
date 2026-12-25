import { isLotCount, termsOf } from '../browser/market-exchange.mjs'
import { compactResource, resourceDescriptors } from '../browser/resources.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { MarketSide } from '../browser/market-actions.types.mjs'
import type { MarketDraft, MarketTerms } from '../browser/market-exchange.mjs'
import type { ResourceDescriptor } from '../browser/resources.mjs'
import type { MessageKey } from '../i18n/messages'
import type {
  LotChoice,
  MarketScreen,
  MarketTile,
  MarketView,
  ResourcePicture,
  TradePart,
  TradeSummary,
} from './marketView.types'

const GOLD = 'gold'
const GOLD_LANGUAGE = 'fr-FR'
const FIXED_SPACES = /[\u00a0\u202f]/gu

function grouped(value: number, language: string): string {
  return new Intl.NumberFormat(language)
    .format(value)
    .replace(FIXED_SPACES, ' ')
}

function stockText(resource: ResourceDescriptor): string {
  return resource.key === GOLD
    ? grouped(resource.value, GOLD_LANGUAGE)
    : compactResource(resource.value)
}

function tilesOf(
  rows: readonly ResourceDescriptor[],
  side: MarketSide,
  draft: MarketDraft,
  pictureOf: ResourcePicture,
): readonly MarketTile[] {
  const { give, receive, status } = draft
  const isSelling = side === 'give'
  const [chosen, opposite] = isSelling ? [give, receive] : [receive, give]

  return rows.map((resource) => ({
    id: resource.id,
    name: resource.name,
    label: isSelling
      ? `${resource.name} ${stockText(resource)}`
      : resource.name,
    exactLabel: isSelling
      ? `${resource.name} · ${resource.value}`
      : resource.name,
    picture: pictureOf(resource),
    stock: isSelling ? stockText(resource) : '',
    chosen: resource.id === chosen,
    blocked: status === 'waiting' || resource.id === opposite,
  }))
}

function totalOf(
  rows: readonly ResourceDescriptor[],
  draft: MarketDraft,
  terms: MarketTerms | null,
  language: Language,
  pictureOf: ResourcePicture,
): TradeSummary | null {
  const give = rows.find((entry) => entry.id === draft.give)
  const receive = rows.find((entry) => entry.id === draft.receive)

  if (draft.status || !terms?.max) {
    return null
  }

  if (!give || !receive) {
    return null
  }

  function partOf(resource: ResourceDescriptor, amount: number): TradePart {
    const picture = pictureOf(resource)

    const shownAmount = grouped(
      draft.lots * amount,
      resource.key === GOLD ? GOLD_LANGUAGE : language,
    )

    return {
      name: resource.name,
      picture,
      amount: shownAmount,
    }
  }

  const givenPart = partOf(give, terms.price)
  const receivedPart = partOf(receive, terms.amount)

  return {
    give: givenPart,
    receive: receivedPart,
  }
}

function messageOf(
  { status }: MarketDraft,
  terms: MarketTerms | null,
): MessageKey {
  if (status) {
    return `market.${status}`
  }

  return terms ? 'market.shortage' : 'market.prompt'
}

function tradeLabelOf(isWaiting: boolean, isTurn: boolean): MessageKey {
  if (isWaiting) {
    return 'market.waiting'
  }

  return isTurn ? 'market.exchange' : 'market.offTurn'
}

function choiceOf(
  { lots, typed, status }: MarketDraft,
  limit: number,
): LotChoice {
  const shown = limit ? (typed ?? String(lots)) : ''
  const blocked = !limit || status === 'waiting'

  return {
    shown,
    lots,
    max: limit,
    blocked,
  }
}

export function marketView(
  { market, draft }: MarketScreen,
  language: Language,
  pictureOf: ResourcePicture,
): MarketView {
  const { resources, resourceTypes, turn } = market
  const rows = resourceDescriptors(resources, resourceTypes, language)
  const terms = termsOf(market, draft)
  const choice = choiceOf(draft, terms?.max ?? 0)
  const isWaiting = draft.status === 'waiting'

  const total = totalOf(rows, draft, terms, language, pictureOf)
  const message = messageOf(draft, terms)
  const tradeLabel = tradeLabelOf(isWaiting, turn)
  const canTrade =
    turn && !choice.blocked && isLotCount(choice.shown, choice.max)

  const givenPart = tilesOf(rows, 'give', draft, pictureOf)
  const receivedPart = tilesOf(rows, 'receive', draft, pictureOf)

  return {
    give: givenPart,
    receive: receivedPart,
    total,
    message,
    choice,
    tradeLabel,
    waiting: isWaiting,
    canTrade,
  }
}
