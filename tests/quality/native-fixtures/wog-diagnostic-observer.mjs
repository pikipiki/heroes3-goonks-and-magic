import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const { chromium } = createRequire(resolve('package.json'))('playwright-core')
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
        const entries = (await page.coverage.stopJSCoverage()).filter((entry) => {
          const text = entry.source?.trim()
          return text?.includes('wasmHeapBytes: window.Module') ||
            text?.includes('state.wogOptionsEditable') ||
            text?.includes('Number(input.dataset.wogOption)') ||
            text?.includes('window.goonkMobileState.wogOptions[choice] === 1') ||
            text?.includes("window.goonkSessionRecovery?.phase === 'done'")
        })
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
