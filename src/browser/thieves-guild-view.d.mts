export interface ThievesGuildView {
  readonly deactivate: () => void
  readonly update: (guild: unknown) => void
}

export declare function createThievesGuildView(panel: Element): ThievesGuildView
