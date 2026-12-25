import type { StateSource } from './engine/state-store.types.mjs'
import type { CodeKind } from './hosted-join-field.mjs'
import type { Language } from './locale-state.mjs'
import type {
  HostedJoinFormValues,
  HostedJoinSchema,
} from './hosted-join-schema.types.mjs'

export interface HostedJoinFormState {
  readonly kind: CodeKind
  readonly pending: boolean
}

export interface HostedJoinFormHandle {
  readonly readCode: () => string
  readonly clearCode: () => void
  readonly blurCode: () => void
}

export interface HostedJoinFormServices {
  readonly language: Language
  readonly schema: HostedJoinSchema
  readonly state: StateSource<HostedJoinFormState>
  readonly connect: (values: HostedJoinFormValues) => Promise<void>
  readonly changeCode: (value: string) => void
  readonly chooseKind: (kind: CodeKind) => void
  readonly formRef: (handle: HostedJoinFormHandle | null) => void
}
