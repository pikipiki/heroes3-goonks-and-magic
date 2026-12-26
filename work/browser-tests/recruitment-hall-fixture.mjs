import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { eventually } from './engine-bridge-fixture.mjs'

const content = path.resolve(
  import.meta.dirname,
  '../../mod/goonk/Content/config',
)
const read = (name) =>
  JSON.parse(readFileSync(path.join(content, name), 'utf8'))
const creatures = read('creatures.json')
const roster = read('faction.json').goonk.town.creatures
let nextId = 0

export const families = roster.map((keys, level) => ({
  level,
  count: 12,
  variants: keys.map((key, rank) => {
    const creature = creatures[key]
    const unit = {
      id: nextId,
      level,
      rank,
      count: 12,
      built: rank < 2,
      requiredBuilding: '{Final sanctuary}',
      key: '',
      icon: '',
      name: creature.name.singular,
      cost: [0, 0, 0, 0, 0, 0, rank < 2 ? 90 : 300, 0],
      attack: creature.attack,
      defense: creature.defense,
      health: creature.hitPoints,
      speed: creature.speed,
      damageMin: creature.damage.min,
      damageMax: creature.damage.max,
    }
    nextId += 1
    return unit
  }),
}))
export const units = families.flatMap((family) => family.variants)
export const hallState = {
  mode: 'fort',
  dialogTitle: 'Town creatures',
  day: 1,
  turn: true,
  resources: [50, 50, 50, 50, 50, 50, 118300, 50],
  armies: [],
  buildings: [],
  fortRows: [],
  previewUnits: [],
  fortFamilies: families,
}
export const right = (box) => box.x + box.width
export const bottom = (box) => box.y + box.height

export const mapFamilies = (change) =>
  families.map((family) => ({
    ...family,
    variants: family.variants.map((unit) => ({ ...unit, ...change(unit) })),
  }))

export function hallControls(page) {
  const sheet = page.getByRole('dialog', { name: 'Creature overview' })
  const list = sheet.getByLabel('Creature evolution families')
  const detail = sheet.getByRole('region', {
    name: 'Selected creature recruitment',
  })
  const action = (name) => detail.getByRole('button', { name })
  return {
    sheet,
    list,
    detail,
    action,
    tiers: list.getByRole('heading', { level: 3 }),
    forms: list.getByRole('button'),
    form: (unit) =>
      list
        .getByRole('button', { name: unit.name })
        .filter({ has: page.getByText(unit.name, { exact: true }) }),
    buy: action(/^(Recruit \d+|Recruiting|Dwelling required)/),
    quantity: detail.getByRole('spinbutton', { name: 'Recruit quantity' }),
    title: detail.getByRole('heading', { level: 3 }),
    close: sheet
      .getByRole('button', { name: 'Close' })
      .filter({ visible: true }),
  }
}

export async function statBoxes(detail) {
  const terms = await detail.getByRole('term').all()
  const values = await detail.getByRole('definition').all()
  assert.equal(values.length, 5)
  return Promise.all([...terms, ...values].map((part) => part.boundingBox()))
}

export async function tileColour(tile) {
  const { data, info } = await sharp(await tile.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const row = Math.floor(info.height * 0.45)
  const start = (row * info.width + Math.floor(info.width / 2)) * info.channels
  return [...data.subarray(start, start + 3)]
}

export const expectColour = (tile, expected, message) =>
  eventually(
    () => tileColour(tile),
    (colour) =>
      expected.every(
        (value, index) =>
          value > 0 || colour[expected.findIndex(Boolean)] - colour[index] > 80,
      ),
    message,
  )

export async function steadyBox(bridge, locator) {
  let previous = await locator.boundingBox()
  return eventually(
    async () => {
      await bridge.settle()
      const current = await locator.boundingBox()
      const same = JSON.stringify(current) === JSON.stringify(previous)
      previous = current
      return same ? current : null
    },
    Boolean,
    'The hall comes to rest',
  )
}

export async function scrollTiers({ page, bridge, list, tiers }, distance) {
  const frame = await list.boundingBox()
  await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2)
  await page.mouse.wheel(0, distance)
  await steadyBox(bridge, tiers.first())
}

export const sceneMarkup = `<script>
window.addEventListener('goonk-state',({detail})=>{
 if(!detail.sceneFill)return;
 const paint=(canvas,fill)=>{const context=canvas.getContext('2d');context.fillStyle=fill;context.fillRect(0,0,canvas.width,canvas.height);};
 paint(document.querySelector('#canvas'),detail.sceneFill);
 if(window.goonkPortraitAtlas)return;
 window.goonkPortraitAtlas=Object.assign(document.createElement('canvas'),{width:768,height:480});
 paint(window.goonkPortraitAtlas,'rgb(0,200,0)');
 window.goonkPortraitIds=new Map(detail.previewUnits.map((unit,index)=>[unit.id,index]));
});
</script>`
