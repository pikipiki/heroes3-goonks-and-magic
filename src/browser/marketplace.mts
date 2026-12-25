import { marketOrders } from './engine/town-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  contentKey,
  dealOf,
  expectedStock,
  isSettled,
  rowsOf,
  termsOf,
  untouched,
  type Draft,
  type LoanMarket,
  type Market,
  type MarketState,
} from './market-exchange.mjs'
import { renderLoanBank } from './market-loan-bank.mjs'
import {
  mountMarketView,
  paintMarketView,
  warmIcon,
  type MarketView,
} from './market-view.mjs'
import { required } from './required-value.mjs'
import { resourceDescriptors, resourceIconURL } from './resources.mjs'
import { createTimer } from './timed-wait.mjs'
import { renderMarkup } from './ui/material-components.mjs'

interface MarketOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
  readonly refresh: () => void
}

const answerLimit = 4000

function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'market-page'
  panel.setAttribute('aria-labelledby', 'market-title')

  return panel
}

function warmResourceIcons() {
  for (const resource of resourceDescriptors(Array(7).fill(0)))
    warmIcon(resourceIconURL(resource))
}

interface FieldListeners {
  readonly input: () => void
  readonly change: () => void
}

function createDisplay(
  { root, command }: MarketOptions,
  market: Market,
  listeners: FieldListeners,
) {
  const playArea = root.querySelector('.mobile-play')
  const panel = createPanel()
  let view: MarketView | null = null
  let bankOpen = false
  let bankKey = ''

  const mountedView = () => required(view, 'market view')

  function mount() {
    required(playArea, 'market play area').append(panel)
    view = mountMarketView(panel)
    view.amount.addEventListener('input', listeners.input)
    view.amount.addEventListener('change', listeners.change)
    bankOpen = false
    bankKey = ''
  }

  function unmount() {
    const { amount } = mountedView()
    amount.removeEventListener('input', listeners.input)
    amount.removeEventListener('change', listeners.change)
    renderMarkup(panel, '')
    panel.remove()
    view = null
    bankOpen = false
  }

  function paintBank(bank: LoanMarket) {
    const key = JSON.stringify([bank.loanBank, bank.turn, getLanguage()])
    if (key === bankKey) return

    bankKey = key
    renderLoanBank(panel, bank, rowsOf(market.state), command)
  }

  return {
    panel,
    mount,
    get view() {
      return mountedView()
    },
    openBank() {
      bankOpen = true
    },
    show() {
      const { state, classic } = market
      const open = state.mode === 'market'
      const mobile = open && !classic
      if (mobile && !panel.isConnected) mount()

      if (!mobile && panel.isConnected) unmount()

      if (open) root.dataset['marketView'] = classic ? 'classic' : 'mobile'
      else delete root.dataset['marketView']
    },
    render() {
      if (!panel.isConnected) return

      const { state } = market
      const { loanBank } = state
      if (bankOpen && loanBank) {
        paintBank({ ...state, loanBank })

        return
      }

      if (bankOpen) mount()

      paintMarketView(panel, mountedView(), dealOf(market))
    },
    anchor: (side: string | undefined) =>
      required(mountedView().anchors.get(side), 'market anchor'),
  }
}

type MarketDisplay = ReturnType<typeof createDisplay>

function createExchange(
  { command }: MarketOptions,
  market: Market,
  display: MarketDisplay,
) {
  const { draft } = market
  const answer = createTimer(answerLimit, () => {
    clear()
    draft.status = 'timeout'
    display.render()
  })

  function clear() {
    answer.stop()
    draft.pending = null
  }

  return {
    clear,
    settle() {
      if (!draft.pending || !isSettled(market.state, draft.pending)) return

      clear()
      draft.status = 'success'
      draft.lots = 1
    },
    trade() {
      const { state } = market
      const { quote, max } = termsOf(state, draft)
      const { lots, pending } = draft
      if (!state.turn || pending || !quote || lots < 1 || lots > max) return

      const [give, receive, price, amount] = quote
      const anchor = display.anchor('give')
      draft.pending = expectedStock(state, quote, lots)
      draft.status = 'waiting'
      anchor.begin()
      marketOrders.trade(command, { give, receive, lots, price, amount })
      answer.start()
      display.render()
      anchor.restore()
    },
  }
}

function chooseResource(
  button: HTMLButtonElement,
  draft: Draft,
  display: MarketDisplay,
) {
  const { side } = required(
    button.closest<HTMLElement>('[data-side]'),
    'market side',
  ).dataset
  const field = side === 'give' ? 'give' : 'receive'
  draft[field] = Number(button.dataset['resourceId'])
  draft.lots = 1
  draft.status = ''
  display.render()
  display.anchor(side).restore()
}

function changeLots(action: string | undefined, { state, draft }: Market) {
  if (action === 'minus') draft.lots--

  if (action === 'plus') draft.lots++

  if (action === 'max') draft.lots = termsOf(state, draft).max
}

export function createMarketplace(options: MarketOptions) {
  const { command, refresh } = options
  const draft: Draft = { ...untouched }
  const market: Market = { draft, state: {}, classic: false }
  const display = createDisplay(options, market, {
    input: updateLots,
    change: restoreLots,
  })
  const exchange = createExchange(options, market, display)
  const { panel, render } = display

  function press(action: string | undefined) {
    if (action === 'close') marketOrders.close(command)
    else if (action === 'trade') exchange.trade()
    else if (action === 'classic') {
      market.classic = true
      display.show()
      refresh()
    } else {
      if (action === 'loan-bank') display.openBank()

      if (action === 'loan-back') display.mount()

      changeLots(action, market)
      render()
    }
  }

  function updateLots() {
    const { amount, trade } = display.view
    const typed = Number(amount.value)
    const { max } = termsOf(market.state, draft)
    if (!Number.isInteger(typed) || typed < 1 || typed > max) {
      trade.disabled = true

      return
    }

    draft.lots = typed
    draft.status = ''
    render()
  }

  function restoreLots() {
    display.view.amount.value = String(draft.lots)
    render()
  }

  panel.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    if (button.dataset['resourceId'] === undefined)
      press(button.dataset['market'])
    else chooseResource(button, draft, display)
  })
  window.addEventListener('goonk-language', render)
  warmResourceIcons()

  return {
    get active() {
      return panel.isConnected
    },
    get classic() {
      return market.classic
    },
    showMobile() {
      market.classic = false
      display.show()
      render()
      refresh()
    },
    update(next: MarketState) {
      const changed = next.mode !== market.state.mode
      const repaint = changed || contentKey(next) !== contentKey(market.state)
      market.state = next
      if (changed) {
        exchange.clear()
        Object.assign(draft, untouched)
        market.classic = false
      }

      display.show()
      if (next.mode !== 'market') return

      exchange.settle()
      if (repaint) render()
    },
  }
}
