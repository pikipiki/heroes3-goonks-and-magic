import { it, expect, vi, afterEach } from 'vitest'
import {
  adviceTriggerMarkup,
  openCreatureAdviceDialog,
} from '../../web/creature-advice-dialog.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const origShowModal = HTMLDialogElement.prototype.showModal
const origClose = HTMLDialogElement.prototype.close

function installDialogPolyfill() {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(val = '') {
    this.returnValue = val
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

afterEach(() => {
  HTMLDialogElement.prototype.showModal = origShowModal
  HTMLDialogElement.prototype.close = origClose
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('renders creature advice triggers and handles select action in French', () => {
  installDialogPolyfill()
  const unit = { name: 'Angel & <1>', count: 4 }
  const advice = {
    verdict: 'recommended',
    action: 'replace',
    headline: 'Stronger',
    why: 'Higher damage',
    targetUnit: { name: 'Pikeman', count: 10 },
    comparison: [
      {
        label: 'Score',
        diff: 'better',
        highlight: true,
        candidateDisplay: '100',
        targetDisplay: '40',
      },
      {
        label: undefined,
        diff: 'equal',
        candidateDisplay: '5',
        targetDisplay: '5',
      },
    ],
    teamNotes: [
      { kind: 'good', text: 'Morale +1' },
      { kind: 'warn', text: 'Slow' },
      { kind: 'info', text: 'Flyer' },
    ],
  }
  expect(adviceTriggerMarkup({ unit, advice, extraClass: 'big' })).toContain(
    'exchange-advice-trigger big',
  )
  expect(adviceTriggerMarkup({ unit, advice })).toContain(
    'data-verdict="recommended"',
  )

  const container = document.createElement('div')
  document.body.append(container)
  const onSelect = vi.fn()
  const dialog = openCreatureAdviceDialog({
    container,
    unit,
    advice,
    fr: true,
    belowTop: true,
    select: { label: 'Pick', onSelect },
  })
  expect(dialog.querySelectorAll('[data-advice-close]')).toHaveLength(1)
  expect(dialog.querySelector('footer [data-advice-select]')).not.toBeNull()
  dialog.querySelector('h1').click()
  const extraBtn = document.createElement('button')
  dialog.append(extraBtn)
  extraBtn.click()
  dialog.querySelector('[data-advice-select]').click()
  expect(onSelect).toHaveBeenCalledTimes(1)
})

it('dismisses creature advice dialogs across verdicts, locales and outside clicks', () => {
  installDialogPolyfill()
  const unit = { name: 'Angel & <1>', count: 4 }
  const container = document.createElement('div')
  document.body.append(container)

  const dlgNeutralFr = openCreatureAdviceDialog({
    container,
    unit,
    advice: {
      verdict: 'neutral',
      action: 'merge',
      headline: 'Mix',
      targetUnit: { name: 'A', count: 1 },
      comparison: [
        {
          label: 'HP',
          diff: 'equal',
          candidateDisplay: '10',
          targetDisplay: '10',
        },
      ],
    },
    fr: true,
  })
  dlgNeutralFr.close()

  const dlgNeutralEn = openCreatureAdviceDialog({
    container,
    unit,
    advice: {
      verdict: 'neutral',
      action: 'merge',
      headline: 'Mix',
      comparison: [{ label: 'HP', diff: 'equal', candidateDisplay: '10' }],
      teamNotes: [{ kind: 'good', text: 'Synergy' }],
    },
    fr: false,
  })
  expect(dlgNeutralEn.querySelector('footer')).toBeNull()
  expect(dlgNeutralEn.querySelectorAll('[data-advice-close]')).toHaveLength(1)
  dlgNeutralEn.querySelector('[data-advice-close]').click()
  expect(container.querySelector('dialog')).toBeNull()
})

it('dismisses creature advice dialogs on outside pointer clicks and replaces prior dialogs', () => {
  installDialogPolyfill()
  const unit = { name: 'Angel & <1>', count: 4 }
  const container = document.createElement('div')
  document.body.append(container)
  const dlgAvoid = openCreatureAdviceDialog({
    container,
    unit,
    advice: { verdict: 'avoid', action: 'add', headline: 'Weak' },
    fr: true,
  })
  dlgAvoid.getBoundingClientRect = () => ({
    left: 10,
    right: 110,
    top: 10,
    bottom: 110,
  })
  const downIn = new Event('pointerdown')
  downIn.clientX = 50
  downIn.clientY = 50
  dlgAvoid.dispatchEvent(downIn)
  const upOut = new Event('pointerup')
  upOut.clientX = 200
  upOut.clientY = 200
  dlgAvoid.dispatchEvent(upOut)

  const downOut = new Event('pointerdown')
  downOut.clientX = 0
  downOut.clientY = 0
  dlgAvoid.dispatchEvent(downOut)
  dlgAvoid.dispatchEvent(upOut)

  const dlgAvoidEn = openCreatureAdviceDialog({
    container,
    unit,
    advice: {
      verdict: 'avoid',
      action: 'add',
      headline: 'Weak',
      targetUnit: { name: 'B', count: 2 },
    },
    fr: false,
  })
  const dlgRecEn = openCreatureAdviceDialog({
    container,
    unit,
    advice: {
      verdict: 'recommended',
      action: 'replace',
      headline: 'Best',
      targetUnit: { name: 'C', count: 3 },
    },
    fr: false,
  })
  expect(dlgAvoidEn.isConnected).toBe(false)
  expect(dlgRecEn.isConnected).toBe(true)
  dlgRecEn.close()
})
