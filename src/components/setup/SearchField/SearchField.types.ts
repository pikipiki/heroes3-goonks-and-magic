export interface SearchFieldProps {
  readonly label: string
  readonly field: string
  readonly hint: string
  readonly value: string
  readonly onChange: (value: string) => void
}
