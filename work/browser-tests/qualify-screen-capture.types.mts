export interface ScreenCommandBoundary<Command> {
  readonly commands: readonly Command[]
  readonly acknowledge: Pick<PromiseWithResolvers<void>, 'resolve'>
}

export type ScreenCapture = () => Promise<Buffer>
export type ScreenCaptures = Record<string, Buffer>
