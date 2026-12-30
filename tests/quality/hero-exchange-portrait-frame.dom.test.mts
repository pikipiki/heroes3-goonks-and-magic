import { expect, it, vi } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mts'

import type { CanvasContextSpyTarget } from './canvas-context-spy.types.mts'

it('keeps a zero-width portrait from drawing past the last render', (): void => {
  const state = heroExchangeState()
  const portrait = { x: 90, y: 30, w: 40, h: 48 }

  state.heroExchange.heroes[0].portrait = portrait

  const { exchange, select } = mountExchange(state, 'en')
  const face = select('[data-exchange-face="0"]')
  const drawImage = vi.fn<CanvasRenderingContext2D['drawImage']>()

  if (!(face instanceof HTMLCanvasElement)) {
    throw new Error('Missing hero exchange portrait canvas')
  }

  vi.spyOn<CanvasContextSpyTarget, 'getContext'>(
    face,
    'getContext',
  ).mockReturnValue({ drawImage })

  const source = document.createElement('canvas')

  source.width = 800
  source.height = 600

  expect(exchange.paint(source)).toBe(true)
  expect(drawImage).toHaveBeenCalledExactlyOnceWith(
    source,
    90,
    30,
    40,
    48,
    0,
    0,
    48,
    56,
  )

  portrait.w = 0

  expect(exchange.paint(source)).toBe(true)
  expect(drawImage).toHaveBeenCalledOnce()
})

it('keeps the last portrait while the reward window waits for its receipt', (): void => {
  const state = heroExchangeState({ troopsOnly: true })

  state.heroExchange.heroes[0].portrait = { x: 0, y: 0, w: 48, h: 56 }

  const { exchange, select } = mountExchange(state, 'en')
  const face = select('[data-exchange-face="0"]')
  const drawImage = vi.fn<CanvasRenderingContext2D['drawImage']>()

  if (!(face instanceof HTMLCanvasElement)) {
    throw new Error('Missing hero exchange portrait canvas')
  }

  vi.spyOn<CanvasContextSpyTarget, 'getContext'>(
    face,
    'getContext',
  ).mockReturnValue({ drawImage })

  expect(exchange.hold({ mode: 'map', campaignPending: true })).toBe(true)
  expect(exchange.paint(document.createElement('canvas'))).toBe(true)
  expect(drawImage).not.toHaveBeenCalled()
})
