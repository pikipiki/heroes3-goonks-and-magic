import type { ChoiceDialogField, DialogFieldValue } from '../services.types'
import type { MouseEventHandler } from 'react'
import type { DialogValues, DialogField } from '../services.types'

export interface NativeDialogFormProps {
  readonly fields: readonly DialogField[]
  readonly values: DialogValues
  readonly onChange?: (values: DialogValues) => void
  readonly onSubmit?: (values: DialogValues) => void
  readonly onCancel?: MouseEventHandler<HTMLButtonElement>
  readonly busy?: boolean
  readonly submitLabel?: string
}

export interface CheckboxFieldProps {
  readonly field: DialogField
  readonly value: DialogFieldValue | undefined
  readonly disabled: boolean
  readonly set: (fieldId: string, value: DialogFieldValue) => void
}

export interface ChoiceFieldProps extends CheckboxFieldProps {
  readonly field: ChoiceDialogField
}

export interface TextEntryProps extends CheckboxFieldProps {
  readonly formId: string
}
