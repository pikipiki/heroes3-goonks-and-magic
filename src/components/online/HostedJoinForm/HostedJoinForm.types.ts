import type { ChangeEventHandler, FormEventHandler } from 'react'
import type { Language } from '../../../browser/locale-state.mjs'
import type { HostedJoinFormServices } from '../../../browser/hosted-join-form.types.mjs'

export interface HostedJoinFormProps {
  readonly services: HostedJoinFormServices
}

export interface HostedJoinFormBindings {
  readonly name: string
  readonly value: string
  readonly errorKey: string | undefined
  readonly validating: boolean
  readonly captureInput: (input: HTMLInputElement | null) => void
  readonly updateCode: ChangeEventHandler<
    HTMLInputElement | HTMLTextAreaElement
  >
  readonly blurField: () => void
  readonly chooseInvitation: () => void
  readonly choosePersonal: () => void
  readonly submit: FormEventHandler<HTMLFormElement>
}

export interface HostedCodeKindsProps {
  readonly language: Language
  readonly invitation: boolean
  readonly blocked: boolean
  readonly chooseInvitation: () => void
  readonly choosePersonal: () => void
}

export interface HostedJoinCodeFieldProps {
  readonly language: Language
  readonly invitation: boolean
  readonly blocked: boolean
  readonly bindings: HostedJoinFormBindings
}
