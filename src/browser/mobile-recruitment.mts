import { orderCodes } from './engine/order-codes.mjs'
import { getLanguage } from './i18n.mjs'
import { describeRecruitAmountSummary } from './recruitment-summary.mjs'
import { required } from './required-value.mjs'
import { createRecruitmentWait, troopCount } from './screen-orders.mjs'
import { readMessage, showRecruitAmountSummary } from './ui/mui-runtime.mjs'

import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type {
  MobileRecruitment,
  MobileRecruitmentOptions,
} from './mobile-recruitment.types.mjs'
import type { Recruit } from './town-presses.mjs'

const GARRISON_MODES = new Set(['town', 'fort'])

function amountInputs(amountBox: HTMLElement): NodeListOf<HTMLInputElement> {
  return amountBox.querySelectorAll('input')
}

function paintAmountInputs(
  amountBox: HTMLElement,
  state: MobileEngineState,
): void {
  const maximum = state.recruitMaximum || 0
  for (const input of amountInputs(amountBox)) {
    input.max = String(maximum)
    input.disabled = maximum <= 0
    if (document.activeElement !== input) {
      input.value = String(state.recruitAmount || 0)
    }
  }
}

function reflectAmount(
  amountBox: HTMLElement,
  changed: HTMLInputElement,
  value: number,
): void {
  for (const input of amountInputs(amountBox)) {
    if (input !== changed) {
      input.value = String(value)
    }
  }
}

export function createMobileRecruitment(
  options: MobileRecruitmentOptions,
): MobileRecruitment {
  const { root, amountBox, command, current } = options
  const recruitment = createRecruitmentWait()
  const signatures = new WeakMap<Element, string>()
  let townArmy: Parameters<typeof troopCount>[0] = []

  function updateAmount(): void {
    paintAmountInputs(amountBox, current())
    const summary = required(
      amountBox.querySelector('.recruit-summary'),
      'mobile recruit summary',
    )
    const language = getLanguage()
    const props = {
      ...describeRecruitAmountSummary(current(), language),
      totalLabel: readMessage('recruitment.total', language),
      freeLabel: readMessage('recruitment.freeTotal', language),
    }
    const signature = JSON.stringify(props)
    summary.setAttribute('aria-live', 'polite')
    if (signatures.get(summary) !== signature) {
      signatures.set(summary, signature)
      showRecruitAmountSummary(summary, props)
    }
  }

  function bindInputs(): void {
    for (const input of amountInputs(amountBox)) {
      input.addEventListener('input', () => {
        const amount = Number(input.value)
        const nonNegativeInteger = Number.isInteger(amount) && amount >= 0
        const maximum = Number(current().recruitMaximum)
        if (nonNegativeInteger && amount <= maximum) {
          reflectAmount(amountBox, input, amount)
          command(orderCodes.setRecruitAmount, amount)
        }
      })
    }
  }

  function getAmount(): number {
    const input = required(
      root.querySelector<HTMLInputElement>('#recruit-number'),
      'mobile recruitment input',
    )

    return Number(input.value)
  }

  function begin(recruit: Recruit): void {
    recruitment.begin({ ...recruit, before: troopCount(townArmy, recruit.id) })
  }

  function settle(state: MobileEngineState): void {
    if (GARRISON_MODES.has(state.mode)) {
      const slots = state.armies?.[0]?.slots || []
      const recruited = recruitment.settle(slots)
      if (recruited) {
        const { amount, name } = recruited.order
        const notice = readMessage(
          'recruitment.confirmedInGarrison',
          getLanguage(),
        )
        const withAmount = notice.replace('{amount}', String(amount))
        options.notify(withAmount.replace('{name}', () => name))
      }

      townArmy = slots
    }

    if (state.mode === 'recruit' && current().mode === 'dialog') {
      recruitment.forget()
    }
  }

  const { forget } = recruitment

  return { bindInputs, updateAmount, getAmount, begin, forget, settle }
}
