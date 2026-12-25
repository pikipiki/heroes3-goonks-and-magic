import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { launchForCapture } from './stable-capture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const dimensions = [
  { width: 320, height: 568 },
  { width: 1180, height: 820 },
]
const mimes = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
const names = {
  fr: {
    tree: 'Arbre de spécialisation',
    flying: /^Volante(?: |$)/,
    filter: 'Filtrer les capacités',
    all: 'Toutes les capacités',
    attack: 'Attaque',
    confirm: '✓ Attaquer',
    selected: 'Sélectionnée',
    close: 'Fermer',
    mastery: '0/6 compétences Maître',
    improve: 'Améliorer',
  },
  en: {
    tree: 'Specialization tree',
    flying: /^Flying(?: |$)/,
    filter: 'Filter abilities',
    all: 'All abilities',
    attack: 'Attack',
    confirm: '✓ Attack',
    selected: 'Selected',
    close: 'Close',
    mastery: '0/6 Master skills',
    improve: 'Improve',
  },
}
const skillNames = ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic']
const skills = skillNames.map((name, skillId) => ({
  id: skillId,
  name,
  rank: 1,
  selectable: true,
  description: 'One additional point',
}))
const setup = {
  mode: 'dialog',
  dialogKind: 'commander-level-up',
  rect: { x: 0, y: 0, w: 800, h: 600 },
  dialogPresentation: {
    title: 'Commander level up',
    unit: {
      name: 'Hierophant',
      attack: 12,
      defense: 10,
      damageMin: 5,
      damageMax: 7,
      health: 60,
      speed: 5,
    },
    choices: skills.map(({ name: label, id: skillId, description }) => ({
      label,
      description,
      selectable: true,
      selected: skillId === 4,
      rect: { x: 200 + skillId * 36, y: 430, w: 32, h: 32 },
    })),
    commanderTree: {
      level: 5,
      selectedSkill: 4,
      masterRank: 4,
      maxRank: 5,
      skills,
      abilities: [
        {
          id: 100,
          name: 'Flying',
          requires: [0, 4],
          description: 'Fly over terrain.',
        },
        {
          id: 101,
          name: 'Arcane Guard',
          requires: [1, 5],
          description: 'Reduce spell damage.',
        },
      ],
    },
  },
}
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')

function fixture(locale) {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <link rel="stylesheet" href="/web/mobile-upgrade.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs';
    setLanguage(${JSON.stringify(locale)});
    const model=${JSON.stringify(setup)};
    function publish() { dispatchEvent(new CustomEvent('goonk-state', {detail: structuredClone(model)})); }
    window.Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobilePointer(){},async _vcmiMobileCommand(opcode,index){
      if(opcode!==96)return;
      const response=await fetch('/engine',{method:'POST',body:JSON.stringify({opcode,index})});
      const reply=await response.json();
      model.dialogPresentation.commanderTree.selectedSkill=reply.index;
      for(const [slot,choice] of model.dialogPresentation.choices.entries())choice.selected=slot===reply.index;
      publish();
    }};
    window.addEventListener('goonk-mobile-mounted',publish,{once:true});
    await import('/web/mobile.mjs');
  </script>`
}

async function install(page, source, locale) {
  const errors = [],
    calls = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', (route) => {
    const request = new URL(route.request().url())
    if (request.origin !== origin) return route.abort()
    if (request.pathname === '/fixture')
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    if (request.pathname === '/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
      })
    if (request.pathname === '/engine') {
      const command = route.request().postDataJSON()
      calls.push(command)
      return route.fulfill({ json: { index: command.index } })
    }
    const file = resolve(source, '.' + decodeURIComponent(request.pathname))
    const mime = mimes[extname(file)]
    if (
      !mime ||
      !['web', 'mod'].some((folder) =>
        file.startsWith(resolve(source, folder) + sep),
      )
    )
      return route.abort()
    const servedFile = findBrowserModuleFile(
      source,
      decodeURIComponent(request.pathname.slice(1)),
    )

    return route.fulfill({ contentType: mime, path: servedFile })
  })
  await page.goto(origin + '/fixture?mobile=1')
  return { errors, calls }
}

async function capture(page) {
  await page.mouse.move(8, 100)
  let previous
  await expect
    .poll(async () => {
      const image = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      const stable = Boolean(previous?.equals(image))
      previous = image
      return stable
    })
    .toBe(true)
  return previous
}

async function observe(browser, viewport, locale, source) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const { errors, calls } = await install(page, source, locale)
    const labels = names[locale]
    const tree = page.getByRole('button', { name: labels.tree, exact: true })
    const filter = page.getByRole('combobox', {
      name: labels.filter,
      exact: true,
    })
    await tree.press('Enter')
    await expect(filter).toHaveText(labels.all)
    await expect(
      page.getByRole('button', { name: labels.flying }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: /Arcane Guard/ }),
    ).toBeVisible()
    const all = await capture(page)
    await filter.press('Enter')
    await page.getByRole('option', { name: labels.attack, exact: true }).click()
    await expect(
      page.getByRole('button', { name: labels.flying }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: /Arcane Guard/ }),
    ).toHaveCount(0)
    assert.deepEqual(calls, [])
    const leaveTree = page.getByRole('button', {
      name: labels.close,
      exact: true,
    })
    await expect(leaveTree).toBeVisible()
    await leaveTree.press('Enter')
    await expect(filter).toHaveCount(0)
    await tree.press('Enter')
    await expect(filter).toHaveText(labels.attack)
    const filtered = await capture(page)
    await page
      .getByRole('button', { name: labels.mastery, exact: true })
      .press('Enter')
    await page
      .getByRole('button', { name: labels.improve, exact: true })
      .first()
      .press('Enter')
    await expect.poll(() => calls).toEqual([{ opcode: 96, index: 0 }])
    await expect(
      page.getByRole('button', { name: labels.selected, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(
      page.getByRole('button', { name: labels.confirm, exact: true }),
    ).toBeEnabled()
    const choice = await capture(page)
    assert.deepEqual(errors, [])
    return { all, filtered, choice }
  } finally {
    await page.close()
  }
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(names)) {
      for (const viewport of dimensions) {
        const expected = await observe(browser, viewport, locale, reference)
        const actual = await observe(browser, viewport, locale, workspace)
        for (const [state, pixels] of Object.entries(actual)) {
          const label = `${state}-${engine}-${locale}-${viewport.width}`
          await writeFile(
            join(output, `${label}-expected.png`),
            expected[state],
          )
          await writeFile(join(output, `${label}-actual.png`), pixels)
          const { changedPixels } = compareStorybookPixels(
            expected[state],
            pixels,
          )
          evidence.push({
            label,
            state,
            engine,
            locale,
            viewport,
            changedPixels,
            expectedSha256: sha(expected[state]),
            actualSha256: sha(pixels),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}
await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
assert.equal(evidence.length, 24)
assert.deepEqual(
  evidence.filter((pair) => pair.changedPixels !== 0),
  [],
)
