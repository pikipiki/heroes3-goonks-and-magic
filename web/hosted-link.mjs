export const seatReplacedCode = 4001
const silenceLimit = 30_000
const missedBeat = 15_000
const returnLimit = 4000
const checkEvery = 1000
const headerSize = 4

export function openedSocket(runtime, descriptor) {
  const peers = runtime.FS?.getStream?.(descriptor)?.node?.sock?.peers
  return Object.values(peers ?? {})[0]?.socket
}

export function watchHostedLink(socket, onLost) {
  const listening = new AbortController()
  const { signal } = listening
  let heardAt = Date.now()
  let checkedAt = heardAt
  let silence = 0
  let sinceReturn
  let troubled = false
  let unconfirmed = false
  const send = socket.send
  const close = socket.close
  const stop = () => {
    clearInterval(timer)
    listening.abort()
    socket.send = send
    socket.close = close
  }
  const lose = (code, local) => {
    stop()
    onLost({ code, local, unconfirmed })
  }
  const check = () => {
    const now = Date.now()
    const awake = Math.min(Math.max(now - checkedAt, 0), 2 * checkEvery)
    checkedAt = now
    silence += awake
    if (sinceReturn !== undefined) sinceReturn += awake
    const missing = sinceReturn >= returnLimit && now - heardAt >= missedBeat
    if (silence < silenceLimit && !missing) return
    lose(undefined, true)
    socket.close()
  }
  const returned = () => {
    if (document.hidden) return
    check()
    if (!signal.aborted) sinceReturn = 0
  }
  const timer = setInterval(check, checkEvery)
  socket.send = (data) => {
    if (data.byteLength > headerSize) unconfirmed = true
    send.call(socket, data)
  }
  socket.close = (...reason) => {
    stop()
    close.apply(socket, reason)
  }
  socket.addEventListener(
    'message',
    ({ data }) => {
      heardAt = Date.now()
      silence = 0
      sinceReturn = undefined
      troubled = false
      if (data.byteLength > headerSize) unconfirmed = false
    },
    { signal },
  )
  socket.addEventListener(
    'close',
    ({ code }) => {
      const silent = Date.now() - heardAt >= missedBeat
      lose(code, troubled || silent || sinceReturn !== undefined)
    },
    { signal },
  )
  window.addEventListener('offline', () => (troubled = true), { signal })
  window.addEventListener('online', returned, { signal })
  window.addEventListener('pageshow', returned, { signal })
  document.addEventListener('visibilitychange', returned, { signal })
  return { stop }
}
