export const canSendOrders = () => Boolean(window.Module?._vcmiMobileCommand)
export const orderSender =
  (source) =>
  (code, ...[first = 0, second = 0, third = 0, fourth = 0, fifth = 0]) =>
    source.Module?._vcmiMobileCommand?.(
      code,
      first,
      second,
      third,
      fourth,
      fifth,
    )
export const sendOrder = (code, ...values) =>
  orderSender(window)(code, ...values)
export function enableDisplay(display) {
  if (!window.Module?._vcmiMobileEnable) return false
  window.Module._vcmiMobileEnable(display)
  return true
}
export const resizeCanvas = () => window.Module?._vcmiOnCanvasResize?.()
export const sendPointer = (point, action) =>
  window.Module?._vcmiMobilePointer?.(point.x, point.y, action)
export const panMap = (distance) =>
  window.Module?._vcmiMobilePan?.(distance.x, distance.y)
export const canUseHillFort = () => Boolean(window.Module?._vcmiMobileHillFort)
export const sendHillFortOrder = (action, mask, hash, token) =>
  window.Module?._vcmiMobileHillFort?.(action, mask, hash, token)
export const canJoinHostedMatch = (module) =>
  typeof module === 'object' &&
  module !== null &&
  '_vcmiJoinHostedMatch' in module &&
  Boolean(module._vcmiJoinHostedMatch)
export const joinHostedMatch = (runtime) => runtime._vcmiJoinHostedMatch()
