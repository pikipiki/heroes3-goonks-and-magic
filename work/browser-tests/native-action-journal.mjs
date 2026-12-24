const keptActions = 24
const journals = new WeakMap()

function observeActions() {
  const nameOf = (element) =>
    element &&
    (
      element.getAttribute('aria-label') ||
      element.textContent.trim() ||
      element.id ||
      element.tagName
    ).slice(0, 60)
  const controlOf = (element) => element?.closest?.('button') ?? element
  const placeOf = (element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    return [left, top, width, height].map((size) => Math.round(size * 10) / 10)
  }
  const report = (action) =>
    window.reportPlayerAction(
      JSON.stringify({ time: Math.round(performance.now()), ...action }),
    )
  const observePointer = (event) => {
    const { type, target, clientX, clientY, pointerId, isTrusted } = event
    if (!(target instanceof Element)) return
    const control = controlOf(target)
    report({
      type,
      control: nameOf(control),
      place: placeOf(control),
      under: nameOf(controlOf(document.elementFromPoint(clientX, clientY))),
      finger: [clientX, clientY],
      pointerId,
      isTrusted,
    })
  }
  for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click'])
    addEventListener(type, observePointer, { capture: true })
  let native = null
  const observeCommands = () => {
    const send = window.Module?._vcmiMobileCommand
    if (native || !send) return
    native = send
    window.Module._vcmiMobileCommand = (...values) => {
      report({ type: 'command', values })
      return native(...values)
    }
  }
  addEventListener('goonk-state', observeCommands, { capture: true })
}

export async function keepLastActions(page) {
  const actions = []
  await page.exposeFunction('reportPlayerAction', (action) => {
    actions.push(JSON.parse(action))
    if (actions.length > keptActions) actions.shift()
  })
  journals.set(page, actions)
  await page.addInitScript(observeActions)
  return () => [...actions]
}

export async function withLastActions(page, action) {
  try {
    return await action()
  } catch (error) {
    const actions = describeActions(journals.get(page) ?? [])
    throw new Error(`${error.message}\nLast actions:\n${actions}`, {
      cause: error,
    })
  }
}

export const describeActions = (actions) =>
  actions.map((action) => JSON.stringify(action)).join('\n')
