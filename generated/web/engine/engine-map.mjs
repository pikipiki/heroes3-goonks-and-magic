export function startMapPackets() {
  const start = globalThis.window?.Module?._vcmiMapRelief
  if (!start) {
    return false
  }
  window.goonkMapRelief = []
  start(1)
  return true
}
export function stopMapPackets() {
  globalThis.window?.Module?._vcmiMapRelief?.(0)
}
export function takeMapPackets() {
  const packets = globalThis.window?.goonkMapRelief ?? []
  if (packets.length === 0) {
    return packets
  }
  const taken = packets.splice(0)
  window.Module?._vcmiMapReliefAck?.()
  return taken
}
export function canSendMapPackets() {
  return globalThis.window?.Module?._vcmiMapRelief !== undefined
}
