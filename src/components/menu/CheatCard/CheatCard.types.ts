export interface CheatCardProps {
  readonly cheatId: number
  readonly title: string
  readonly help: string
  readonly code: string
  readonly applyLabel: string
  readonly obstacle: string | null
  readonly onApply: () => void
}
