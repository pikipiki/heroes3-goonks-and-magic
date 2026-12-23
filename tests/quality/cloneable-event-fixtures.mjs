function allowClone(event) {
  const EventType = event.constructor
  Object.defineProperty(event, 'constructor', {
    value: function EventClone(type) {
      return new EventType(type)
    },
  })
}

for (const name of ['click', 'keydown'])
  window.addEventListener(name, allowClone, true)
