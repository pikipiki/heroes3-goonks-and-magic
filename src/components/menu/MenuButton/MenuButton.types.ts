import type { Ref } from 'react'

export type MenuButtonTone = 'choice' | 'primary' | 'back'

export interface MenuButtonProps {
  readonly name: string
  readonly label: string
  readonly accessibleName?: string
  readonly tone?: MenuButtonTone
  readonly className?: string | undefined
  readonly switchedOn?: boolean
  readonly busy?: boolean
  readonly disabled?: boolean
  readonly focused?: boolean
  readonly buttonRef?: Ref<HTMLButtonElement>
  readonly onPress: () => void
}
