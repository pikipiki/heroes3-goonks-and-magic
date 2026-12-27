export interface RecruitVariantCaptionProps {
  readonly creatureName: string
  readonly rankLabel: string | undefined
}

export interface RecruitVariantChoice extends RecruitVariantCaptionProps {
  readonly index: number
  readonly selected: boolean
  readonly portraitId: string
  readonly portraitKey: string
  readonly portraitLabel: string
  readonly portraitEdge: number
}
