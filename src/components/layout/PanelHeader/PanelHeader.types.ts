export interface PanelHeaderProps {
  readonly title: string
  readonly titleId: string
  readonly closeLabel: string
  readonly closeDisabled?: boolean
  readonly onClose: () => void
}
