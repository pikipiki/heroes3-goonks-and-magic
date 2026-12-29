import { closestTarget } from './closest-target.mjs'
export function connectButtonPresses({ root, data: datasetPresses, named }) {
  bindButtonPresses(root, datasetPresses, named)
}
export function bindButtonPresses(root, datasetPresses, named) {
  const handlers = new Map(named.flatMap((table) => Object.entries(table)))
  root.addEventListener('click', (event) => {
    const button = closestTarget(event, 'button')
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
