import type { SelectSettingProps } from '../../setup/SelectSetting/SelectSetting.types'

export interface MenuSelectProps extends SelectSettingProps {
  readonly className?: string
  readonly disabled?: boolean
  readonly onEnter?: () => void
  readonly onLeave?: () => void
}
