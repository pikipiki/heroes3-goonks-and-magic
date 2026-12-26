import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  eventually,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import { stateFor } from './material-screen-cases.mjs'

const definitions = JSON.parse(
  await readFile('mod/goonk/Content/config/creatures.json', 'utf8'),
)
const units = ['adibouRoyal', 'paingpaingExalted', 'maillemailleSolar'].map(
  (key, id) => {
    const creature = definitions[key]
    return {
      key: `goonk:${key}`,
      id,
      name: creature.name.singular,
      attack: creature.attack,
      defense: creature.defense,
      damageMin: creature.damage.min,
      damageMax: creature.damage.max,
      health: creature.hitPoints,
      speed: creature.speed,
      aiValue: creature.aiValue,
      fightValue: creature.fightValue,
      shots: creature.shots || 0,
      abilities: [creature.description],
    }
  },
)
const candidate = { ...units[0], count: 4 }
const roster = [
  { ...units[1], count: 79, slot: 0 },
  ...Array.from({ length: 6 }, (_, index) => ({
    ...units[2],
    id: units[2].id + index + 1000,
    slot: index + 1,
    count: 1000,
  })),
]
const markup = `<link rel="stylesheet" href="/web/hero-exchange.css"><script type="module">
addEventListener("advise",async({detail:{candidate,roster,language}})=>{
 const {adviseCreatureExchange}=await import("/web/creature-exchange-advisor.mjs"),{openCreatureAdviceDialog}=await import("/web/creature-advice-dialog.mjs");
 const advice=adviseCreatureExchange(candidate,roster,language);
 openCreatureAdviceDialog({container:document.querySelector("#mobile-app"),unit:candidate,advice,fr:language==="fr",belowTop:true});
 reportEngineCall("advice",[advice]);
});
addEventListener("inspect",()=>{const body=document.querySelector(".exchange-advice-dialog__body"),{right,bottom}=body.getBoundingClientRect();reportEngineCall("body",[{right,bottom,hidden:body.scrollHeight-body.clientHeight,top:body.scrollTop}]);});
</script>`

function checkAdvice(advice) {
  assert.equal(advice.verdict, 'not-recommended')
  assert.equal(advice.targetUnit.key, 'goonk:paingpaingExalted')
  assert(advice.candidateScore < advice.targetScore)
  const rows = Object.fromEntries(
    advice.comparison.map((row) => [row.key, row]),
  )
  assert.equal(rows.attacks.targetDisplay, '3')
  assert.equal(rows.magicDamage.candidateDisplay, '50')
}

async function bodyOf(bridge) {
  await bridge.emit('inspect')
  return bridge.recorded('body').at(-1)[0]
}

async function checkDialog({ page, bridge, kingdom }, language, size) {
  await page.setViewportSize(size)
  const seen = bridge.recorded('advice').length
  await bridge.emit('advise', { candidate, roster, language })
  await eventually(
    () => bridge.recorded('advice').length,
    (count) => count === seen + 1,
    'One advice per request',
  )
  checkAdvice(bridge.recorded('advice').at(-1)[0])
  const dialog = page.getByRole('dialog')
  const crosses = dialog.getByRole('button', { name: /^(Fermer|Close)$/ })
  const close = crosses.last()
  await close.waitFor()
  await expect(close).toBeFocused()
  const bounds = await visibleBox(dialog, 'Advice')
  const chrome = await visibleBox(kingdom, 'Kingdom resources')
  assert(bounds.y >= chrome.bottom - 1, 'Advice preserves kingdom chrome')
  const body = await bodyOf(bridge)
  assert(body.hidden > 0, 'Long comparison scrolls vertically')
  if (size.width > size.height) {
    const title = await visibleBox(
      dialog.getByRole('heading').first(),
      'Advice title',
    )
    const cross = await visibleBox(crosses.first(), 'Close')
    assert(
      title.x >= body.right - 1 && cross.x >= body.right - 1,
      `Title and close stay in right rail ${JSON.stringify({ title, cross, body })}`,
    )
  }
  await page.mouse.move(bounds.x + 40, body.bottom - 20)
  await page.mouse.wheel(0, 10000)
  await eventually(
    () => bodyOf(bridge),
    ({ top, hidden }) => top >= hidden - 2,
    'The end of the comparison is reachable',
  )
  if (size.width > size.height) {
    await close.press('Escape')
  } else {
    await close.tap()
  }
  await dialog.waitFor({ state: 'detached' })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page, { markup })
    await bridge.replace(stateFor(['map', { mode: 'map' }]))
    const kingdom = page.getByRole('list', {
      name: /^(Ressources du royaume|Kingdom resources)$/,
      includeHidden: true,
    })
    for (const size of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 568, height: 280 },
    ])
      await checkDialog({ page, bridge, kingdom }, language, size)
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
  console.log(
    'PASS',
    name,
    'bilingual creature comparison in both orientations',
  )
})
