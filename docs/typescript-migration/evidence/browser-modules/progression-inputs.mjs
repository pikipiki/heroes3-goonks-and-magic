const cells = new Map([
  [3, 0],
  [4, 9],
  [5, 23],
])

export function atlasGlobals({ pick }, journal) {
  const context = {
    drawImage: (...area) => journal.push(['draw', ...area]),
  }
  const canvases = window.HTMLCanvasElement.prototype
  Object.defineProperty(canvases, 'getContext', {
    configurable: true,
    writable: true,
    value: () => context,
  })
  window.goonkArtifactAtlas = pick([undefined, 'atlas', 'atlas', 'atlas'])
  window.goonkArtifactIds = pick([undefined, cells, cells, cells])
  return {}
}
