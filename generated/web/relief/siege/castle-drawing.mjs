import { createLandDrawing } from '../nature/land-drawing.mjs'
import { CASTLE_PARTS, createCastlePart } from './castle-mesh.mjs'
import { CASTLE_STYLES } from './castle-styles.mjs'
function lookOf(part, { castle, strengths, hasMoat, isGateOpen }) {
  if (part === 'grounds') {
    return `${castle}-${hasMoat}`
  }
  const door = part === 'gate' ? isGateOpen : ''
  return `${castle}-${strengths[part]}-${door}`
}
export function createCastleDrawing(context) {
  const drawn = new Map()
  function forget() {
    for (const { drawing } of drawn.values()) {
      drawing.remove()
    }
    drawn.clear()
  }
  function follow(siege) {
    if (!siege) {
      const hadCastle = drawn.size > 0
      forget()
      return hadCastle
    }
    const plan = { ...siege, style: CASTLE_STYLES[siege.castle] }
    let hasChanged = false
    for (const part of CASTLE_PARTS) {
      const look = lookOf(part, siege)
      const known = drawn.get(part)
      if (known?.look !== look) {
        const mesh = createCastlePart(part, plan)
        known?.drawing.remove()
        drawn.set(part, { look, drawing: createLandDrawing(context, mesh) })
        hasChanged = true
      }
    }
    return hasChanged
  }
  function draw() {
    for (const { drawing } of drawn.values()) {
      drawing.draw()
    }
  }
  return { follow, draw }
}
