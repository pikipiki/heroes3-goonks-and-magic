import type { StateSource } from './engine/state-store.types.mjs'
import type { Language } from './locale-state.mjs'
import type {
  HostedJoinFormValues,
  HostedJoinSchema,
} from './hosted-join-schema.types.mjs'

export type CodeKind = 'invite' | 'personal'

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

export interface JoinField extends HostedJoinFormHandle {
  readonly field: HTMLElement
  readonly alerts: HTMLButtonElement
  readonly status: HTMLElement
  readonly mount: (
    createServices: () => Omit<HostedJoinFormServices, 'state' | 'formRef'>,
  ) => void
  readonly dispose: () => void
  readonly publish: (state: HostedJoinFormState) => void
}
