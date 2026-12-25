import assert from 'node:assert/strict'
import { forEachBrowser, openEngineBridge } from './engine-bridge-fixture.mjs'

const words = {
  fr: {
    title: 'Salle de recrutement',
    all: 'Tout recruter',
    buy: 'Recruter ',
    names: ['Serpent de mer', 'Léviathan'],
    quantity: 'Quantité de recrutement',
    more: /^Augmenter/,
  },
  en: {
    title: 'Recruitment hall',
    all: 'Recruit all',
    buy: 'Recruit ',
    names: ['Sea Serpent', 'Leviathan'],
    quantity: 'Recruit quantity',
    more: /^Increase/,
  },
}
const switcher =
  '<script type="module">import{setLanguage}from"/web/i18n.mjs";addEventListener("goonk-state",event=>{if(event.detail.fixtureLanguage)setLanguage(event.detail.fixtureLanguage);});</script>'
const creature = {
  key: '',
  icon: '',
  level: 7,
  built: true,
  count: 5,
  attack: 29,
  defense: 20,
  damageMin: 30,
  damageMax: 55,
  health: 300,
  speed: 12,
}
const variants = [
  {
    ...creature,
    id: 150,
    name: 'Sea Serpent',
    rank: 0,
    cost: [0, 0, 0, 0, 0, 0, 2200],
  },
  {
    ...creature,
    id: 151,
    name: 'Leviathan',
    rank: 1,
    cost: [0, 0, 0, 0, 0, 0, 4000],
  },
]
const fort = (fixtureLanguage) => ({
  fixtureLanguage,
  mode: 'fort',
  turn: true,
  day: 1,
  resources: [30, 10, 30, 10, 10, 10, 19500, 0],
  armies: [],
  buildings: [],
  fortFamilies: [{ level: 7, count: 5, variants }],
  recruits: variants,
  fortRows: variants,
})

async function checkLabels(page, text) {
  const hall = page.getByRole('dialog')
  await hall
    .getByRole('heading', { name: text.title, exact: true, level: 2 })
    .waitFor()
  assert(
    await hall.getByRole('button', { name: text.all, exact: true }).isVisible(),
  )
  for (const [index, name] of text.names.entries()) {
    const form = hall.getByRole('button', {
      name: new RegExp('^' + name + ', '),
    })
    assert.equal(await form.getByText(name, { exact: true }).count(), 1)
    assert.equal(await form.getAttribute('aria-pressed'), String(index === 1))
  }
  const quantity = hall.getByRole('spinbutton', {
    name: text.quantity,
    exact: true,
  })
  const next = Math.min(
    Number(await quantity.getAttribute('max')),
    Number(await quantity.inputValue()) + 1,
  )
  await hall.getByRole('button', { name: text.more }).click()
  await hall
    .getByRole('button', { name: text.buy + next, exact: true })
    .waitFor()
  assert.equal(await quantity.inputValue(), String(next))
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ hasTouch: true })
  const bridge = await openEngineBridge(page, { markup: switcher })
  for (const language of ['fr', 'en', 'fr', 'en'])
    for (const size of [
      { width: 393, height: 852 },
      { width: 716, height: 320 },
    ]) {
      await page.setViewportSize(size)
      await bridge.replace(fort(language))
      await checkLabels(page, words[language])
      if (size.width === 393)
        await page.screenshot({
          path: '/tmp/recruitment-locale-' + name + '-' + language + '.png',
        })
    }
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'recruitment labels, creature names, live updates and repeated FR/EN switching in portrait/landscape',
  )
})
