import React from 'react'
import {
  Stack,
  TextField,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Radio,
  RadioGroup,
  FormControl,
  FormLabel,
} from '../../../components/material/components.mjs'
import { HeroesButton, ActionDock } from '../heroes-kit.mts'
import { useGameMessage, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type {
  ChoiceFieldProps,
  CheckboxFieldProps,
  NativeDialogFormProps,
  TextEntryProps,
} from './NativeDialogForm.types'
import { fieldValid } from './validateDialogField'
import type { DialogFieldValue, ServiceKey } from '../services.types'

function CheckboxField({
  field,
  value,
  disabled,
  set,
}: CheckboxFieldProps): ReactElement {
  return (
    <FormControlLabel
      label={field.label}
      control={
        <Checkbox
          checked={Boolean(value)}
          disabled={disabled}
          onChange={(event) => set(field.id, event.target.checked)}
        />
      }
    />
  )
}

function isSelectedList(
  value: DialogFieldValue | undefined,
): value is readonly ServiceKey[] {
  return Array.isArray(value)
}

function readSelectedValues(
  value: DialogFieldValue | undefined,
): readonly ServiceKey[] {
  return isSelectedList(value) ? value : []
}

function MultiChoiceField({
  field,
  value,
  disabled,
  set,
}: ChoiceFieldProps): ReactElement {
  return (
    <Stack>
      {field.options.map((option) => (
        <FormControlLabel
          key={option.value}
          label={option.label}
          control={
            <Checkbox
              disabled={disabled || option.disabled}
              checked={readSelectedValues(value).includes(option.value)}
              onChange={(event) => {
                const selectedValues = readSelectedValues(value)
                set(
                  field.id,
                  event.target.checked
                    ? [...selectedValues, option.value]
                    : selectedValues.filter(
                        (chosen) => chosen !== option.value,
                      ),
                )
              }}
            />
          }
        />
      ))}
    </Stack>
  )
}

function ChoiceField({
  field,
  value,
  disabled,
  set,
}: ChoiceFieldProps): ReactElement {
  return (
    <FormControl
      component="fieldset"

      disabled={disabled}
      required={field.required}
    >
      <FormLabel component="legend">{field.label}</FormLabel>
      {field.type === 'radio' ? (
        <RadioGroup
          value={value ?? ''}
          onChange={(event) => {
            field.options
              .filter((option) => String(option.value) === event.target.value)
              .slice(0, 1)
              .forEach((option) => set(field.id, option.value))
          }}
        >
          {field.options.map((option) => (
            <FormControlLabel
              key={option.value}
              value={option.value}
              label={option.label}
              disabled={disabled || option.disabled}
              control={<Radio />}
            />
          ))}
        </RadioGroup>
      ) : (
        <MultiChoiceField
          field={field}
          value={value}
          disabled={disabled}
          set={set}
        />
      )}
    </FormControl>
  )
}

function TextEntry({
  field,
  value,
  disabled,
  set,
  formId,
}: TextEntryProps): ReactElement {
  const inputId = formId + '-' + field.id
  return (
    <FormControl
      fullWidth
      required={field.required}
      disabled={disabled}
      sx={{ gap: 1 }}
    >
      <FormLabel id={inputId + '-label'} htmlFor={inputId}>
        {field.label}
      </FormLabel>
      <TextField
        id={inputId}
        select={field.type === 'select'}
        type={field.type === 'number' ? 'number' : 'text'}
        value={value ?? ''}
        onChange={(event) =>
          set(
            field.id,
            field.type === 'number' && event.target.value !== ''
              ? Number(event.target.value)
              : event.target.value,
          )
        }
        disabled={disabled}
        required={field.required}
        error={value != null && !fieldValid(field, value)}
        helperText={field.help}
        slotProps={{
          select: { 'aria-labelledby': inputId + '-label' },
          htmlInput: {
            min: field.min,
            max: field.max,
            'aria-label': field.label,
          },
        }}
      >
        {field.type === 'select'
          ? field.options.map((option) => (
              <MenuItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </MenuItem>
            ))
          : void 0}
      </TextField>
    </FormControl>
  )
}

export function NativeDialogForm({
  fields,
  values,
  onChange,
  onSubmit,
  onCancel,
  busy = false,
  submitLabel,
}: NativeDialogFormProps): ReactElement {
  const translate = useGameMessage(),
    formId = React.useId(),
    valid = fields.every(
      (field) => field.disabled || fieldValid(field, values[field.id]),
    ),
    set = (fieldId: string, value: DialogFieldValue): void =>
      onChange?.({ ...values, [fieldId]: value })
  return (
    <Stack
      component="form"
      data-game-component="dynamic"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid && !busy) onSubmit?.(values)
      }}
      sx={{ gap: 2 }}
    >
      {fields.map((field) => {
        const value = values[field.id]
        const disabled = busy || field.disabled || !onChange
        if (field.type === 'checkbox') {
          return (
            <CheckboxField
              key={field.id}
              field={field}
              value={value}
              disabled={disabled}
              set={set}
            />
          )
        }

        if (field.type === 'radio' || field.type === 'multiple') {
          return (
            <ChoiceField
              key={field.id}
              field={field}
              value={value}
              disabled={disabled}
              set={set}
            />
          )
        }

        return (
          <TextEntry
            key={field.id}
            field={field}
            value={value}
            disabled={disabled}
            set={set}
            formId={formId}
          />
        )
      })}
      <ActionDock>
        {onCancel && (
          <Action onClick={onCancel} disabled={busy}>
            {translate('exchange.cancelFinish')}
          </Action>
        )}
        <HeroesButton
          type="submit"
          tone="primary"
          disabled={busy || !valid || !onSubmit}
        >
          {submitLabel || translate('hillFort.confirm')}
        </HeroesButton>
      </ActionDock>
    </Stack>
  )
}
