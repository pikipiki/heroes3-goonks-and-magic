export type OutsideTavern<State> = State extends { mode: infer Mode }
  ? 'dialog' extends Mode
    ? OtherDialog<State>
    : State
  : OtherDialog<State>

type OtherDialog<State> = State extends { dialogKind: infer Kind }
  ? 'tavern' extends Kind
    ? never
    : State
  : never
