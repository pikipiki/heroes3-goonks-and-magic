export interface FrameScheduling {
  readonly schedule?: (callback: () => void) => void
}

export interface MapPan {
  add(deltaX: number, deltaY: number): void
  cancel(): void
}
