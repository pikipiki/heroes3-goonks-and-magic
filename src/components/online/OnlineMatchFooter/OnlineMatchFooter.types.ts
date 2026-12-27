export type OnlineMatchFooterProps =
  | { readonly kind: 'waiting'; readonly label: string }
  | {
      readonly kind: 'start'
      readonly label: string
      readonly disabled: boolean
    }
