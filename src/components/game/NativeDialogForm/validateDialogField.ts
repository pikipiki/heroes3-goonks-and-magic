import type { DialogField, DialogFieldValue } from '../services.types'

export function fieldValid(
  field: DialogField,
  value: DialogFieldValue | undefined,
): boolean {
  const hasUnknownChoice =
    field.options &&
    value != null &&
    value !== '' &&
    field.type !== 'multiple' &&
    !field.options.some((option) => option.value === value && !option.disabled)

  if (hasUnknownChoice) {
    return false
  }

  const hasInvalidSelections =
    field.type === 'multiple' &&
    Array.isArray(value) &&
    value.some(
      (optionValue) =>
        !field.options.some(
          (option) => option.value === optionValue && !option.disabled,
        ),
    )

  if (hasInvalidSelections) {
    return false
  }

  const requiredValueMissing =
    field.required &&
    (value == null ||
      value === '' ||
      (Array.isArray(value) && !value.length) ||
      (field.type === 'checkbox' && !value))

  if (requiredValueMissing) {
    return false
  }

  if (field.type === 'number' && value !== '') {
    const number = Number(value)

    const validNumber =
      Number.isFinite(number) &&
      (field.min == null || number >= field.min) &&
      (field.max == null || number <= field.max)

    return validNumber
  }

  return true
}
