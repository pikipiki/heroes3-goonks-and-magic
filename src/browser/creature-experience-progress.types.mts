export type CreatureExperienceProgress =
  | { readonly kind: 'maximum' }
  | { readonly kind: 'experience'; readonly experience: number }
  | {
      readonly kind: 'progress'
      readonly experience: number
      readonly goal: number
      readonly value: number
      readonly max: number
    }
