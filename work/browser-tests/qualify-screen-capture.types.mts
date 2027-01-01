export interface ScreenCommandBoundary<Command> {
  readonly commands: readonly Command[]
  readonly acknowledge: Pick<PromiseWithResolvers<void>, 'resolve'>
}

export type ScreenCapture = () => Promise<Buffer>
export type ScreenCaptures = Record<string, Buffer>

export interface ScreenCommandRecorder<
  Command,
> extends ScreenCommandBoundary<Command> {
  readonly commands: Command[]
  readonly acknowledge: PromiseWithResolvers<void>
}

export interface ScreenViewport {
  readonly width: number
  readonly height: number
}
