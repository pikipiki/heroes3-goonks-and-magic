import { isLotCount, termsOf } from '../browser/market-exchange.mjs'
import { compactResource, resourceDescriptors } from '../browser/resources.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { MarketSide } from '../browser/market-actions.mjs'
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

  if (draft.status || !terms?.max || !give || !receive) {
    return null
  }

  function partOf(resource: ResourceDescriptor, amount: number): TradePart {
    return {
      name: resource.name,
      picture: pictureOf(resource),
      amount: grouped(
        draft.lots * amount,
        resource.key === GOLD ? GOLD_LANGUAGE : language,
      ),
    }
  }

  return {
    give: partOf(give, terms.price),
    receive: partOf(receive, terms.amount),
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
  return {
    shown: limit ? (typed ?? String(lots)) : '',
    lots,
    max: limit,
    blocked: !limit || status === 'waiting',
  }
}

export function marketView(
  { market, draft }: MarketScreen,
  language: Language,
  pictureOf: ResourcePicture,
): MarketView {
  const { resources, resourceTypes, turn, loanBank } = market
  const rows = resourceDescriptors(resources, resourceTypes, language)
  const terms = termsOf(market, draft)
  const choice = choiceOf(draft, terms?.max ?? 0)
  const isWaiting = draft.status === 'waiting'

  return {
    give: tilesOf(rows, 'give', draft, pictureOf),
    receive: tilesOf(rows, 'receive', draft, pictureOf),
    total: totalOf(rows, draft, terms, language, pictureOf),
    message: messageOf(draft, terms),
    choice,
    tradeLabel: tradeLabelOf(isWaiting, turn),
    waiting: isWaiting,
    canTrade: turn && !choice.blocked && isLotCount(choice.shown, choice.max),
    hasBank: loanBank !== undefined,
  }
}
