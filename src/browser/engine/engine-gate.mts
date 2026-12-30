import type { HillFortCommand } from '../hill-fort.mjs'
import type { SendOrder } from './order-codes.mjs'
import type { EngineOrderSource } from './engine-gate.types.mts'

export interface HostedSockets {
  url: string
  subprotocol: string
  on: (event: string, handler: (() => void) | undefined) => void
}

export interface HostedRuntime {
  readonly websocket: HostedSockets
  readonly _vcmiJoinHostedMatch: () => void
}

interface ScenePoint {
  readonly x: number
  readonly y: number
}

export const canSendOrders = () => Boolean(window.Module?._vcmiMobileCommand)

export const orderSender =
  (source: EngineOrderSource): SendOrder =>
  (code, ...[first = 0, second = 0, third = 0, fourth = 0, fifth = 0]) =>
    source.Module?._vcmiMobileCommand?.(
      code,
      first,
      second,
      third,
      fourth,
      fifth,
    )

export const sendOrder: SendOrder = (code, ...values) =>
  orderSender(window)(code, ...values)

export function enableDisplay(display: number) {
  if (!window.Module?._vcmiMobileEnable) return false

  window.Module._vcmiMobileEnable(display)

  return true
}

export const resizeCanvas = () => window.Module?._vcmiOnCanvasResize?.()

export const sendPointer = (point: ScenePoint, action: number) =>
  window.Module?._vcmiMobilePointer?.(point.x, point.y, action)

export const panMap = (distance: ScenePoint) =>
  window.Module?._vcmiMobilePan?.(distance.x, distance.y)

export const canUseHillFort = () => Boolean(window.Module?._vcmiMobileHillFort)

export const sendHillFortOrder: HillFortCommand = (action, mask, hash, token) =>
  window.Module?._vcmiMobileHillFort?.(action, mask, hash, token)

export const canJoinHostedMatch = (module: unknown): module is HostedRuntime =>
  typeof module === 'object' &&
  module !== null &&
  '_vcmiJoinHostedMatch' in module &&
  Boolean(module._vcmiJoinHostedMatch)

export const joinHostedMatch = (runtime: HostedRuntime) =>
  runtime._vcmiJoinHostedMatch()
