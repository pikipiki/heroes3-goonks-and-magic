import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const listeners = {}
let context
let portraits

beforeEach(async () => {
  HTMLImageElement.prototype.decode = () => new Promise(() => {})
  vi.spyOn(window, 'addEventListener').mockImplementation((name, listener) => {
    listeners[name] = listener
  })
  vi.resetModules()
  portraits = await import('../../web/creature-portraits.mjs')
  document.body.innerHTML = portraits.creaturePortrait({
    id: 5,
    name: 'Archer',
  })
  context = { clearRect: vi.fn(), drawImage: vi.fn() }
  screen.getByLabelText('Archer').getContext = () => context
  window.goonkPortraitAtlas = { name: 'atlas' }
  window.goonkPortraitIds = new Map([[5, 10]])
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
  delete window.goonkPortraitAtlas
  delete window.goonkPortraitIds
  delete window.goonkPortraitVersion
})

it('repaints every portrait when the engine publishes a new atlas', () => {
  listeners['goonk-portraits']()

  expect(window.goonkPortraitVersion).toBe(1)

  listeners['goonk-portraits']()

  expect(window.goonkPortraitVersion).toBe(2)
  expect(context.drawImage.mock.calls).toEqual(
    Array(2).fill([window.goonkPortraitAtlas, 192, 96, 96, 96, 0, 0, 96, 96]),
  )
})

it('paints without a new version when a detailed sheet is ready', () => {
  listeners['goonk-hd-portraits']()

  expect(window.goonkPortraitVersion).toBeUndefined()
  expect(context.drawImage).toHaveBeenCalledOnce()
})

it('fails visibly when the browser refuses a drawing context', () => {
  const drawing = context

  context = null

  expect(() => portraits.paintCreaturePortraits(document)).toThrow(TypeError)

  context = drawing
  portraits.paintCreaturePortraits(document)

  expect(context.drawImage).toHaveBeenCalledOnce()
})
