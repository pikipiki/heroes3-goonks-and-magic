export interface CounterSettingProps {
  readonly name: string
  readonly title: string
  readonly unit: string
  readonly lessLabel: string
  readonly moreLabel: string
  readonly value: number
  readonly lowest: number
  readonly highest: number
  readonly disabled?: boolean
  readonly onChange: (value: number) => void
}
