export interface OnlineInviteCandidateView {
  readonly name: string
  readonly label: string
  readonly identifier?: string
  readonly disabled: boolean
}

export interface OnlineInviteCandidatesProps {
  readonly candidates: readonly OnlineInviteCandidateView[]
}
