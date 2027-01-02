import type { ScreenViewport } from './qualify-screen-capture.types.mts'

export interface HostingBounds extends ScreenViewport {
  readonly x: number
  readonly y: number
}

export interface HostingObservation {
  browser: string
  viewport: ScreenViewport
  landscape: boolean
  capture: string
  sha256: string
  logoBounds: HostingBounds
  statusBounds: HostingBounds
  handoff: boolean
}
