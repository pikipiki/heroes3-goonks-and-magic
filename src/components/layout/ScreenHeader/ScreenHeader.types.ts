export interface ScreenHeaderProps {
  readonly title: string
  readonly hint: string
  readonly closeLabel: string
  readonly className?: string
  readonly onClose: () => void
}
