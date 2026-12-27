export interface OnlineScenarioRowProps {
  readonly identifier: number
  readonly name: string
  readonly details: string
  readonly selected: boolean
  readonly disabled: boolean
  readonly mountPreview?: ((image: HTMLImageElement | null) => void) | undefined
}

export interface OnlineScenarioRowView extends Omit<
  OnlineScenarioRowProps,
  'mountPreview'
> {
  readonly previewPath: string | null | undefined
  readonly previewSelected: boolean
}

export type PreviewScenario = (
  image: HTMLImageElement,
  path: string | null | undefined,
) => void
