import type { playerControls } from './mobile-user-fixtures.mts'

type ControlName = string | RegExp

export interface ExchangeSlots {
  stack(side: number, index: number): HTMLButtonElement | undefined
  slot(hero: string, name: string): HTMLElement
}

export type ExchangePlayer = Omit<ReturnType<typeof playerControls>, 'choose'> &
  ExchangeSlots & {
    openActions(
      action: ControlName,
    ): Promise<HTMLElement & { readonly disabled?: unknown }>
    tap(side: number, index: number): Promise<void>
    pick(hero: string, name: string): Promise<void>
    army(): Promise<void>
    summary(): string | null
    selection(): string | null | undefined
    choose(action: ControlName): Promise<void>
    amount(): (HTMLElement & { readonly value?: unknown }) | null
    confirmation(): ReturnType<ReturnType<typeof playerControls>['findButton']>
    confirm(): Promise<void>
    close: ExchangePlayer['confirmation']
    leave(): Promise<void>
    adviceButton: ExchangePlayer['confirmation']
    askAdvice(): Promise<void>
  }
