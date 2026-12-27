export interface HeroSheetVitalView {
  text: string
  iconIndex?: number
}

export interface HeroSheetVitalsProps {
  mana: HeroSheetVitalView
  experience?: HeroSheetVitalView
}
