import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mountHostedCastles } from '../../web/hosted-castles.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

class QuietImage {
  static count = 0

  constructor() {
    QuietImage.count++
  }

  decode() {
    return Promise.reject(new Error('offline'))
  }
}

beforeEach(() => {
  QuietImage.count = 0
  vi.stubGlobal('Image', QuietImage)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const castle = { id: 0, key: 'core:castle', name: 'Castle' }
const goonk = { id: 9, key: 'goonk:goonk', name: 'Goonk' }

function mountCastles(french = false) {
  const root = document.createElement('section')
  document.body.append(root)
  const onRosterChange = vi.fn()
  const castles = mountHostedCastles(root, french, onRosterChange)
  const picker = root.querySelector('#hosted-castle-picker')
  const seat = (index) => root.querySelector(`[data-castle-seat="${index}"]`)
  const roles = () => [...root.querySelectorAll('.hosted-role-toggle')]
  return { root, onRosterChange, castles, picker, seat, roles }
}

const scenario = {
  castles: [[castle, goonk], [], [castle], [castle]],
  seats: [
    { color: 0, human: true, computer: true },
    { color: 3, human: false },
    { color: 5, human: true, computer: true },
    { human: true, computer: true },
  ],
  fixedCastles: [null, { id: 4, key: 'core:inferno', name: 'Inferno' }],
}

it('renders seats with host, computer and switchable roles', () => {
  const view = mountCastles()
  view.castles.update(undefined)
  expect(view.castles.factions).toEqual([])
  view.castles.update(scenario)
  const headings = [
    ...view.root.querySelectorAll('.hosted-castle-heading'),
  ].map((element) => element.textContent)
  expect(headings[0]).toBe('RedHost')
  expect(headings[1]).toBe('GreenComputer')
  expect(view.roles()).toHaveLength(2)
  expect(view.roles()[0].getAttribute('aria-label')).toBe(
    'Player type · Purple',
  )
  expect(
    view.root.querySelectorAll('.lobby-choice-card')[1].textContent,
  ).toMatch(/Inferno🔒 Fixed by the map/)
  expect(view.seat(0).textContent).toMatch(/Random castle/)
  expect(view.castles.humanSeats).toEqual([0, 5, 3])
  view.castles.setHumanCount(3)
  view.castles.setHumanCount(1)
  expect(view.castles.humanSeats).toEqual([0])
  view.castles.setHumanCount(2)
  expect(view.castles.humanSeats).toEqual([0, 5])
  const computer = view
    .roles()[0]
    .querySelector('[data-castle-role="computer"]')
  expect(view.castles.activate(computer)).toBe(true)
  expect(view.onRosterChange).toHaveBeenCalledOnce()
  expect(view.castles.activate(computer)).toBe(true)
  expect(view.onRosterChange).toHaveBeenCalledOnce()
  view.castles.setPending(true)
  expect(view.seat(0).disabled).toBe(true)
  const human = view.roles()[0].querySelector('[data-castle-role="human"]')
  expect(view.castles.activate(human)).toBe(true)
  expect(view.onRosterChange).toHaveBeenCalledOnce()
  view.castles.setPending(false)
  expect(QuietImage.count).toBeGreaterThan(0)
})

it('picks a castle for a seat and ignores stale choices', () => {
  const view = mountCastles()
  view.castles.update(scenario)
  expect(view.castles.activate(view.seat(0))).toBe(true)
  expect(view.picker.open).toBe(true)
  expect(view.picker.querySelector('h2').textContent).toBe(
    'Choose castle · Red',
  )
  const choices = [...view.picker.querySelectorAll('[data-castle-choice]')]
  expect(choices.map((button) => button.getAttribute('aria-pressed'))).toEqual([
    'true',
    'false',
    'false',
  ])
  expect(choices[0].querySelector('.lobby-choice-check').textContent).toBe('✓')
  const stale = document.createElement('button')
  stale.dataset.castleChoice = '42'
  expect(view.castles.activate(stale)).toBe(true)
  expect(view.castles.activate(choices[2])).toBe(true)
  expect(view.picker.open).toBe(false)
  expect(view.castles.factions).toEqual([9, null, null, null])
  expect(view.seat(0).textContent).toMatch(/Goonk/)
  view.castles.activate(view.seat(0))
  expect(
    [...view.picker.querySelectorAll('[data-castle-choice]')][2].getAttribute(
      'aria-pressed',
    ),
  ).toBe('true')
  view.castles.activate(
    [...view.picker.querySelectorAll('[data-castle-choice]')][0],
  )
  expect(view.castles.factions[0]).toBeNull()
  view.castles.activate(view.seat(0))
  view.castles.activate(view.picker.querySelector('footer [data-castle-close]'))
  expect(view.picker.open).toBe(false)
  view.castles.activate(view.seat(0))
  view.castles.update(scenario)
  expect(view.picker.open).toBe(false)
  expect(view.castles.activate(choices[1])).toBe(false)
  expect(view.castles.activate(document.createElement('button'))).toBe(false)
  view.castles.setPending(true)
  view.castles.activate(view.seat(0))
  expect(view.picker.open).toBe(false)
  view.castles.activate(document.createElement('div'))
  const noSeat = document.createElement('button')
  noSeat.dataset.castleSeat = '1'
  view.castles.activate(noSeat)
  noSeat.dataset.castleSeat = '9'
  view.castles.activate(noSeat)
  expect(view.picker.open).toBe(false)
  view.root.querySelector('.hosted-castle-list').remove()
  view.picker.close()
})

it('uses French labels and colours', () => {
  const view = mountCastles(true)
  view.castles.update({
    castles: [[], [castle]],
    seats: [{ color: 1, human: true }, { color: 2 }],
  })
  const headings = [
    ...view.root.querySelectorAll('.hosted-castle-heading'),
  ].map((element) => element.textContent)
  expect(headings).toEqual(['BleuHumain', 'BeigeHumain'])
  expect(view.root.querySelector('.lobby-choice-card').textContent).toMatch(
    /Faction de la carte🔒 Imposée par la carte/,
  )
  expect(view.seat(1).textContent).toMatch(
    /Château aléatoireChoisir le château ›/,
  )
  view.castles.activate(view.seat(1))
  expect(view.picker.querySelector('h2').textContent).toBe(
    'Choisir le château · Beige',
  )
  view.castles.update({
    castles: [[castle]],
    seats: [{ color: 4, human: true, computer: true }],
  })
  expect(
    view.root.querySelector('.hosted-role-toggle').getAttribute('aria-label'),
  ).toBe('Type de joueur · Orange')
  expect(
    view.root.querySelector('[data-castle-role="computer"]').textContent,
  ).toBe('✓Ordinateur')
  view.castles.update({ castles: [[castle]] })
  expect(view.castles.humanSeats).toEqual([0])
  view.castles.update({ castles: [undefined, [castle]] })
  expect(view.root.querySelectorAll('.lobby-choice-card')[0].tagName).toBe(
    'DIV',
  )
  view.castles.activate(view.seat(1))
  const focus = vi.spyOn(view.seat(1), 'focus')
  view.picker.dispatchEvent(new Event('close'))
  expect(focus).toHaveBeenCalledWith({ preventScroll: true })
})
