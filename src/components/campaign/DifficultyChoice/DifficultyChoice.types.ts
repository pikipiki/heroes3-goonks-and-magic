import type { SelectFieldProps } from '../../setup/SelectField/SelectField.types'

export interface DifficultyChoiceProps extends Pick<
  SelectFieldProps,
  'choices' | 'label' | 'onChange' | 'value'
> {
  readonly fixedLevel?: string | undefined
}
