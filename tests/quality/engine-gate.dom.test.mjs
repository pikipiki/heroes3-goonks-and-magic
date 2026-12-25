import { afterEach, expect, it, vi } from 'vitest'
import * as gate from '../../web/engine/engine-gate.mjs'
import {
  announceState,
  interceptState,
  watchState,
} from '../../web/engine/engine-state.mjs'
import * as texts from '../../web/engine/engine-texts.mjs'

const textStart = 16

function createMemory(pointer = textStart) {
  return {
    HEAPU8: new Uint8Array(256).fill(9),
    _malloc: vi.fn(() => pointer),
    _free: vi.fn(),
  }
}

const readText = ({ HEAPU8 }, length) =>
  new TextDecoder().decode(HEAPU8.slice(textStart, textStart + length))

afterEach(() => vi.unstubAllGlobals())

it('delivers the state until the reader stops', () => {
  const receive = vi.fn()
  const stop = watchState(receive)

  announceState(window, { mode: 'map' })
  stop()
  announceState(window, { mode: 'town' })

  expect(receive.mock.calls).toEqual([[{ mode: 'map' }]])
})

it('lets the recovery hold a state back from later readers', () => {
  const lifecycle = new AbortController()
  const receive = vi.fn()
  const stop = watchState(receive)

  interceptState(window, lifecycle.signal, ({ mode }) => mode === 'menu')
  announceState(window, { mode: 'menu' })
  announceState(window, { mode: 'map' })
  lifecycle.abort()
  announceState(window, { mode: 'menu' })
  stop()

  expect(receive.mock.calls).toEqual([[{ mode: 'map' }], [{ mode: 'menu' }]])
})

it('stays silent while the engine is loading', () => {
  vi.stubGlobal('Module', undefined)
  gate.sendOrder(3)
  gate.sendPointer({ x: 1, y: 2 }, 0)
  gate.panMap({ x: 1, y: 2 })
  gate.sendHillFortOrder(0, 0, 0, 5)
  gate.resizeCanvas()
  texts.sendOnlineRoomAction(0, 'room')
  texts.requestMapPreview('Maps/one')

  expect(gate.canSendOrders()).toBe(false)
  expect(gate.enableDisplay(1)).toBe(false)
  expect(gate.canUseHillFort()).toBe(false)
  expect(gate.canJoinHostedMatch(undefined)).toBe(false)
  expect(gate.canJoinHostedMatch(null)).toBe(false)
  expect(gate.canJoinHostedMatch({})).toBe(false)
  expect(texts.canManageRooms()).toBe(false)
  expect(texts.canPreviewMaps()).toBe(false)
  expect(texts.sendPlayerName('Goonk', vi.fn())).toBe(false)
  expect(texts.sendCampaignDialogReply({})).toBe(false)
  expect(texts.sendCampaignDialogDraft({})).toBe(false)
})

it('completes an order with zeros and forwards the other calls', () => {
  const engine = {
    _vcmiMobileCommand: vi.fn(),
    _vcmiMobileEnable: vi.fn(),
    _vcmiMobileHillFort: vi.fn(),
    _vcmiMobilePan: vi.fn(),
    _vcmiMobilePointer: vi.fn(),
    _vcmiOnCanvasResize: vi.fn(),
    _vcmiJoinHostedMatch: vi.fn(),
  }

  vi.stubGlobal('Module', engine)
  gate.sendOrder(3)
  gate.sendOrder(11, 1, 2, 3, 4, 5)
  gate.sendPointer({ x: 1, y: 2 }, 3)
  gate.panMap({ x: 4, y: 5 })
  gate.sendHillFortOrder(1, 6, 7, 8)
  gate.resizeCanvas()
  gate.joinHostedMatch(engine)

  expect(gate.canSendOrders()).toBe(true)
  expect(gate.enableDisplay(2)).toBe(true)
  expect(gate.canUseHillFort()).toBe(true)
  expect(gate.canJoinHostedMatch(engine)).toBe(true)
  expect(engine._vcmiMobileCommand.mock.calls).toEqual([
    [3, 0, 0, 0, 0, 0],
    [11, 1, 2, 3, 4, 5],
  ])
  expect(engine._vcmiMobilePointer).toHaveBeenCalledWith(1, 2, 3)
  expect(engine._vcmiMobilePan).toHaveBeenCalledWith(4, 5)
  expect(engine._vcmiMobileHillFort).toHaveBeenCalledWith(1, 6, 7, 8)
  expect(engine._vcmiMobileEnable).toHaveBeenCalledWith(2)
  expect(engine._vcmiOnCanvasResize).toHaveBeenCalledOnce()
  expect(engine._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
})

it('lends a campaign answer to the engine and takes the memory back', () => {
  const memory = createMemory()
  const send = vi.fn()
  const engine = {
    ...memory,
    _vcmiMobileCampaignReply: send,
    _vcmiMobileCampaignDraft: send,
  }
  const answer = { queryId: 4, selection: -1, text: 'épée' }

  expect(texts.sendCampaignDialogReply(answer, engine)).toBe(true)
  expect(texts.sendCampaignDialogDraft(answer, engine)).toBe(true)
  expect(send.mock.calls).toEqual([
    [4, -1, textStart],
    [4, -1, textStart],
  ])
  expect(readText(memory, 7)).toBe('épée\0')
  expect(memory._free).toHaveBeenCalledTimes(2)
})

it.each([
  { queryId: -1, selection: 0, text: '' },
  { queryId: 1.5, selection: 0, text: '' },
  { queryId: 1, selection: 2147483648, text: '' },
  { queryId: 1, selection: 0, text: 7 },
  { queryId: 1, selection: 0, text: 'a\0b' },
  { queryId: 1, selection: 0, text: 'a'.repeat(2049) },
])('refuses the campaign answer %o', (answer) => {
  const memory = createMemory()
  const send = vi.fn()
  const engine = { ...memory, _vcmiMobileCampaignReply: send }

  expect(texts.sendCampaignDialogReply(answer, engine)).toBe(false)
  expect(memory._malloc).not.toHaveBeenCalled()
  expect(send).not.toHaveBeenCalled()
})

it('gives up when the engine has no memory left', () => {
  const memory = createMemory(0)
  const send = vi.fn()

  vi.stubGlobal('Module', { ...memory, _vcmiOnlineLogin: send })

  expect(texts.sendPlayerName('Goonk', vi.fn())).toBe(false)
  expect(send).not.toHaveBeenCalled()
  expect(memory._free).not.toHaveBeenCalled()
})

it('sends the player name and the room identifier', () => {
  const memory = createMemory()
  const steps = []

  vi.stubGlobal('Module', {
    ...memory,
    _vcmiOnlineLogin: (...values) =>
      steps.push(['login', ...values, readText(memory, 5)]),
    _vcmiOnlineRoomAction: (...values) =>
      steps.push(['room', ...values, readText(memory, 4)]),
  })

  expect(texts.canManageRooms()).toBe(true)
  expect(texts.sendPlayerName('Goonk', () => steps.push(['waiting']))).toBe(
    true,
  )
  expect(texts.sendPlayerName('a'.repeat(81), vi.fn())).toBe(false)

  texts.sendOnlineRoomAction(1, 'room')

  expect(steps).toEqual([
    ['waiting'],
    ['login', textStart, 5, 'Goonk'],
    ['room', 1, textStart, 4, 'room'],
  ])
  expect(memory._malloc.mock.calls).toEqual([[6], [4]])
  expect(memory._free).toHaveBeenCalledTimes(2)
})

it('frees the map name even when the preview fails', () => {
  const memory = createMemory()
  const stringToUTF8 = vi.fn()

  vi.stubGlobal('Module', {
    ...memory,
    lengthBytesUTF8: (text) => text.length,
    stringToUTF8,
    _vcmiMobilePreviewMap: () => {
      throw new Error('no preview')
    },
  })

  expect(texts.canPreviewMaps()).toBe(true)
  expect(() => texts.requestMapPreview('Maps/one')).toThrow('no preview')
  expect(stringToUTF8).toHaveBeenCalledWith('Maps/one', textStart, 9)
  expect(memory._free).toHaveBeenCalledWith(textStart)
})
