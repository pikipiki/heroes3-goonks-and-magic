export interface VerticalTab {
  readonly label: string
  readonly selected: boolean
  readonly attributes?: string
}

export declare function verticalTabsMarkup(options: {
  readonly className?: string
  readonly label?: string
  readonly items?: readonly VerticalTab[]
  readonly horizontal?: boolean
  readonly landscapeOnly?: boolean
  readonly indicatorSide?: string
}): string
