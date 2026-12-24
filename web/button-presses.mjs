import { closestTarget } from './closest-target.mjs'
export function connectButtonPresses({ root, data, named }) {
  const handlers = new Map(named.flatMap((table) => Object.entries(table)))
  root.addEventListener('click', (event) => {
    const button = closestTarget(event, 'button')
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
