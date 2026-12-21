import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const { chromium } = createRequire(resolve('package.json'))('playwright-core')
const launch = chromium.launch.bind(chromium)
let captures = 0

chromium.launch = async (...options) => {
  const browser = await launch(...options)
  const open = browser.newPage.bind(browser)
  const close = browser.close.bind(browser)
  const pages = []
  browser.newPage = async (...pageOptions) => {
    const page = await open(...pageOptions)
    pages.push(page)
    await page.coverage.startJSCoverage({
      reportAnonymousScripts: true,
      resetOnNavigation: false,
    })
    if (process.env.WOG_CONTRACT_CRASH === '1') {
      const session = await page.context().newCDPSession(page)
      const goto = page.goto.bind(page)
      page.goto = async (...argumentsList) => {
        await session.send('Page.crash').catch(() => undefined)
        return goto(...argumentsList)
      }
    }
    return page
  }
  browser.close = async (...options) => {
    try {
      if (process.env.WOG_CONTRACT_CRASH !== '1') {
        for (const page of pages) {
          if (page.isClosed()) continue
          const entries = (await page.coverage.stopJSCoverage()).filter((entry) => {
            const source = entry.source?.trim()
            return source?.includes('wasmHeapBytes: window.Module') ||
              source?.includes('state.wogOptionsEditable') ||
              source?.includes('Number(input.dataset.wogOption)') ||
              source?.includes('window.goonkMobileState.wogOptions[choice] === 1') ||
              source?.includes("window.goonkSessionRecovery?.phase === 'done'")
          })
          if (entries.length) {
            const filename = resolve(process.env.CAPTURE_BROWSER_AST, `chromium-${process.pid}-${captures++}.json`)
            writeFileSync(filename, JSON.stringify(entries))
          }
        }
      }
    } finally {
      await close(...options)
    }
  }
  return browser
}
