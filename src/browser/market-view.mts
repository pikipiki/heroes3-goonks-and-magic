import { getLanguage } from './locale-state.mjs'
import {
  createImage,
  createLabel,
  grouped,
  iconOf,
  marketWords,
  resourceName,
} from './market-labels.mjs'
import { marketBankTitle } from './market-loan-bank.mjs'
import { paintMarketTotal, type MarketDeal } from './market-total.mjs'
import { required } from './required-value.mjs'
import { compactResource, type ResourceDescriptor } from './resources.mjs'
import {
  createUIElement,
  renderMarkup,
  useScreenComponents,
} from './ui/material-components.mjs'
import { createScrollAnchor } from './ui/scroll-anchor.mjs'

const markup = `<header class="market-header"><img src="./web/h3-theme/resource-gold.png" alt=""><h2 id="market-title"></h2></header>
 <div class="market-sides"><section aria-labelledby="market-give"><h3 id="market-give"></h3><div class="market-grid" data-side="give"></div></section>
 <section aria-labelledby="market-receive"><h3 id="market-receive"></h3><div class="market-grid" data-side="receive"></div></section></div>
 <section class="market-deal"><div class="market-total" role="status" aria-live="polite"></div><div class="market-order"><div class="market-stepper">
 <button type="button" data-market="minus">−</button><input type="number" inputmode="numeric" min="1" step="1"><button type="button" data-market="plus">+</button><button type="button" data-market="max"></button>
 </div></div><footer class="market-view-actions"><button type="button" data-market="classic"></button><button class="primary" type="button" data-market="trade"></button><button class="primary" type="button" data-market="close">← Back</button></footer></section>`

const warmedIcons = new Map<string, HTMLImageElement>()

export function warmIcon(url: string) {
  if (!url || warmedIcons.has(url)) return

  const image = new Image()
  warmedIcons.set(url, image)
  image.src = url
  image.decode?.().catch(() => undefined)
}

const elementIn = <Kind extends HTMLElement>(
  panel: Element,
  selector: string,
) => required(panel.querySelector<Kind>(selector), `market ${selector}`)

const controlIn = (panel: Element, name: string) =>
  elementIn<HTMLButtonElement>(panel, `[data-market=${name}]`)

export function mountMarketView(panel: HTMLElement) {
  renderMarkup(panel, markup)
  useScreenComponents(panel)
  const sides = [...panel.querySelectorAll<HTMLElement>('[data-side]')]

  return {
    amount: elementIn<HTMLInputElement>(panel, 'input'),
    total: elementIn(panel, '.market-total'),
    classic: controlIn(panel, 'classic'),
    close: controlIn(panel, 'close'),
    minus: controlIn(panel, 'minus'),
    plus: controlIn(panel, 'plus'),
    max: controlIn(panel, 'max'),
    trade: controlIn(panel, 'trade'),
    anchors: new Map(
      sides.map((side) => [
        side.dataset['side'],
        createScrollAnchor(required(side.parentElement, 'market side')),
      ]),
    ),
    signature: '',
    totalKey: '',
  }
}

export type MarketView = ReturnType<typeof mountMarketView>

function createResourceButton(resource: ResourceDescriptor, selling: boolean) {
  const button = createUIElement('button')
  button.type = 'button'
  button.dataset['resourceId'] = String(resource.id)
  const url = iconOf(resource)
  warmIcon(url)
  if (url) button.append(createImage(url, ''))

  button.append(createLabel('span', 'market-resource-name'))
  if (selling) button.append(createLabel('small', 'market-resource-amount'))

  return button
}

function paintBankLink(panel: Element, available: boolean) {
  const existing = panel.querySelector<HTMLElement>('[data-market=loan-bank]')
  if (!available) {
    existing?.remove()

    return
  }

  const link = existing ?? createUIElement('button')
  if (!existing) {
    link.setAttribute('type', 'button')
    link.dataset['market'] = 'loan-bank'
    elementIn(panel, '.market-header').append(link)
  }

  link.textContent = marketBankTitle()
}

function paintTexts(panel: Element, view: MarketView, deal: MarketDeal) {
  const text = marketWords[getLanguage()]
  const { pending, turn } = deal
  const ready = turn ? text.trade : text.offTurn
  elementIn(panel, '#market-title').textContent = text.title
  elementIn(panel, '#market-give').textContent = text.give
  elementIn(panel, '#market-receive').textContent = text.receive
  view.classic.textContent = text.classic
  view.close.setAttribute('aria-label', text.close)
  view.minus.setAttribute('aria-label', text.minus)
  view.plus.setAttribute('aria-label', text.plus)
  view.max.textContent = text.max
  view.trade.textContent = pending ? text.waiting : ready
  view.trade.setAttribute('aria-busy', String(pending))
  view.amount.setAttribute('aria-label', text.quantity)
}

function paintControls(view: MarketView, deal: MarketDeal) {
  const { amount, trade, minus, plus, max } = view
  const { lots, turn } = deal
  const blocked = !deal.max || deal.pending
  amount.max = String(Math.max(1, deal.max))
  if (document.activeElement !== amount)
    amount.value = deal.max ? String(lots) : ''

  trade.disabled = !turn || blocked
  amount.disabled = blocked
  minus.disabled = blocked || lots <= 1
  plus.disabled = blocked || lots >= deal.max
  max.disabled = blocked || lots >= deal.max
}

const stockText = ({ key, value }: ResourceDescriptor) =>
  key === 'gold' ? grouped(value, 'fr-FR') : compactResource(value)

function paintResource(
  button: HTMLButtonElement,
  resource: ResourceDescriptor,
  deal: MarketDeal,
  selling: boolean,
) {
  const name = resourceName(resource)
  const { give, receive, pending } = deal
  const [chosen, opposite] = selling ? [give, receive] : [receive, give]
  button.disabled = pending || resource.id === opposite
  button.setAttribute('aria-pressed', String(resource.id === chosen))
  if (selling)
    elementIn(button, '.market-resource-amount').textContent =
      stockText(resource)

  elementIn(button, '.market-resource-name').textContent = name
  button.title = selling ? `${name} · ${resource.value}` : name
  button.setAttribute('aria-label', button.title)
}

function paintGrids(panel: Element, view: MarketView, deal: MarketDeal) {
  const { rows } = deal
  const signature = JSON.stringify(
    rows.map(({ id: resourceId, key, icon, scope }) => [
      resourceId,
      key,
      icon,
      scope,
    ]),
  )
  const changed = signature !== view.signature
  view.signature = signature
  for (const grid of panel.querySelectorAll<HTMLElement>('.market-grid')) {
    const selling = grid.dataset['side'] === 'give'
    if (changed)
      grid.replaceChildren(
        ...rows.map((resource) => createResourceButton(resource, selling)),
      )

    const buttons = grid.querySelectorAll<HTMLButtonElement>(
      ':scope > [data-resource-id]',
    )
    for (const [index, button] of buttons.entries())
      paintResource(
        button,
        required(rows[index], 'market resource'),
        deal,
        selling,
      )
  }
}

export function paintMarketView(
  panel: Element,
  view: MarketView,
  deal: MarketDeal,
) {
  const { status, quote, max } = deal
  const text = marketWords[getLanguage()]
  paintBankLink(panel, deal.bank)
  paintTexts(panel, view, deal)
  paintControls(view, deal)
  paintGrids(panel, view, deal)
  if (!status && quote && max) {
    paintMarketTotal(view, deal, quote)

    return
  }

  const advice = quote ? text.shortage : text.prompt
  view.totalKey = ''
  delete view.total.dataset['trade']
  view.total.textContent = status ? text[status] : advice
  view.total.removeAttribute('aria-label')
}
