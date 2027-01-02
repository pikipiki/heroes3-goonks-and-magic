const MACHINE_LAYOUT = 'for (const [orientation, viewport] of ['
const READ_PIXELS = `const pixels = canvas
          .getContext('2d')
          .getImageData(0, 0, canvas.width, canvas.height).data`
const FRAME_PIXELS = `if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Missing machine canvas')
}

const context = canvas.getContext('2d')
if (context === null) {
  throw new Error('Missing machine canvas context')
}

const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data`
const STATUS = `const status = card
          .querySelector('.war-machine-card__status')
          .getBoundingClientRect()`
const REQUIRE_STATUS = `const indicator = card.querySelector('.war-machine-card__status')
if (indicator === null) {
  throw new Error('Missing machine status')
}

const status = indicator.getBoundingClientRect()`
const IDENTITY = `const title = header.querySelector('h2')
if (title === null) {
  throw new Error('Missing hero title')
}

const titleTop = title.getBoundingClientRect().top
const vitals = header.querySelector('.hero-vitals')
if (vitals === null) {
  throw new Error('Missing hero vitals')
}

const vitalsBottom = vitals.getBoundingClientRect().bottom
return {
          top,
          bottom,
          title: titleTop,
          vitals: vitalsBottom,`
const METRICS = `return {
          top,
          bottom,
          title: header.querySelector('h2').getBoundingClientRect().top,
          vitals: header.querySelector('.hero-vitals').getBoundingClientRect()
            .bottom,`

export function machineLayout(ordered: string): string {
  return ordered
    .replace('grid?.clientWidth > 0', 'grid !== null && grid.clientWidth > 0')
    .replace(READ_PIXELS, FRAME_PIXELS)
    .replace(STATUS, REQUIRE_STATUS)
    .replace(METRICS, IDENTITY)
    .replace(MACHINE_LAYOUT, 'const screens = [')
    .replace(
      ']) {\n    await browserPage.setViewportSize',
      ']\nfor (const [orientation, viewport] of screens) {\n    await browserPage.setViewportSize',
    )
}
