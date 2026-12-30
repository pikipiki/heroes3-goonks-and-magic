import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import {
  changePageVisibility,
  reportScroll,
} from './browser-signal-fixtures.mts'
import {
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import { topBar } from './mobile-user-fixtures.mts'
import type { GameFixture } from './mobile-game-fixtures.mts'

type MutableDocument = Omit<Document, 'hidden'> & { hidden?: boolean }

declare const document: MutableDocument

let environment: GameFixture['env']
let application: HTMLElement
let scene: GameFixture['scene']
let player: GameFixture['player']

const scrollPosition = (element: HTMLElement): number[] => [
  element.scrollTop,
  element.scrollLeft,
]

function scrollPage(element: HTMLElement, top: number, left: number): void {
  element.scrollTop = top
  element.scrollLeft = left
  reportScroll(element)
}

function leaveAndReturn(whileHidden: () => void = () => {}): void {
  changePageVisibility(true)
  whileHidden()
  changePageVisibility(false)
}

beforeAll(async () => {
  ;({ env: environment, root: application, scene, player } = await openGame())
})

afterAll(() => {
  closeGame(environment)
  delete document.hidden
})

it('pauses map drawing and deferred viewport resets when the tab is hidden again', () => {
  scrollPage(application, 17, 3)

  expect(scrollPosition(application)).toEqual([17, 3])

  setElementSize(application, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)

  if (!(scene instanceof HTMLCanvasElement)) {
    throw new Error('Missing scene canvas')
  }

  const context = scene.getContext('2d')

  if (context === null) {
    throw new Error('Missing canvas context')
  }

  sendState(sampleMapState, environment)
  environment.runFrame(1000)

  expect(context.drawImage).toHaveBeenCalled()

  leaveAndReturn()

  const scrollTargets = [document.documentElement, document.body, application]

  const drawImageDouble = context.drawImage

  if (!vi.isMockFunction(drawImageDouble)) {
    throw new Error('Expected the mobile drawImage double')
  }

  drawImageDouble.mockClear()
  application.scrollTop = 8
  leaveAndReturn(() => {
    expect(scrollPosition(application)).toEqual([8, 0])

    for (const element of scrollTargets) scrollPage(element, 45, 28)

    environment.runFrame(1600)

    expect(context.drawImage).not.toHaveBeenCalled()
    expect(scrollTargets.map(scrollPosition)).toEqual(
      scrollTargets.map(() => [45, 28]),
    )
  })
  environment.runFrame(1620)
  environment.runFrame(1640)

  expect(context.drawImage).toHaveBeenCalled()
  expect(scrollTargets.map(scrollPosition)).toEqual(
    scrollTargets.map(() => [0, 0]),
  )

  for (const element of scrollTargets) {
    scrollPage(element, 12, 9)

    expect(scrollPosition(element)).toEqual([0, 0])

    scrollPage(element, 30, 4)

    expect(scrollPosition(element)).toEqual([0, 0])
  }
})

it.each([
  ['touches the game', () => player.user.click(application)],
  ['uses the keyboard', () => player.user.keyboard('{Shift}')],
])('keeps a scroll made after the player %s', async (action, takeControl) => {
  leaveAndReturn()

  expect(scrollPosition(application)).toEqual([0, 0])

  const panel = document.createElement('div')

  application.append(panel)
  scrollPage(panel, 21, 5)

  expect(scrollPosition(panel)).toEqual([21, 5])

  panel.remove()

  await takeControl()
  scrollPage(application, 14, 6)

  expect(scrollPosition(application)).toEqual([14, 6])
})

function addField(type: string = 'text'): HTMLInputElement {
  const field = document.createElement('input')

  field.type = type
  application.append(field)

  return field
}

it('keeps the scroll that reveals a field opened after the return', () => {
  const choice = addField('checkbox')
  const field = addField()

  leaveAndReturn()
  choice.focus()
  scrollPage(application, 33, 0)

  expect(scrollPosition(application)).toEqual([0, 0])

  field.focus()
  field.blur()
  scrollPage(application, 33, 0)

  expect(scrollPosition(application)).toEqual([33, 0])

  choice.remove()
  field.remove()
})

it('keeps the scroll above the keyboard for a field still in use on return', () => {
  const field = addField()

  field.focus()
  leaveAndReturn()
  scrollPage(application, 41, 0)

  expect(scrollPosition(application)).toEqual([41, 0])

  field.remove()
})

it('follows a top bar that moved without changing size while the tab was hidden', () => {
  const barBottom = (): string =>
    application.style.getPropertyValue('--mobile-top-height')

  environment.runFrame(3000)

  expect(barBottom()).toBe('48px')

  const position = vi.spyOn(topBar(application), 'getBoundingClientRect')

  leaveAndReturn(() => position.mockReturnValue(new DOMRect(0, 16, 390, 48)))
  environment.runFrame(3020)

  expect(barBottom()).toBe('64px')
})
