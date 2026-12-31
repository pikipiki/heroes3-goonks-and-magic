export interface AimPanelLabels {
  readonly title: string
  readonly losses: string
  readonly side: string
  readonly previous: string
  readonly next: string
  readonly cancel: string
  readonly attack: string
}

export interface AimPanelProps {
  readonly labels: AimPanelLabels
  readonly onStep: (distance: number) => void
}
