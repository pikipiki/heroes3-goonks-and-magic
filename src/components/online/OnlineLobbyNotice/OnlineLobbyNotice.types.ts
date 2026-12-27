export type OnlineLobbyNoticeKind = 'players' | 'scenarios'

export interface OnlineLobbyNoticeProps {
  readonly kind: OnlineLobbyNoticeKind
  readonly message: string
}
