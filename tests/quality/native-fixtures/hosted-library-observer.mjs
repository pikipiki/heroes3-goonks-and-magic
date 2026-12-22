import { readFileSync } from 'node:fs'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const { chromium } = createRequire(resolve('package.json'))('playwright-core')
const launch = chromium.launch.bind(chromium)
let captures = 0
let opened = 0
const comparator = readFileSync(
  resolve('tests/quality/compare-hosted-library.mjs'),
  'utf8',
)

chromium.launch = async (...options) => {
  const browser = await launch(...options)
  const open = browser.newPage.bind(browser)
  browser.newPage = async (...pageOptions) => {
    const page = await open(...pageOptions)
    opened += 1
    if (opened === Number(process.env.COMPARATOR_FIXTURE_ERROR_PAGE)) {
      await page.addInitScript(() => {
        window.addEventListener(
          'load',
          () => {
            throw new Error('Deliberate fixture page error')
          },
          { once: true },
        )
      })
    }
    await page.coverage.startJSCoverage({
      reportAnonymousScripts: true,
      resetOnNavigation: false,
    })
    const close = page.close.bind(page)
    page.close = async (...closeOptions) => {
      try {
        const entries = (await page.coverage.stopJSCoverage()).filter(
          (entry) => {
            const text = entry.source?.trim()
            return (
              text?.includes('heroes-goonk.language') ||
              text?.includes('heroes-goonk.hosted-seat') ||
              (text?.length > 20 && comparator.includes(text))
            )
          },
        )
        if (entries.length) {
          const filename = resolve(
            process.env.CAPTURE_BROWSER_AST,
            `chromium-${process.pid}-${captures++}.json`,
          )
          writeFileSync(filename, JSON.stringify(entries))
        }
      } finally {
        await close(...closeOptions)
      }
    }
    return page
  }
  return browser
}
