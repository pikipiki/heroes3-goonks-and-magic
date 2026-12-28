import {
  Box,
  Button,
  InputBase,
} from '../../../components/material/components.mjs'
import { SelectField } from '../../setup/SelectField/SelectField'
import type { ReactNode } from 'react'
import type { LoanFormProps } from './LoanForm.types'

export function LoanForm({
  resourceLabel,
  amountLabel,
  submitLabel,
  choices,
  resource,
  amount,
  limit,
  repayment,
  disabled,
  onResource,
  onAmount,
  onSubmit,
}: LoanFormProps): ReactNode {
  return (
    <Box
      component="form"
      className="loan-bank__form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <Box component="label">
        {resourceLabel}
        <SelectField
          label={resourceLabel}
          choices={choices}
          value={resource}
          onChange={onResource}
        />
      </Box>
      <Box component="label">
        {amountLabel}
        <InputBase
          type="number"
          className="ui-native-input-root"
          required
          slotProps={{ input: { inputMode: 'numeric', min: 1, max: limit } }}
          value={amount}
          onChange={({ target }) => onAmount(target.value)}
        />
      </Box>
      <Box component="output" aria-live="polite">
        {repayment}
      </Box>
      <Button
        type="submit"
        variant="contained"
        className="primary ui-button"
        data-ui-variant="filled"
        disabled={disabled}
      >
        {submitLabel}
      </Button>
    </Box>
  )
}
