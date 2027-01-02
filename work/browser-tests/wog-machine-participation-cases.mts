import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import { selectHeroTab } from './native-ui-actions.mjs'

import type { Page, ViewportSize } from 'playwright-core'
import type {
  ToggleMachine,
  MachineScreen,
  MachineSetup,
  MachineFrame,
  MachineScenario,
} from './wog-machine-participation-cases.types.mts'

declare const goonkMobileState: MachineFrame

async function waitForMachineLayout(
  browserPage: Page,
  viewport: ViewportSize,
): Promise<void> {
  await browserPage.waitForFunction(
    ([width, height]) => {
      const grid = document.querySelector(
        '.hero-equipment-page[data-inventory="war-machines"] .hero-equipment-grid',
      )

      return (
        innerWidth === width &&
        innerHeight === height &&
        grid !== null &&
        grid.clientWidth > 0 &&
        grid.scrollWidth <= grid.clientWidth + 1
      )
    },
    [viewport.width, viewport.height],
  )
  await browserPage.waitForFunction(() => {
    const images = [...document.querySelectorAll('.war-machine-card__image')]

    return (
      images.length === 4 &&
      images.every((canvas) => {
        if (!(canvas instanceof HTMLCanvasElement)) {
          throw new Error('Missing machine canvas')
        }

        const context = canvas.getContext('2d')
        if (context === null) {
          throw new Error('Missing machine canvas context')
        }

        const pixels = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        ).data

        return pixels.some((channel, index) => index % 4 === 3 && channel !== 0)
      })
    )
  })
}

async function assertMachineLayout(
  browserPage: Page,
  orientation: string,
  viewport: ViewportSize,
): Promise<void> {
  const targets = await browserPage
    .locator('.war-machine-card')
    .evaluateAll((cards) =>
      cards.map((card) => {
        const action = card.querySelector('[data-war-machine]')
        if (action === null) {
          throw new Error('Missing machine control')
        }

        const button = action.getBoundingClientRect()
        const label = action.querySelector('.ui-button-label')
        const indicator = card.querySelector('.war-machine-card__status')
        if (indicator === null) {
          throw new Error('Missing machine status')
        }

        const status = indicator.getBoundingClientRect()

        return {
          height: button.height,
          gap: button.top - status.bottom,
          weight: getComputedStyle(label ?? action).fontWeight,
        }
      }),
    )
  assert.equal(targets.length, 4)
  assert.ok(
    targets.every(
      ({ height, gap, weight }) =>
        height >= 48 && gap >= 10 && weight === '400',
    ),
    `Unreadable controls in ${orientation}: ${JSON.stringify(targets)}`,
  )
  const sectionLabelFits = await browserPage
    .locator(
      '.hero-equipment-page .ui-hero-navigation .MuiSelect-select:visible',
    )
    .evaluate(
      (label) =>
        label.scrollWidth <= label.clientWidth + 1 &&
        label.scrollHeight <= label.clientHeight + 1,
    )
  assert.ok(sectionLabelFits, `Clipped section selector in ${orientation}`)

  if (viewport.width < viewport.height) {
    const identity = await browserPage
      .locator('.hero-equipment-page .hero-card-head:visible')
      .evaluate((header) => {
        const { top, bottom } = header.getBoundingClientRect()
        const title = header.querySelector('h2')
        if (title === null) {
          throw new Error('Missing hero title')
        }

        const titleTop = title.getBoundingClientRect().top
        const vitals = header.querySelector('.hero-vitals')
        if (vitals === null) {
          throw new Error('Missing hero vitals')
        }

        const vitalsBottom = vitals.getBoundingClientRect().bottom

        return {
          top,
          bottom,
          title: titleTop,
          vitals: vitalsBottom,
        }
      })
    assert.ok(
      identity.title >= identity.top && identity.vitals <= identity.bottom,
      `Clipped hero identity in ${orientation}: ${JSON.stringify(identity)}`,
    )
  }
}

async function reviewMachineLayout(browserPage: Page): Promise<void> {
  const screens: MachineScreen[] = [
    ['portrait', { width: 390, height: 844 }],
    ['landscape', { width: 844, height: 390 }],
    ['compact-portrait', { width: 320, height: 568 }],
    ['compact-landscape', { width: 667, height: 320 }],
  ]
  for (const [orientation, viewport] of screens) {
    await browserPage.setViewportSize(viewport)
    await browserPage.locator('[data-war-machine="6"]').waitFor()
    if (process.env.MACHINE_LAYOUT_CHECK) {
      await waitForMachineLayout(browserPage, viewport)
      await assertMachineLayout(browserPage, orientation, viewport)
    }

    await browserPage.screenshot({
      path: `${process.env.MACHINE_LAYOUT_REVIEW}-${orientation}.png`,
    })
  }
}

export async function testMachineParticipation({
  boot,
  sheet,
  state,
  approachEnemy,
  command,
  wait,
  page,
  save,
  report,
}: MachineScenario): Promise<void> {
  const options: MachineSetup = {
    enabled: false,
    artifactLanguage: process.env.MACHINE_LAYOUT_LANGUAGE || 'en',
    adventureFixture: 'machine-participation',
    adventureChoices: [
      [34, 0],
      [36, 1],
    ],
    enemyType: 'core:archer',
    enemyCount: 65,
  }
  await boot(options)
  let hero = await sheet()
  assert.deepEqual(
    hero.warMachines.map((machine) => machine.artifact).sort(),
    [3, 4, 5, 6],
  )
  await selectHeroTab(page(), 'war-machines')
  if (process.env.MACHINE_LAYOUT_REVIEW) await reviewMachineLayout(page())

  const setMachine: ToggleMachine = async (artifact, active) => {
    const control = page().locator(`[data-war-machine="${artifact}"]`)
    await control.scrollIntoViewIfNeeded()
    await control.tap()
    await wait(
      ([machineId, expected]) =>
        goonkMobileState.heroWindow?.warMachines?.find(
          (machine) => machine.artifact === machineId,
        )?.active === expected,
      [artifact, active],
    )
  }

  await setMachine(3, false)
  await setMachine(4, false)
  await setMachine(6, false)
  await setMachine(6, true)
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')
  const bytes = await save()
  await page().close()

  await boot({ save: [...bytes] })
  hero = await sheet()
  assert.deepEqual(
    hero.warMachines.map(({ artifact, active }) => [artifact, active]),
    [
      [4, false],
      [6, true],
      [5, true],
      [3, false],
    ],
  )
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() => goonkMobileState.battleUnits?.some((unit) => unit.enemy))
  const units = (await state()).battleUnits
    .filter((unit) => !unit.enemy)
    .map((unit) => unit.key)
  assert(!units.includes('core:catapult'))
  assert(!units.includes('core:ballista'))
  assert(units.includes('core:firstAidTent'))
  assert(units.includes('core:ammoCart'))
  report.scenarios.push({
    savedReserve: ['catapult', 'ballista'],
    fieldUnits: units,
  })
  await page().close()
}
