export type MenuActionTone = 'primary' | 'choice' | 'back'

export interface MenuAction {
  readonly name: string
  readonly label: string
  readonly tone?: MenuActionTone
  readonly busy?: boolean
  readonly disabled?: boolean
  readonly focused?: boolean
  readonly attributes?: Readonly<Record<`data-${string}`, string | boolean>>
  readonly onChoose: () => void
}

export interface MenuActionsProps {
  readonly title: string
  readonly hints?: readonly string[]
  readonly titleFocused?: boolean
  readonly actions?: readonly MenuAction[]
}
