import { screen, userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import {
  adviceTriggerMarkup,
  openCreatureAdviceDialog,
} from '../../web/creature-advice-dialog.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceDialogClosed } from './browser-signal-fixtures.mjs'

const origShowModal = HTMLDialogElement.prototype.showModal
const origClose = HTMLDialogElement.prototype.close

const user = userEvent.setup()

const dragAcross = (dialog, start, end) =>
  user.pointer([
    { keys: '[MouseLeft>]', target: dialog, coords: start },
    { keys: '[/MouseLeft]', target: dialog, coords: end },
  ])

const inside = { clientX: 50, clientY: 50 }
const outside = { clientX: 200, clientY: 200 }

function installDialogPolyfill() {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(val = '') {
    this.returnValue = val
    this.open = false
    announceDialogClosed(this)
  }
}

afterEach(() => {
  HTMLDialogElement.prototype.showModal = origShowModal
  HTMLDialogElement.prototype.close = origClose
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('renders creature advice triggers and handles select action in French', async () => {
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
  const controls = within(dialog)

  expect(controls.getAllByRole('button', { name: 'Fermer' })).toHaveLength(1)

  const pick = within(controls.getByRole('contentinfo')).getByRole('button', {
    name: 'Pick',
  })

  await user.click(controls.getByRole('heading', { level: 1 }))

  const extraBtn = document.createElement('button')

  dialog.append(extraBtn)
  await user.click(extraBtn)

  expect(dialog.isConnected).toBe(true)
  expect(onSelect).not.toHaveBeenCalled()

  await user.click(pick)

  expect(dialog.isConnected).toBe(false)
  expect(onSelect).toHaveBeenCalledTimes(1)
})

it('dismisses creature advice dialogs across verdicts, locales and outside clicks', async () => {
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

  expect(within(dlgNeutralEn).queryByRole('contentinfo')).toBeNull()

  const [close, ...others] = within(dlgNeutralEn).getAllByRole('button')

  expect(others).toEqual([])
  expect(close.getAttribute('aria-label')).toBe('Close')

  await user.click(close)

  expect(screen.queryByRole('dialog', { hidden: true })).toBeNull()
})

it('dismisses creature advice dialogs on outside pointer clicks and replaces prior dialogs', async () => {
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
  await dragAcross(dlgAvoid, inside, outside)

  expect(dlgAvoid.isConnected).toBe(true)

  await dragAcross(dlgAvoid, { clientX: 0, clientY: 0 }, outside)

  expect(dlgAvoid.isConnected).toBe(false)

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

it.each([
  ['merge', 'Votre pile', 'Your stack'],
  ['add', 'Votre plus faible', 'Your weakest'],
  ['swap', 'À remplacer', 'Replace'],
])('names the compared stack for the action %s', (action, french, english) => {
  installDialogPolyfill()

  const container = document.createElement('div')

  document.body.append(container)

  const unit = { name: 'Angel', count: 4 }
  const advice = {
    verdict: 'neutral',
    action,
    headline: 'Mix',
    targetUnit: { name: 'Pikeman', count: 1 },
    comparison: [],
  }

  for (const [isFrench, role] of [
    [true, french],
    [false, english],
  ]) {
    const dialog = openCreatureAdviceDialog({
      container,
      unit,
      advice,
      fr: isFrench,
    })

    expect(within(dialog).getByText(role)).toBeTruthy()

    dialog.close()
  }
})
