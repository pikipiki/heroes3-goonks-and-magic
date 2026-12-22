import assert from 'node:assert/strict'
import {
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  untilAccepted,
} from './page-bridge-fixture.mjs'

const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 280 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
]
const markup = `<script>addEventListener("inspect",()=>{const {x,right,width,height}=document.querySelector('[data-setting=income-0] [data-setup-choice][value="70"]').closest("label").getBoundingClientRect();reportPageCall("target",[{x,right,width,height}]);});</script>`
const factions = [
  { id: 0, key: 'core:castle', name: 'Castle' },
  { id: 9, key: 'goonk:goonk', name: 'Goonk' },
]
const income = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'Income review',
  difficulty: 1,
  selectedFaction: 9,
  allowRandomFaction: false,
  factions,
  maps: [
    {
      index: 0,
      name: 'Income review',
      width: 36,
      height: 36,
      players: 2,
      castleChoice: true,
    },
  ],
}

function lobbyState(incomePercent, patch = {}) {
  const player = { color: 0, name: 'Alexandre le Conquérant', faction: 9 }
  const computer = { color: 1, name: 'Ordinateur', faction: 0 }
  return {
    ...income,
    players: [
      { ...player, factions, incomePercent },
      { ...computer, factions, incomePercent: 85 },
    ],
    ...patch,
  }
}

async function checkChoice({ page, bridge, group, mouse }, size) {
  const choice = group.getByRole('radio', { name: /^70/ })
  const target = group.getByText(/^70/)
  await choice.waitFor()
  await target.scrollIntoViewIfNeeded()
  await bridge.emit('inspect')
  const [box] = bridge.reported('target').at(-1)
  assert(box.width >= 48 && box.height >= 48, JSON.stringify(box))
  assert(box.x >= 0 && box.right <= size.width + 1, JSON.stringify(box))
  assert.equal(bridge.commands(1210).length, 0)
  await (mouse ? target.click() : target.tap())
  await bridge.settle()
  const sent = bridge.commands(1210)
  assert.equal(sent.length, 1, 'One command per gesture')
  assert.deepEqual(sent[0].slice(0, 3), [1210, 0, 70])
  await bridge.state(lobbyState(70))
  await untilAccepted(
    () => choice.isChecked(),
    Boolean,
    'The acknowledged income is selected',
  )
  await bridge.state(lobbyState(70, { lobbyReady: false }))
  await untilAccepted(
    () => choice.isDisabled(),
    Boolean,
    'The choice waits for the lobby',
  )
  await bridge.state(lobbyState(50))
  await untilAccepted(
    () => group.getByRole('radio', { name: /^50/ }).isChecked(),
    Boolean,
    'A remote change is shown',
  )
  await bridge.state(lobbyState(50, { players: [] }))
  await group.waitFor({ state: 'detached' })
  await page
    .getByText('Alexandre le Conquérant')
    .first()
    .waitFor({ state: 'detached' })
}

await inEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const size of sizes) {
      const mouse = size.width === 1440
      const page = await browser.newPage({
        viewport: size,
        hasTouch: !mouse,
        reducedMotion: 'reduce',
        storageState: playerLanguage(language),
      })
      const bridge = await openPageBridge(page, { markup })
      await bridge.state(lobbyState(100))
      const title =
        language === 'fr' ? /Revenus de Alexandre/ : /Income for Alexandre/
      const group = page.getByRole('radiogroup', { name: title })
      await checkChoice({ page, bridge, group, mouse }, size)
      assert.deepEqual(bridge.errors, [])
      await page.close()
    }
  console.log('PASS', name, 'lobby income, 10 language and viewport cases')
})
