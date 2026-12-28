import type { DialogField, DialogFieldValue } from '../services.types'

export function fieldValid(
  field: DialogField,
  value: DialogFieldValue | undefined,
): boolean {
  if (
    field.options &&
    value != null &&
    value !== '' &&
    field.type !== 'multiple' &&
    !field.options.some((option) => option.value === value && !option.disabled)
  )
    return false
  if (
    field.type === 'multiple' &&
    Array.isArray(value) &&
    value.some(
      (optionValue) =>
        !field.options.some(
          (option) => option.value === optionValue && !option.disabled,
        ),
    )
  )
    return false
  if (
    field.required &&
    (value == null ||
      value === '' ||
      (Array.isArray(value) && !value.length) ||
      (field.type === 'checkbox' && !value))
  )
    return false
  if (field.type === 'number' && value !== '') {
    const number = Number(value)
    return (
      Number.isFinite(number) &&
      (field.min == null || number >= field.min) &&
      (field.max == null || number <= field.max)
    )
  }
  return true
}
