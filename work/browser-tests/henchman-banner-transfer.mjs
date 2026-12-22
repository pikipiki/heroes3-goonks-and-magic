import assert from 'node:assert/strict'
import path from 'node:path'

const commandPrefix = 'BANNER COMMAND '

function announceBannerCommands(prefix) {
  let observed
  window.addEventListener('goonk-state', () => {
    const native = window.Module?._vcmiMobileCommand
    if (!native || native === observed) return
    observed = function observeCommand(...values) {
      if (values[0] === 112) console.log(prefix + JSON.stringify(values))
      return native.apply(this, values)
    }
    window.Module._vcmiMobileCommand = observed
  })
}

function observeNewPages(browser, commands) {
  const openPage = browser.newPage.bind(browser)
  browser.newPage = async (options) => {
    const page = await openPage(options)
    await page.addInitScript(announceBannerCommands, commandPrefix)
    page.on('console', (message) => {
      if (message.text().startsWith(commandPrefix))
        commands.push(JSON.parse(message.text().slice(commandPrefix.length)))
    })
    return page
  }
}

async function pickBanner({ boot, sheet, state, command, wait }) {
  await boot({
    henchmanType: 'core:peasant',
    bannerInventory: true,
    artifactLanguage: 'fr',
    adventureSeed: 1,
  })
  const initial = await sheet()
  assert(initial.henchman.alive && initial.henchman.bannerStyle === -1)
  assert(initial.backpack.some((item) => item.slot === 19 && item.name))
  await command(62, 19)
  await wait(
    () =>
      goonkMobileState.heroWindow?.henchman?.canEquipHeldBanner &&
      goonkMobileState.heroWindow.picked,
  )
  return { initial, before: (await state()).heroWindow }
}

async function giveBanner(page, { wait, selectHeroTab, output }, before) {
  await selectHeroTab(page, 'henchman')
  const give = page.getByRole('button', {
    name: 'Donner la bannière portée',
    exact: true,
  })
  await give.waitFor()
  assert(await give.isEnabled())
  await give.scrollIntoViewIfNeeded()
  await page.screenshot({
    path: path.join(output, 'before-transfer.png'),
    animations: 'disabled',
    caret: 'hide',
  })
  await give.tap()
  await wait(
    ({ hero, revision }) => {
      const current = goonkMobileState.heroWindow
      return (
        current?.id === hero &&
        current.henchman?.revision > revision &&
        current.henchman.bannerStyle === 0 &&
        !current.picked
      )
    },
    { hero: before.id, revision: before.henchman.revision },
  )
  return give
}

async function captureEquippedBanner(page, give, output) {
  const equipped = page.getByText(/^Style équipé\s*:\s*Vitalité$/)
  await equipped.waitFor()
  await equipped.scrollIntoViewIfNeeded()
  const restore = page.getByRole('button', {
    name: 'Remettre dans le sac',
    exact: true,
  })
  assert(await restore.isEnabled())
  assert.equal(await give.count(), 0)
  await page.screenshot({
    path: path.join(output, 'after-native-ack.png'),
    animations: 'disabled',
    caret: 'hide',
  })
}

const occupied = (hero) => hero.backpack.filter((item) => item.name).length
const summary = (hero) => ({
  revision: hero.henchman.revision,
  style: hero.henchman.bannerStyle,
  picked: hero.picked?.name ?? null,
  occupiedBackpack: occupied(hero),
  canReturn: Boolean(hero.henchman.canReturnBanner),
})

export async function transferHeldBanner(context) {
  const { browser, currentPage, state, report, output } = context
  const commands = []
  observeNewPages(browser, commands)
  const { initial, before } = await pickBanner(context)
  const page = currentPage()
  const give = await giveBanner(page, context, before)
  const after = (await state()).heroWindow
  assert.equal(after.henchman.unit.key, before.henchman.unit.key)
  assert(after.henchman.alive)
  assert(after.henchman.canReturnBanner)
  assert.equal(occupied(after), occupied(initial) - 1)
  assert.deepEqual(commands, [
    [112, before.id, 6, -1, -1, before.henchman.revision],
  ])
  await captureEquippedBanner(page, give, output)
  report.scenarios.push(
    'held-banner-transferred-to-live-companion-through-real-hero-sheet',
  )
  report.banner = {
    command: commands[0],
    viewport: page.viewportSize(),
    language: 'fr',
    before: summary(before),
    after: summary(after),
  }
  await page.close()
}
