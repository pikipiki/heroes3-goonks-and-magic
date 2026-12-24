import { artifactPictures } from './engine/engine-pictures.mjs'
import { required } from './required-value.mjs'
const drawnIcons = new WeakMap()
const iconSize = 64
const atlasCell = 96
const atlasColumns = 8
let artifactVersion = 0
if (typeof window !== 'undefined')
  window.addEventListener('goonk-artifacts', () => artifactVersion++)
export function paintArtifactIcons(panel) {
  const { atlas, cells: positions } = artifactPictures()
  if (!atlas || !positions) return
  for (const canvas of panel.querySelectorAll('[data-artifact-icon]')) {
    const icon = Number(canvas.dataset['artifactIcon'])
    const index = positions.get(icon)
    const key = `${icon}:${artifactVersion}`
    if (index === undefined || drawnIcons.get(canvas) === key) continue
    const context = required(canvas.getContext('2d'), 'artifact icon context')
    context.clearRect(0, 0, iconSize, iconSize)
    context.drawImage(
      atlas,
      (index % atlasColumns) * atlasCell,
      Math.floor(index / atlasColumns) * atlasCell,
      atlasCell,
      atlasCell,
      0,
      0,
      iconSize,
      iconSize,
    )
    drawnIcons.set(canvas, key)
  }
}
