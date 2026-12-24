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
function createTotalItem(name, url) {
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
export function paintMarketTotal(view, deal, quote) {
  const { total } = view
  const { rows, give, receive, lots } = deal
  const describe = (resourceId, amount) => {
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
