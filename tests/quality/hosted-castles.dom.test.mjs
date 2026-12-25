import { within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mountHostedCastles } from '../../web/hosted-castles.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceDialogClosed } from './browser-signal-fixtures.mjs'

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
    announceDialogClosed(this)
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
  const area = within(root)
  const picker = area.getByRole('dialog', { hidden: true })

  const castleButtons = () =>
    area.getAllByRole('button', {
      hidden: true,
      name: /(?:Choose castle|Choisir le château) ›$/u,
    })

  const castleButton = () => castleButtons()[0]

  const seatHeading = (color) =>
    area.getAllByText(color)[0].parentElement.textContent

  const choices = () =>
    within(within(picker).getByRole('group')).getAllByRole('button')

  const roles = () =>
    area.getAllByRole('group', { name: /^(?:Player type|Type de joueur) ·/u })

  return {
    root,
    area,
    onRosterChange,
    castles,
    picker,
    castleButton,
    castleButtons,
    seatHeading,
    choices,
    roles,
  }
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

  expect(view.seatHeading('Red')).toBe('RedHost')
  expect(view.seatHeading('Green')).toBe('GreenComputer')
  expect(view.roles()).toHaveLength(2)
  expect(view.roles()[0].getAttribute('aria-label')).toBe(
    'Player type · Purple',
  )
  expect(view.seatHeading('Inferno')).toMatch(/Inferno🔒 Fixed by the map/)
  expect(view.castleButton().textContent).toMatch(/Random castle/)
  expect(view.castles.humanSeats).toEqual([0, 5, 3])

  view.castles.setHumanCount(3)
  view.castles.setHumanCount(1)

  expect(view.castles.humanSeats).toEqual([0])

  view.castles.setHumanCount(2)

  expect(view.castles.humanSeats).toEqual([0, 5])

  const computer = within(view.roles()[0]).getByRole('button', {
    name: 'Computer',
  })

  expect(view.castles.activate(computer)).toBe(true)
  expect(view.onRosterChange).toHaveBeenCalledOnce()
  expect(view.castles.activate(computer)).toBe(true)
  expect(view.onRosterChange).toHaveBeenCalledOnce()

  view.castles.setPending(true)

  expect(view.castleButton().disabled).toBe(true)

  const human = within(view.roles()[0]).getByRole('button', { name: 'Human' })

  expect(view.castles.activate(human)).toBe(true)
  expect(view.onRosterChange).toHaveBeenCalledOnce()

  view.castles.setPending(false)

  expect(QuietImage.count).toBeGreaterThan(0)
})

it('picks a castle for a seat and ignores stale choices', () => {
  const view = mountCastles()

  view.castles.update(scenario)

  expect(view.castles.activate(view.castleButton())).toBe(true)
  expect(view.picker.open).toBe(true)
  expect(
    view.area.getByRole('heading', { name: 'Choose castle · Red' }),
  ).toBeTruthy()

  const choices = view.choices()

  expect(choices.map((button) => button.getAttribute('aria-pressed'))).toEqual([
    'true',
    'false',
    'false',
  ])
  expect(choices[0].textContent).toMatch(/Random castle✓$/u)

  const stale = document.createElement('button')

  stale.dataset.castleChoice = '42'

  expect(view.castles.activate(stale)).toBe(true)
  expect(view.castles.activate(choices[2])).toBe(true)
  expect(view.picker.open).toBe(false)
  expect(view.castles.factions).toEqual([9, null, null, null])
  expect(view.castleButton().textContent).toMatch(/Goonk/)

  view.castles.activate(view.castleButton())

  expect(view.choices()[2].getAttribute('aria-pressed')).toBe('true')

  view.castles.activate(view.choices()[0])

  expect(view.castles.factions[0]).toBeNull()

  view.castles.activate(view.castleButton())
  view.castles.update(scenario)

  expect(view.picker.open).toBe(false)
  expect(view.castles.activate(choices[1])).toBe(false)
  expect(view.castles.activate(document.createElement('button'))).toBe(false)

  view.castles.setPending(true)
  view.castles.activate(view.castleButton())

  expect(view.picker.open).toBe(false)

  view.castles.activate(document.createElement('div'))

  const noSeat = document.createElement('button')

  noSeat.dataset.castleSeat = '1'
  view.castles.activate(noSeat)
  noSeat.dataset.castleSeat = '9'
  view.castles.activate(noSeat)

  expect(view.picker.open).toBe(false)

  view.root.firstElementChild.remove()
  view.picker.close()
})

it('uses French labels and colours', () => {
  const view = mountCastles(true)

  view.castles.update({
    castles: [[], [castle]],
    seats: [{ color: 1, human: true }, { color: 2 }],
  })

  expect(view.seatHeading('Bleu')).toBe('BleuHumain')
  expect(view.seatHeading('Beige')).toBe('BeigeHumain')
  expect(view.seatHeading('Faction de la carte')).toMatch(
    /Faction de la carte🔒 Imposée par la carte/,
  )
  expect(view.castleButton().textContent).toMatch(
    /Château aléatoireChoisir le château ›/,
  )

  view.castles.activate(view.castleButton())

  expect(
    view.area.getByRole('heading', { name: 'Choisir le château · Beige' }),
  ).toBeTruthy()

  view.castles.update({
    castles: [[castle]],
    seats: [{ color: 4, human: true, computer: true }],
  })

  expect(view.roles()[0].getAttribute('aria-label')).toBe(
    'Type de joueur · Orange',
  )
  expect(
    view.area.getByRole('button', { name: 'Ordinateur' }).textContent,
  ).toBe('✓Ordinateur')

  view.castles.update({ castles: [[castle]] })

  expect(view.castles.humanSeats).toEqual([0])

  view.castles.update({ castles: [undefined, [castle]] })

  expect(view.castleButtons()).toHaveLength(1)

  const fixedSeat = view.area.getByText('Faction de la carte')

  expect(fixedSeat.closest('button')).toBeNull()

  view.castles.activate(view.castleButton())

  const focus = vi.spyOn(view.castleButton(), 'focus')

  announceDialogClosed(view.picker)

  expect(focus).toHaveBeenCalledWith({ preventScroll: true })
})

it('shows no seat for a scenario without castles', () => {
  const view = mountCastles()

  view.castles.update({ seats: [{ color: 0, human: true }] })

  expect(view.castles.factions).toEqual([])
  expect(view.castles.humanSeats).toEqual([])
})
