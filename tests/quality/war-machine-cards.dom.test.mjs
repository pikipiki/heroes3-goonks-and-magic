import { expect, it } from 'vitest'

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
