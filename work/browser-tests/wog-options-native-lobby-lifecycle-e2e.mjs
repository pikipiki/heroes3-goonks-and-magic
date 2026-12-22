import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { chromium } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const origin = process.env.GOONK_TEST_ORIGIN
const output = process.env.REVIEW_OUTPUT
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
})
const failures = []
const report = { engine: process.env.EXPECTED_ENGINE_SHA, cycles: [] }
page.on('pageerror', (error) => failures.push(error.message))
try {
  await silenceTestAudio(page)
  await page.addInitScript(() =>
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true'),
  )
  const manifest = await (
    await page.request.get(`${origin}/engine-build.json`)
  ).json()
  assert.equal(manifest.sha256, report.engine)
  await page.goto(`${origin}/game.html?mobile=1`, {
    waitUntil: 'domcontentloaded',
  })
  const enter = page.getByRole('button', {
    name: /^(?:Nouvelle aventure|New adventure)$/i,
  })
  const summary = page.getByRole('button', { name: 'Options WoG', exact: true })
  await expect(enter).toBeEnabled({ timeout: 240_000 })
  for (const locale of ['initial', 'reopened']) {
    await enter.click()
    await expect(summary).toHaveAttribute('aria-expanded', 'false', {
      timeout: 45_000,
    })
    await summary.click()
    const group = page.getByRole('group', {
      name: /^(?:Commandants|Commanders)$/,
    })
    const choices = group.getByRole('radio')
    await expect(choices).toHaveCount(3)
    const target = group.getByRole('radio', {
      name: locale === 'initial' ? /^(?:Oui|On)$/ : /^(?:Non|Off)$/,
    })
    await expect(target).toBeEnabled()
    await target.check()
    await expect(target).toBeEnabled({ timeout: 15_000 })
    await expect(target).toBeChecked()
    await expect(
      page
        .getByRole('status')
        .filter({ hasText: /^(?:Options à jour\.|Options up to date\.)$/ }),
    ).toBeVisible()
    await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: join(output, `${locale}.png`),
    })
    const exit = page
      .getByRole('button', { name: /^(?:←\s*)?(?:Back|Retour|Close|Fermer)$/i })
      .filter({ visible: true })
    await expect(exit).toHaveCount(1)
    await exit.click()
    await expect(summary).toHaveCount(0)
    await expect(enter).toBeVisible()
    report.cycles.push({
      locale,
      applied: true,
      optionRemoved: true,
      nextMenuVisible: true,
    })
  }
  assert.deepEqual(failures, [])
  report.passed = true
} finally {
  await writeFile(
    join(output, 'wog-native-lobby.json'),
    JSON.stringify({ ...report, failures }, null, 2) + '\n',
  )
  await browser.close()
}
