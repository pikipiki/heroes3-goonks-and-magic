import type {
  CloneableEvent,
  CloneEventWindow,
} from './cloneable-event-fixtures.types.mts'

declare const window: CloneEventWindow

function allowClone(event: CloneableEvent): void {
  const EventType = event.constructor
  Object.defineProperty(event, 'constructor', {
    value: function EventClone(type: string): Event {
      return new EventType(type)
    },
  })
}

for (const name of ['click', 'keydown'])
  window.addEventListener(name, allowClone, true)
