import type { userEvent } from 'storybook/test'
import type { MountedExchange } from './hero-exchange-fixtures.types.mts'

export interface ExchangePlayer<Control extends string> extends Omit<
  MountedExchange,
  'slot'
> {
  user: ReturnType<typeof userEvent.setup>
  button(control: Control): HTMLElement | null
  inventory(side: number): HTMLElement | undefined
  slot(side: number, index: number): HTMLElement | undefined
  action(name: Control): HTMLElement | null
  adviceDialog(): HTMLElement | null
  press(control: Control): Promise<void>
  pick(side: number, index: number): Promise<void>
  openTab(name: Control): Promise<void>
  act(name: Control): Promise<void>
  quantity(): HTMLElement | null
  selection(): HTMLElement | null
}
