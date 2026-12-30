import { within } from 'storybook/test'
import { expect, it } from 'vitest'

import { localeSession } from '../../web/locale-state.mjs'
import { warMachineSources } from '../../web/war-machine-stats.mjs'

import { required } from '../../src/browser/required-value.mts'

import type { MachineHeader } from './war-machine-cards.dom.test.types.mts'

const machine = (panel: HTMLElement, name: string) =>
  required(
    within(panel)
      .getByRole('heading', { name })
      .closest<HTMLElement>('.war-machine-card'),
    'machine card',
  )

const artwork = (panel: HTMLElement, name: string) =>
  required(
    required(
      within(machine(panel, name))
        .getByRole('heading')
        .closest<MachineHeader>('header'),
      'machine header',
    ).children[0],
    'machine artwork',
  )

const button = (panel: HTMLElement, name: string | RegExp) =>
  within(panel).getByRole<HTMLButtonElement>('button', { name })

it('matches machine art to equipped slots and keeps the service action accessible', () => {
  const panel = document.createElement('div')

  panel.append(
    ...warMachineSources(
      [
        { name: 'Ballista', artifact: 4, active: true },
        { name: 'Ammo Cart', artifact: 5, active: true },
        { name: 'First Aid Tent', artifact: 6, active: true },
        { name: 'Catapult', artifact: 3, active: false, fieldOnly: true },
      ],
      {
        canChange: true,
        equipped: [
          { name: 'Ballista', slot: 13, icon: 31 },
          { name: 'Ammo Cart', slot: 14 },
          { name: 'First Aid Tent', slot: 12, icon: 33 },
          { name: 'Catapult', slot: 16, icon: 34 },
          { name: 'Ring', slot: 17, icon: 35 },
        ],
      },
    ),
  )

  const pictures = ['Ballista', 'Ammo Cart', 'First Aid Tent', 'Catapult'].map(
    (name) => artwork(panel, name),
  )

  expect(pictures.map((picture) => picture.dataset.artifactIcon)).toEqual([
    '31',
    undefined,
    undefined,
    '34',
  ])

  if (pictures[0] === undefined || pictures[3] === undefined) {
    throw new Error('Missing ballista or catapult image')
  }

  expect(pictures[0].ariaHidden).toBe('true')
  expect(pictures[3].ariaHidden).toBe('true')

  const catapult = within(
    machine(panel, 'Catapult'),
  ).getByRole<HTMLButtonElement>('button')

  expect(catapult.disabled).toBe(false)
  expect(catapult.getAttribute('aria-label')).toContain('Catapult')
})

it('keeps service controls read-only when equipped slot data is absent', () => {
  const card = document.createElement('div')

  card.append(
    ...warMachineSources([{ name: 'Ballista', artifact: 4, active: true }]),
  )

  expect(artwork(card, 'Ballista').tagName).not.toBe('CANVAS')
  expect(button(card, /Ballista/u).disabled).toBe(true)
})

it('offers a separate destruction action for a capturable machine', () => {
  const card = document.createElement('div')

  const machines = [
    { name: 'Ballista', artifact: 4, active: true, discard: 4 },
    { name: 'Catapult', artifact: 3, active: true },
  ]

  card.replaceChildren(...warMachineSources(machines, { canChange: true }))

  expect(button(card, 'Destroy war machine').disabled).toBe(false)

  const originalLanguage = localeSession.language

  localeSession.language = 'fr'

  try {
    card.replaceChildren(...warMachineSources(machines))
  } finally {
    localeSession.language = originalLanguage
  }

  expect(button(card, 'Détruire la machine').disabled).toBe(true)
})
