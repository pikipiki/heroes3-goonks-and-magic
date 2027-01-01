export type JsonDocument =
  | null
  | boolean
  | number
  | string
  | JsonDocument[]
  | { readonly [name: string]: JsonDocument }
