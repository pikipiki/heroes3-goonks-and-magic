import { expect, it, vi } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

it('keeps a zero-width portrait from drawing past the last render', () => {
  const state = heroExchangeState()
  const portrait = { x: 90, y: 30, w: 40, h: 48 }
  state.heroExchange.heroes[0].portrait = portrait
  const { exchange, select } = mountExchange(state, 'en')
  const face = select('[data-exchange-face="0"]')
  const drawImage = vi.fn()
  vi.spyOn(face, 'getContext').mockReturnValue({ drawImage })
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
