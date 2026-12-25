import type { ReactNode, RefObject } from 'react'

export type SettingControl = 'castle' | 'counter' | 'map' | 'radios'

export interface SetupSettingProps {
  readonly control: SettingControl
  readonly name?: string | undefined
  readonly title: ReactNode
  readonly titleId: string
  readonly busy?: boolean
  readonly settingRef?: RefObject<HTMLElement | null> | undefined
  readonly children: ReactNode
}
