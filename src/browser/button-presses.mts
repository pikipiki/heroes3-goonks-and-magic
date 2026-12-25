import { closestTarget } from './closest-target.mjs'

export type PressTable = Readonly<Record<string, () => void>>
export type DataPress = readonly [string, (value: string) => void]

export interface ButtonPressOptions {
  readonly root: HTMLElement
  readonly data: readonly DataPress[]
  readonly named: readonly PressTable[]
}

export function connectButtonPresses({
  root,
  data,
  named,
}: ButtonPressOptions): void {
  const handlers = new Map(named.flatMap((table) => Object.entries(table)))
  root.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    for (const [name, press] of data) {
      const value = button.dataset[name]
      if (value) {
        press(value)

        return
      }
    }

    handlers.get(button.dataset['ui'] ?? '')?.()
  })
}
