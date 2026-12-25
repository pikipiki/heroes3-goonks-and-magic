import type { ReactNode, RefObject } from 'react'
import type { SettingControl } from '../SetupSetting/SetupSetting.types'

export interface SetupChoiceCardProps {
  readonly control?: Extract<SettingControl, 'castle' | 'map'>
  readonly name?: string
  readonly title: ReactNode
  readonly summary: string
  readonly choice: ReactNode
  readonly hint: ReactNode
  readonly picture: ReactNode
  readonly busyMessage?: string | null
  readonly busy?: boolean
  readonly opening?: boolean
  readonly disabled?: boolean
  readonly cardRef?: RefObject<HTMLElement | null>
  readonly onOpen: () => void
}
