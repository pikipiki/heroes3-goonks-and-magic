import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const packageEntry = resolve('tests/quality/node_modules/playwright/index.mjs')
const { chromium } = await import(pathToFileURL(packageEntry).href)
const launch = chromium.launch.bind(chromium)
let captures = 0

chromium.launch = async (...options) => {
  const browser = await launch(...options)
  const open = browser.newPage.bind(browser)
  browser.newPage = async (...pageOptions) => {
    const page = await open(...pageOptions)
    await page.coverage.startJSCoverage({
      reportAnonymousScripts: true,
      resetOnNavigation: false,
    })
    const close = page.close.bind(page)
    page.close = async (...closeOptions) => {
      try {
        const entries = (await page.coverage.stopJSCoverage())
          .filter((entry) => entry.source?.includes('document.fonts.ready'))
        if (entries.length) {
          const filename = resolve(process.env.CAPTURE_BROWSER_AST, `chromium-${process.pid}-${captures++}.json`)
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
