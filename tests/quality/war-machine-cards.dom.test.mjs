import { expect, it } from 'vitest'

import { localeSession } from '../../web/locale-state.mjs'
import { warMachinesMarkup } from '../../web/war-machine-stats.mjs'

it('matches machine art to equipped slots and keeps the service action accessible', () => {
  const panel = document.createElement('div')
  panel.innerHTML = warMachinesMarkup(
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
  )
  const images = [...panel.querySelectorAll('.war-machine-card__image')]
  expect(images.map((image) => image.dataset.artifactIcon)).toEqual([
    '31',
    '34',
  ])
  expect(
    images.every((image) => image.getAttribute('aria-hidden') === 'true'),
  ).toBe(true)
  const catapult = panel.querySelector('[data-war-machine="3"]')
  expect(catapult.disabled).toBe(false)
  expect(catapult.getAttribute('aria-label')).toContain('Catapult')
})

it('keeps service controls read-only when equipped slot data is absent', () => {
  const card = document.createElement('div')
  card.innerHTML = warMachinesMarkup([
    { name: 'Ballista', artifact: 4, active: true },
  ])
  expect(card.querySelector('canvas')).toBeNull()
  expect(card.querySelector('[data-war-machine="4"]').disabled).toBe(true)
})

it('offers a separate destruction action for a capturable machine', () => {
  const card = document.createElement('div')
  const machines = [
    { name: 'Ballista', artifact: 4, active: true, discard: 4 },
    { name: 'Catapult', artifact: 3, active: true },
  ]
  card.innerHTML = warMachinesMarkup(machines, { canChange: true })
  expect(
    card.querySelector('[data-war-machine-active="2"]').textContent,
  ).toContain('Destroy war machine')
  expect(card.querySelectorAll('[data-war-machine-active="2"]')).toHaveLength(1)
  const originalLanguage = localeSession.language
  localeSession.language = 'fr'
  try {
    card.innerHTML = warMachinesMarkup(machines)
  } finally {
    localeSession.language = originalLanguage
  }
  expect(card.querySelector('[data-war-machine-active="2"]').textContent).toBe(
    'Détruire la machine',
  )
  expect(card.querySelector('[data-war-machine-active="2"]').disabled).toBe(
    true,
  )
})
