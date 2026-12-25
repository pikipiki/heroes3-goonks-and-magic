import type { TownTile } from '../../../utils/townTile.types'
import type { PickerDialogProps } from '../../setup/PickerDialog/PickerDialog.types'

export interface TownPickerProps extends Omit<
  PickerDialogProps,
  'children' | 'kind'
> {
  readonly towns: readonly TownTile[]
  readonly chosen: number | undefined
  readonly onChoose: (town: number) => void
}
