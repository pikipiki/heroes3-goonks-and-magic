import type { CodeKind } from './hosted-join-form.types.mjs'

export interface HostedJoinCodeOptions {
  readonly kind: CodeKind
  readonly poolAvailable: boolean
}

export type HostedJoinCode =
  | { readonly kind: 'invite'; readonly code: string }
  | { readonly kind: 'personal'; readonly token: string }

export type HostedJoinHintKey =
  | 'hostedJoin.matchNumber'
  | 'hostedJoin.invalidInvitation'
  | 'hostedJoin.invalidPersonalCode'
