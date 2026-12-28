export type HeroHireTab = 'skills' | 'equipment' | 'spells'

export type HeroHirePreviews<PreviewValue> = Partial<
  Record<HeroHireTab, PreviewValue>
>
