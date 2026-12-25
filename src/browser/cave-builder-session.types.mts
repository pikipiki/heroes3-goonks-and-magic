export interface BuilderProgress<Selection> {
  readonly choice: Selection | null
  readonly pending: boolean
  readonly timedOut: boolean
}

export type BuilderProgressEvent<Selection> =
  | { readonly kind: 'choose'; readonly choice: Selection }
  | { readonly kind: 'close' }
  | { readonly kind: 'open' }
  | { readonly kind: 'confirm' }
  | { readonly kind: 'timeout' }
  | { readonly kind: 'reset' }
