import {
  fixtureMarkup,
  installMatrixRoutes,
} from './material-matrix-routes.mjs'

const creaturePreview = 60
const fixtureUrl = 'http://localhost/shell?mobile=1'

const host = (
  language,
) => `<output aria-label="Shown state"></output><output aria-label="Focus trail"></output><output aria-label="Sent commands"></output><script>{
  localStorage.setItem('heroes-goonk.language', '${language}')
  const artwork = document.querySelector('#canvas').getContext('2d')
  artwork.fillStyle = '#ff00ff'
  artwork.fillRect(0, 0, 800, 600)
  const [shown, trail, sent] = document.querySelectorAll('output')
  let focused = [], commands = []
  const write = () => {
    trail.textContent = JSON.stringify(focused)
    sent.textContent = JSON.stringify(commands)
  }
  Module._vcmiMobileCommand = (...command) => { commands.push(command); write() }
  addEventListener('hashchange', () => {
    const {step, state} = JSON.parse(decodeURIComponent(location.hash.slice(1)))
    window.goonkNativeWindowToken = state.windowToken
    dispatchEvent(new CustomEvent('goonk-state', {detail: state}))
    focused = []
    commands = []
    write()
    shown.textContent = 'step ' + step
  })
  const visiblePart = (target) => {
    const box = target.getBoundingClientRect()
    let edges = [box.left, box.top, box.right, box.bottom]
    for (let area = target.parentElement; area; area = area.parentElement) {
      if (!/auto|scroll/.test(getComputedStyle(area).overflowY)) continue
      const clip = area.getBoundingClientRect()
      edges = [Math.max(edges[0], clip.left), Math.max(edges[1], clip.top),
        Math.min(edges[2], clip.right), Math.min(edges[3], clip.bottom)]
    }
    return edges
  }
  addEventListener('focusin', ({target}) => {
    if (target.matches('[data-testid^=sentinel]')) return
    const region = target.closest('.mobile-nav') ? 'navigation'
      : target.closest('.mobile-calendar') ? 'calendar'
        : target.closest('.mobile-top') ? 'top bar' : 'screen'
    const entry = {
      region,
      name: target.getAttribute('aria-label') || target.textContent.trim() || target.tagName,
      reach: 'measuring',
    }
    focused.push(entry)
    write()
    const measure = () => {
      const [left, top, right, bottom] = visiblePart(target)
      const scrolled = right <= left || bottom <= top
      const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
      const clear = hit && (target.parentElement?.contains(hit) || hit.contains(target))
      entry.reach = !target.isConnected ? 'removed'
        : scrolled ? 'scrolled away' : clear ? 'clear' : 'covered'
      write()
      if (/covered|away/.test(entry.reach) && document.activeElement === target)
        requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
  })
}</script>`

export async function openShell(page, matrixCases, language = 'fr') {
  await installMatrixRoutes(page, {
    fixtureUrl,
    desktop: false,
    before: false,
    matrixCases,
  })
  await page.route(fixtureUrl, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: fixtureMarkup(false) + host(language),
    }),
  )
  await page.goto(fixtureUrl)
  let step = 0
  return async (state) => {
    step += 1
    await page.goto(
      `${fixtureUrl}#${encodeURIComponent(JSON.stringify({ step, state }))}`,
    )
    await page.getByText(`step ${step}`, { exact: true }).waitFor()
  }
}

export async function readEntries(page, label) {
  const output = page.getByLabel(label, { exact: true })
  return JSON.parse((await output.textContent()) || '[]')
}

export const readOrders = async (page) =>
  (await readEntries(page, 'Sent commands')).filter(
    ([command]) => command !== creaturePreview,
  )
