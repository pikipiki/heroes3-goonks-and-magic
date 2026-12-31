import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  eventually,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import type { Browser, Locator, Page } from 'playwright'

import type { EngineBridge } from './engine-bridge-fixture.mjs'

interface Scene {
  readonly page: Page
  readonly bridge: EngineBridge
  readonly button: (name: string) => Locator
  readonly game: Locator
  readonly navigation: Locator
  readonly device: (detail: unknown) => Promise<void>
}

const deviceScript = `<script>
const natives=new Map();
const force=(target,key,value)=>{if(!natives.has(target))natives.set(target,new Map());const saved=natives.get(target);if(!saved.has(key))saved.set(key,Object.getOwnPropertyDescriptor(target,key));Object.defineProperty(target,key,{configurable:true,get:()=>value});};
addEventListener("device",({detail:{view={},visual={},announce}})=>{
 for(const [key,value] of Object.entries(view))force(window,key,value);
 for(const [key,value] of Object.entries(visual))force(visualViewport,key,value);
 (announce==="visual"?visualViewport:window).dispatchEvent(new Event(announce==="visual"?"resize":announce));
});
addEventListener("dynamic-units",({detail})=>{const probe=document.querySelector("body>div[aria-hidden=true]");for(const side of ["width","height"])probe.style.setProperty(side,detail?detail[side]:"0px");});
addEventListener("device-restored",()=>{
 for(const [target,saved] of natives)for(const [key,descriptor] of saved){if(descriptor)Object.defineProperty(target,key,descriptor);else delete target[key];}
 natives.clear();visualViewport.dispatchEvent(new Event("resize"));window.dispatchEvent(new Event("resize"));
});
</script>`
const mapState = {
  mode: 'map',
  turn: true,
  day: 1,
  week: 1,
  month: 1,
  resources: [20, 10, 20, 10, 10, 10, 15000, 0],
  heroName: 'Christian',
  heroMovement: 1500,
  heroMana: 10,
}
const battleState = {
  ...mapState,
  mode: 'battle',
  round: 1,
  canAct: true,
  activeStack: 1,
  activeUnit: {
    name: 'Winged Magog',
    count: 8,
    controlled: true,
    attack: 10,
    defense: 7,
    speed: 9,
    damageMin: 2,
    damageMax: 4,
  },
  battleUnits: [{ stackId: 1, name: 'Winged Magog', count: 8, x: 100, y: 200 }],
  battleCells: [],
}

async function openGame(browser: Browser): Promise<Scene> {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    storageState: savedLanguage('en'),
  })
  const bridge: EngineBridge = await openEngineBridge(page, {
    markup: deviceScript,
  })

  const button: (name: string) => Locator = (name) =>
    page.getByRole('button', { name, exact: true })

  return {
    page,
    bridge,
    button,
    game: page.getByRole('region', { name: 'Heroes Goonk touch interface' }),
    navigation: page.getByRole('navigation', { name: 'Game actions' }),
    device: (detail: unknown): Promise<void> => bridge.emit('device', detail),
  }
}

async function commandsDuring(
  bridge: EngineBridge,
  action: () => Promise<unknown>,
): Promise<ReturnType<EngineBridge['commands']>> {
  const before = bridge.commands().length
  await action()
  await bridge.settle()

  return bridge.commands().slice(before)
}

async function checkMissingDynamicUnits({
  bridge,
  game,
  device,
}: Pick<Scene, 'bridge' | 'game' | 'device'>): Promise<void> {
  await bridge.emit('dynamic-units')
  await device({ visual: { height: 700 }, announce: 'visual' })
  await eventually(
    () => visibleBox(game, 'Game viewport'),
    (box) => Math.round(box.height) === 700,
    'The visible height is enough without dynamic viewport units',
  )
  await bridge.emit('dynamic-units', { width: '100dvw', height: '100dvh' })
  await bridge.emit('device-restored')
}

async function checkToolbarBounds(scene: Scene): Promise<void> {
  const { bridge, game, navigation, device, button } = scene
  await device({ visual: { height: 720 }, announce: 'visual' })
  await eventually(
    () => visibleBox(game, 'Game viewport'),
    (box) => Math.round(box.height) === 720,
    'Visible toolbar bounds override a stale 844px CSS height',
  )
  const endTurn = button('End turn')
  const end = await visibleBox(endTurn, 'End turn')
  assert(end.bottom <= 720, 'Bottom action remains above browser toolbar')
  const turns = await commandsDuring(bridge, () => endTurn.tap())
  assert.equal(
    turns.filter(([code]) => code === 3).length,
    1,
    'Tap activates the displayed button exactly once',
  )
  await bridge.replace(battleState)
  await button('Change battle view').tap()
  const defend = navigation.getByRole('button', { name: /Defend/ })
  await defend.waitFor()
  await eventually(
    async () => {
      const actions = await navigation.getByRole('button').all()

      return Promise.all(actions.map((action) => action.boundingBox()))
    },
    (boxes) =>
      boxes.length > 1 &&
      boxes.every((box) => box && box.y >= 0 && box.y + box.height <= 720),
    'Every battle action fits above the toolbar',
  )
  const orders = await commandsDuring(bridge, () => defend.tap())

  assert.deepEqual(
    orders.map(([code]) => code).filter((code) => [12, 13].includes(code)),
    [13],
    'Defend never activates Wait underneath',
  )
  await bridge.replace(mapState)
  await bridge.emit('device-restored')
}

async function checkStaleRotation({
  page,
  game,
  device,
}: Pick<Scene, 'page' | 'game' | 'device'>): Promise<void> {
  const fills: (
    size: { width: number; height: number },
    message: string,
  ) => Promise<unknown> = (size, message) =>
    eventually(
      () => visibleBox(game, 'Game viewport'),
      (box) =>
        Math.abs(box.width - size.width) < 2 &&
        Math.abs(box.height - size.height) < 2,
      `${message} ${JSON.stringify(size)}`,
    )

  for (const size of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
    { width: 1280, height: 590 },
    { width: 590, height: 1280 },
  ]) {
    const landscape = size.width > size.height
    const view = {
      orientation: landscape ? 0 : 90,
      innerWidth: size.height,
      innerHeight: size.width,
    }
    await page.setViewportSize(size)
    await device({
      view,
      visual: { width: size.height, height: size.width, scale: 1 },
      announce: 'resize',
    })
    await fills(size, 'CSS viewport overrides stale physical orientation')
    await device({
      visual: { ...size, scale: landscape ? 0.46 : 2 },
      announce: 'orientationchange',
    })
    await fills(size, 'Auto-scale never leaves half the viewport black')
  }
}

async function checkArmySheet({
  page,
  bridge,
  navigation,
}: Pick<Scene, 'page' | 'bridge' | 'navigation'>): Promise<void> {
  await bridge.replace({
    ...mapState,
    mode: 'town',
    townName: 'Castle',
    armyTownId: 1,
    armies: [
      { id: 1, name: 'Garrison', slots: [] },
      { id: 2, name: 'Christian', needsLastStack: true, slots: [] },
    ],
  })
  await navigation.getByRole('button', { name: 'More actions' }).tap()
  await page.getByRole('menuitem', { name: 'Armies' }).tap()
  const armies = page.getByRole('dialog', { name: 'Organize armies' })
  const close = armies.getByRole('button', { name: 'Close' })
  await close.waitFor()
  assert.equal(await close.count(), 1, 'The army sheet has a single cross')
  await close.tap()
  await armies.waitFor({ state: 'hidden' })
}

async function checkReturns({
  page,
  bridge,
  navigation,
}: Pick<Scene, 'page' | 'bridge' | 'navigation'>): Promise<void> {
  await bridge.replace({
    ...mapState,
    mode: 'creature',
    creatureUnit: {
      id: 1,
      name: 'Sprite',
      count: 0,
      attack: 2,
      defense: 2,
      health: 3,
      speed: 9,
      damageMin: 1,
      damageMax: 3,
    },
  })
  const creature = page.getByRole('dialog', { name: 'Creature overview' })
  const back = creature.getByRole('button', { name: 'Close' })
  await back.waitFor()
  assert.equal(
    await navigation.getByRole('button').count(),
    0,
    'Creature detail owns its single Back',
  )
  await back.tap()
  await bridge.settle()
  const lastCommand = bridge.commands().at(-1)
  if (lastCommand === undefined) {
    throw new Error('Missing command')
  }

  assert.equal(lastCommand[0], 43)
  for (const [dialogKind, name] of [
    ['blacksmith', 'Blacksmith'],
    ['thieves-guild', 'Thieves’ Guild'],
  ] satisfies [string, string][]) {
    await bridge.replace({
      ...mapState,
      mode: 'dialog',
      dialogKind,
      blacksmith: {
        cost: 2500,
        unit: { name: 'Ballista' },
        alreadyOwned: true,
      },
      thievesGuild: { players: [], rows: [] },
    })
    const close = page
      .getByRole('dialog', { name })
      .getByRole('button', { name: 'Close' })
    await close.waitFor()
    assert.equal(await close.count(), 1, 'Single service cross')
  }
}

await forEachBrowser(async ({ name, browser }) => {
  const scene = await openGame(browser)
  await scene.bridge.replace(mapState)
  await checkToolbarBounds(scene)
  await checkMissingDynamicUnits(scene)
  await checkStaleRotation(scene)
  await scene.bridge.emit('device-restored')
  await scene.page.setViewportSize({ width: 390, height: 844 })
  await checkToolbarBounds(scene)
  await checkArmySheet(scene)
  await checkReturns(scene)
  assert.deepEqual(scene.bridge.errors, [])
  console.log(
    'PASS',
    name,
    'stale iPhone rotation/scale and unique return controls',
  )
})
