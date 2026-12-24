export type HillFortCommand = (
  action: number,
  mask: number,
  hash: number,
  token: number,
) => void

export interface HillFortView {
  readonly update: (state: {
    readonly hillFort?: unknown
    readonly hillFortOperation?: unknown
  }) => void
  readonly paint: (source: HTMLCanvasElement) => boolean
}

export declare function createHillFort(options: {
  readonly root: HTMLElement
  readonly command: HillFortCommand
}): HillFortView
