interface ScreenState {
  readonly mode: string
}

interface RecruitmentState extends ScreenState {
  readonly fortFamilies: readonly {
    readonly variants: readonly { readonly name: string }[]
  }[]
}

export type MatrixState = ScreenState | RecruitmentState
export type MatrixCase<State extends ScreenState = MatrixState> = readonly [
  screen: string,
  state: State,
  ...actions: string[],
]

export type ScreenDefinition = MatrixCase<
  ScreenState & Readonly<Record<string, unknown>>
>
