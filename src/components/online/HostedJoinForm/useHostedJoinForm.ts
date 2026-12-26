import { standardSchemaResolver } from '@hookform/resolvers/standard-schema'
import { useImperativeHandle, useRef } from 'react'
import { useController, useForm } from 'react-hook-form'
import type { ChangeEvent, FormEvent } from 'react'
import type {
  HostedJoinFormHandle,
  HostedJoinFormServices,
} from '../../../browser/hosted-join-form.types.mjs'
import type { HostedJoinFormValues } from '../../../browser/hosted-join-schema.types.mjs'
import type { HostedJoinFormBindings } from './HostedJoinForm.types'

const CODE_FIELD = 'code'
const EMPTY_FORM: HostedJoinFormValues = { code: '' }

export function useHostedJoinForm({
  schema,
  connect,
  changeCode,
  chooseKind,
  formRef,
}: HostedJoinFormServices): HostedJoinFormBindings {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const { control, getValues, resetField, handleSubmit, formState } =
    useForm<HostedJoinFormValues>({
      defaultValues: EMPTY_FORM,
      resolver: standardSchemaResolver(schema),
    })
  const { field, fieldState } = useController({ control, name: CODE_FIELD })

  function createHandle(): HostedJoinFormHandle {
    function readCode(): string {
      return getValues(CODE_FIELD)
    }

    function clearCode(): void {
      resetField(CODE_FIELD)
    }

    function blurCode(): void {
      inputRef.current?.blur()
    }

    return { readCode, clearCode, blurCode }
  }

  useImperativeHandle(formRef, createHandle, [getValues, resetField])

  function captureInput(input: HTMLInputElement | null): void {
    inputRef.current = input
    field.ref(input)
  }

  function updateCode(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ): void {
    const value = event.currentTarget.value

    field.onChange(value)
    changeCode(value)
  }

  function chooseInvitation(): void {
    resetField(CODE_FIELD)
    chooseKind('invite')
  }

  function choosePersonal(): void {
    resetField(CODE_FIELD)
    chooseKind('personal')
  }

  function submitJoin(values: HostedJoinFormValues): Promise<void> {
    return connect(values)
  }

  const { name, value, onBlur: blurField } = field
  const errorKey = fieldState.error?.message
  const validating = formState.isSubmitting
  const sendForm = handleSubmit(submitJoin)

  function submit(event: FormEvent<HTMLFormElement>): void {
    void sendForm(event)
  }

  return {
    name,
    value,
    errorKey,
    validating,
    captureInput,
    updateCode,
    blurField,
    chooseInvitation,
    choosePersonal,
    submit,
  }
}
