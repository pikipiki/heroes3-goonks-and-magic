import { paintBattleFloor } from '/web/battle-floor.mjs'

function countPixels(context, [left, top, width, height], matches) {
  const { data } = context.getImageData(left, top, width, height)
  let count = 0
  for (let index = 0; index < data.length; index += 4)
    if (matches(data[index], data[index + 1], data[index + 2])) count += 1
  return count
}

window.addEventListener('paint-floor', () => {
  const surface = document.createElement('canvas')
  surface.width = 800
  surface.height = 555
  const context = surface.getContext('2d')
  context.fillStyle = 'rgb(20,30,40)'
  context.fillRect(0, 0, 800, 555)
  context.fillStyle = 'rgb(20,50,220)'
  context.fillRect(280, 210, 40, 90)
  const actor = { stackId: 1, x: 102, y: 112, enemy: false, occupied: [18] }
  const battleCells = [
    { hex: 54, x: 300, y: 280, reachable: true },
    { hex: 55, x: 420, y: 280, reachable: true },
  ]
  const state = { mode: 'battle', round: 1, canAct: true, activeStack: 1 }
  const layout = { x: 0, y: 0, w: 800, h: 555, dx: 0, dy: 0, scale: 1 }
  const place = { x: 280, y: 210, w: 40, h: 90, renderX: 300, renderY: 280 }
  paintBattleFloor(
    context,
    { ...state, battleUnits: [actor], battleCells },
    layout,
    [{ stackId: 9, ...place }],
  )
  const changed = countPixels(
    context,
    [280, 210, 40, 90],
    (red, green, blue) => red !== 20 || green !== 50 || blue !== 220,
  )
  const gold = countPixels(
    context,
    [380, 245, 80, 75],
    (red, green, blue) => red > 200 && green > 160 && blue < 180,
  )
  window.reportEngineCall('floor', [{ changed, gold }])
})
