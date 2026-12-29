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
  data: datasetPresses,
  named,
}: ButtonPressOptions): void {
  bindButtonPresses(root, datasetPresses, named)
}

export function bindButtonPresses(
  root: HTMLElement,
  datasetPresses: readonly DataPress[],
  named: readonly PressTable[],
): void {
  const handlers = new Map(named.flatMap((table) => Object.entries(table)))
  root.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    for (const [name, press] of datasetPresses) {
      const value = button.dataset[name]
      if (value) {
        press(value)

        return
      }
    }

    handlers.get(button.dataset['ui'] ?? '')?.()
  })
}
