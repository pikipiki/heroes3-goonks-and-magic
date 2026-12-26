import { describe, onStage, send, series, speak } from '../dom-inputs.mjs'
import { createRandom, inEachLanguage } from '../inputs.mjs'

const resources = [
  { id: 0, name: 'Wood' },
  { id: 6, name: 'Gold & <more>' },
  { id: 3 },
]
const amounts = ['', '0', '1', '99', '100', '101', '1.5', '-4', '5000', '12345']

function createState({ next, pick }) {
  const offer = () => ({
    resource: pick([0, 3, 6, 42]),
    limit: pick([0, 1, 100, 5000, 12345678]),
  })
  return {
    turn: pick([true, true, true, false, undefined]),
    loanBank: {
      loan: pick([
        undefined,
        undefined,
        null,
        { resource: 6, balance: 0 },
        { resource: 6, balance: -1 },
        { resource: 6, balance: 1 },
        { resource: pick([0, 3, 42]), balance: 1234567 },
      ]),
      offers: Array.from({ length: next(4) }, offer),
    },
  }
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  speak(random)
  return onStage('<section></section>', (stage) => {
    const [panel] = stage.children
    const journal = []
    const command = (...order) => journal.push(order)
    for (let turn = 0; turn < 2; turn++) {
      speak(random)
      module.renderLoanBank(panel, createState(random), resources, command)
      journal.push(describe(stage))
      for (let step = 0; step < 8; step++) {
        const amount = panel.querySelector('input[name=amount]')
        if (!amount) break
        if (!next(4)) speak(random)
        const selector = panel.querySelector('select[name=resource]')
        if (next(2)) {
          amount.value = pick(amounts)
          send(amount, 'input')
        } else if (selector.options.length) {
          selector.selectedIndex = next(selector.options.length)
          send(selector, 'change')
        }
        if (next(2)) journal.push(send(panel.querySelector('form'), 'submit'))
        journal.push(describe(stage))
      }
    }
    return journal
  })
}

export default function* loanBankCases() {
  yield ['title', inEachLanguage((module) => module.marketBankTitle())]
  yield* series(300, play)
}
