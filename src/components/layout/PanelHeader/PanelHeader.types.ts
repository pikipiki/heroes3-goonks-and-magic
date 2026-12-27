export interface PanelHeaderProps {
  readonly title: string
  readonly titleId: string
  readonly closeLabel: string
  readonly closeDisabled?: boolean
  readonly closeClassName?: string
  readonly closeAttributes?: Readonly<
    Record<`data-${string}`, string | boolean>
  >
  readonly onClose: () => void
}
