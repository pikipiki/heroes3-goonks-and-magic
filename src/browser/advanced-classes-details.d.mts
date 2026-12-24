export interface CareerEffects {
  readonly role?: number
  readonly stats?: readonly {
    readonly key: string
    readonly amount: number
  }[]
  readonly growth?: readonly string[]
}

export declare function careerEffectsMarkup(
  career: CareerEffects | null | undefined,
  french: boolean,
): string
