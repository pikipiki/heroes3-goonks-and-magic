import { getLanguage } from './locale-state.mjs'
import {
  createImage,
  createLabel,
  grouped,
  iconOf,
  marketWords,
  resourceName,
} from './market-labels.mjs'
import { required } from './required-value.mjs'
import type { ResourceDescriptor } from './resources.mjs'

export type MarketQuote = readonly [
  given: number,
  received: number,
  price: number,
  amount: number,
]

export interface MarketDeal {
  readonly rows: readonly ResourceDescriptor[]
  readonly give: number | null
  readonly receive: number | null
  readonly quote: MarketQuote | undefined
  readonly max: number
  readonly lots: number
  readonly pending: boolean
  readonly turn: boolean
  readonly bank: boolean
  readonly status: '' | 'waiting' | 'success' | 'timeout'
}

interface TotalView {
  readonly total: HTMLElement
  totalKey: string
}

function createTotalItem(name: string, url: string) {
  const item = createLabel('span', 'market-total-resource')
  item.append(createLabel('strong', 'market-total-value'))
  if (url) {
    const icon = createImage(url, name)
    icon.title = name
    icon.width = 26
    icon.height = 24
    item.append(icon)
  } else {
    const fallback = document.createElement('span')
    fallback.textContent = name
    item.append(fallback)
  }

  return item
}

function createArrow() {
  const arrow = document.createElement('span')
  arrow.textContent = '→'
  arrow.setAttribute('aria-hidden', 'true')

  return arrow
}

export function paintMarketTotal(
  view: TotalView,
  deal: MarketDeal,
  quote: MarketQuote,
) {
  const { total } = view
  const { rows, give, receive, lots } = deal

  const describe = (resourceId: number | null, amount: number) => {
    const resource = required(
      rows.find((row) => row.id === resourceId),
      'market resource',
    )
    const language = resource.key === 'gold' ? 'fr-FR' : getLanguage()

    return {
      resourceId,
      name: resourceName(resource),
      url: iconOf(resource),
      amount: grouped(lots * amount, language),
    }
  }

  const source = describe(give, quote[2])
  const target = describe(receive, quote[3])
  const pair = [source, target]
  const key = JSON.stringify(
    pair.map(({ resourceId, name, url }) => [resourceId, name, url]),
  )
  if (key !== view.totalKey) {
    view.totalKey = key
    total.dataset['trade'] = 'true'
    total.replaceChildren(
      createTotalItem(source.name, source.url),
      createArrow(),
      createTotalItem(target.name, target.url),
    )
  }

  const values = total.querySelectorAll('.market-total-value')
  for (const [index, { amount }] of pair.entries()) {
    const value = required(values[index], 'market amount')
    if (value.textContent !== amount) value.textContent = amount
  }

  total.setAttribute(
    'aria-label',
    `${marketWords[getLanguage()].total}: ${source.amount} ${source.name} → ${target.amount} ${target.name}`,
  )
}
