import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { progressionView } from './progressionView'
import type { ProgressionChoice } from '../browser/engine/progression-schema.mjs'
import type { CareerDescription } from '../browser/progression-choices.mjs'
import type { ProgressionScreenState } from '../browser/progression-session.types.mjs'
import type { MessageKey } from '../i18n/messages'
import type { ProgressionView } from './progressionView.types'

const VITALITY: ProgressionChoice = {
  label: 'Alpha\nVitality\n3000 gold',
  familyId: 1,
  familyName: 'Alpha',
  selectable: true,
  selected: true,
}

const POWER: ProgressionChoice = {
  label: 'Beta\nPower',
  familyId: 2,
  selectable: false,
  selected: false,
}

const FIGHTER: ProgressionChoice = {
  label: 'Fighter',
  selectable: true,
  selected: false,
  career: { role: 1 },
}

const TOWER: ProgressionScreenState = {
  dialog: {
    progression: 'tower',
    queryId: 9,
    title: 'Fallback',
    visitedObject: 'Emerald Tower',
    lines: ['Pay {3000}', 'or', 'Leave'],
    choices: [VITALITY, POWER],
  },
  family: 1,
  requested: null,
  confirming: false,
  query: '5:9',
}

function describe({ label, career }: ProgressionChoice): CareerDescription {
  const careerEffects = {
    modifiers: 'Defense -30%',
    growing: '',
    unique: 'Never retreats',
  }
  const effects = career ? careerEffects : null

  return { name: label, effects }
}

function translate(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

function viewOf(
  extra: Partial<ProgressionScreenState> = {},
  dialog: Partial<ProgressionScreenState['dialog']> = {},
): ProgressionView {
  return progressionView(
    { ...TOWER, ...extra, dialog: { ...TOWER.dialog, ...dialog } },
    { language: 'en', translate },
    describe,
  )
}

it('describes the offers of the chosen family', () => {
  expect(viewOf()).toEqual({
    title: 'Emerald Tower',
    prompt: null,
    rules: 'Pay 3000\nLeave',
    families: [
      { value: '1', label: 'Alpha' },
      { value: '2', label: '' },
    ],
    family: '1',
    offers: [
      {
        index: 0,
        label: 'Vitality\n3000 gold',
        icon: null,
        effects: [],
        selected: true,
        disabled: false,
        status: '✓ Selected',
      },
    ],
    summary: 'Alpha\nVitality\n3000 gold',
    confirmLabel: 'Confirm purchase',
    confirmDisabled: false,
    leaveLabel: 'Leave without paying',
  })
})

it('blocks the purchase of another family until it is selected', () => {
  const { offers, confirmDisabled } = viewOf({ family: 2 })

  expect(offers).toMatchObject([
    { index: 1, label: 'Power', disabled: true, status: 'Choose' },
  ])
  expect(confirmDisabled).toBe(true)
})

it('waits for the engine after a choice or a purchase', () => {
  expect(viewOf({ requested: 1 })).toMatchObject({
    summary: 'Selecting…',
    confirmDisabled: true,
  })
  expect(viewOf({ confirming: true }).confirmDisabled).toBe(true)
})

it('describes the career of a commander', () => {
  const career = viewOf(
    { family: null },
    { progression: 'commander-career', choices: [FIGHTER] },
  )

  expect(career).toMatchObject({
    title: 'Commander career',
    prompt: 'Choose a specialization for your commander.',
    families: [],
    family: '',
    summary: 'Choose an improvement.',
    confirmLabel: 'Confirm specialization',
    confirmDisabled: true,
    leaveLabel: null,
  })
  expect(career.offers).toMatchObject([
    {
      label: 'Fighter',
      effects: ['Starting profile · Defense -30%', 'Never retreats'],
    },
  ])
})

it('uses the title of the dialog without a visited place', () => {
  expect(viewOf({}, { visitedObject: '' }).title).toBe('Fallback')
})
