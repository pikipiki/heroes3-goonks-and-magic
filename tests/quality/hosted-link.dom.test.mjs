import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  changePageVisibility,
  signalWindow,
} from './browser-signal-fixtures.mjs'
import { FakeSocket, socketFiles, watchPage } from './hosted-link-fixtures.mjs'
import { openedSocket, watchHostedLink } from '../../web/hosted-link.mjs'

const beat = new ArrayBuffer(4)
const order = new ArrayBuffer(15)

let page
let socket
let onLost
let link
const engineSend = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  page = watchPage()
  socket = new FakeSocket()
  socket.send = engineSend
  onLost = vi.fn()
  link = watchHostedLink(socket, onLost)
})

afterEach(() => {
  link.stop()
  engineSend.mockClear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('finds the socket that the engine opened', () => {
  const runtime = { FS: socketFiles({ 5: socket }) }
  expect(openedSocket(runtime, 5)).toBe(socket)
  expect(openedSocket({}, 5)).toBeUndefined()
})

it('declares the link lost after thirty silent seconds and closes the socket once', () => {
  vi.advanceTimersByTime(29_000)
  socket.receive(beat)
  vi.advanceTimersByTime(29_000)
  expect(onLost).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1000)
  expect(onLost).toHaveBeenCalledExactlyOnceWith({
    code: undefined,
    local: true,
    unconfirmed: false,
  })
  expect(socket.close).toHaveBeenCalledOnce()
  socket.drop(1006)
  vi.advanceTimersByTime(60_000)
  expect(onLost).toHaveBeenCalledOnce()
})

it('does not count the time while the page was suspended', () => {
  vi.setSystemTime(Date.now() + 300_000)
  vi.advanceTimersByTime(1000)
  expect(onLost).not.toHaveBeenCalled()
  vi.setSystemTime(Date.now() - 600_000)
  vi.advanceTimersByTime(1000)
  expect(onLost).not.toHaveBeenCalled()
})

it('checks a dead link within four seconds of the return to the page', () => {
  page.show(false)
  vi.setSystemTime(Date.now() + 60_000)
  page.show(true)
  vi.advanceTimersByTime(3000)
  expect(onLost).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1000)
  expect(onLost).toHaveBeenCalledOnce()
})

it('keeps a live link after a short absence', () => {
  page.show(false)
  vi.advanceTimersByTime(5000)
  page.show(true)
  vi.advanceTimersByTime(8000)
  socket.receive(beat)
  vi.advanceTimersByTime(20_000)
  expect(onLost).not.toHaveBeenCalled()
})

it('reports an already silent link as soon as the page returns', () => {
  vi.advanceTimersByTime(28_500)
  vi.setSystemTime(Date.now() + 2000)
  page.show(true)
  expect(onLost).toHaveBeenCalledOnce()
})

it('separates a remote closure from a local network failure', () => {
  socket.drop(4001)
  expect(onLost).toHaveBeenCalledExactlyOnceWith({
    code: 4001,
    local: false,
    unconfirmed: false,
  })
})

it.each([
  ['the browser went offline', () => page.lose()],
  ['the page has just returned', () => page.show(true)],
  ['a server beat was missed', () => vi.advanceTimersByTime(16_000)],
])('treats a closure as local when %s', (_reason, trouble) => {
  trouble()
  socket.drop(1006)
  expect(onLost.mock.calls[0][0].local).toBe(true)
})

it('forgets an earlier failure once the server answers', () => {
  page.lose()
  socket.receive(beat)
  socket.drop(1006)
  expect(onLost.mock.calls[0][0].local).toBe(false)
})

it('remembers an order that the server never answered', () => {
  socket.send(beat)
  socket.send(order)
  socket.receive(beat)
  socket.drop(1006)
  expect(engineSend.mock.calls).toEqual([[beat], [order]])
  expect(onLost.mock.calls[0][0].unconfirmed).toBe(true)
})

it('clears the pending order after an answer', () => {
  socket.send(order)
  socket.receive(order)
  socket.drop(1006)
  expect(onLost.mock.calls[0][0].unconfirmed).toBe(false)
})

it('stays silent when the player leaves the match', () => {
  const engineClose = vi.fn()
  link.stop()
  socket.close = engineClose
  link = watchHostedLink(socket, onLost)
  socket.close(1000)
  expect(engineClose).toHaveBeenCalledExactlyOnceWith(1000)
  socket.drop(1005)
  vi.advanceTimersByTime(60_000)
  expect(onLost).not.toHaveBeenCalled()
})
