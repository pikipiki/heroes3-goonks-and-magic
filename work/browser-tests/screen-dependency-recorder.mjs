import { writeFileSync } from 'node:fs'

export async function recordScreenDependencies(page) {
  const directory = process.env.UI_DEPENDENCY_DIR
  if (!directory) return null
  const files = new Set()
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame())
      files.clear()
    const { pathname } = new URL(request.url())
    const marker = pathname.indexOf('/web/')
    if (marker >= 0) files.add(pathname.slice(marker + 1))
  })
  await page.addInitScript(() => {
    const tokens = new Set()
    const note = (element) => {
      tokens.add('tag:' + element.localName)
      if (element.id) tokens.add('id:' + element.id)
      for (const name of element.classList) tokens.add('class:' + name)
      for (const { name } of element.attributes) tokens.add('attr:' + name)
    }
    const walk = (root) => {
      if (root.nodeType !== 1) return
      note(root)
      for (const element of root.querySelectorAll('*')) note(element)
    }
    Object.defineProperty(window, '__goonkDependencyTokens', {
      value: () => {
        walk(document.documentElement)
        return [...tokens]
      },
    })
    new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'attributes') note(record.target)
        for (const node of record.addedNodes) walk(node)
      }
    }).observe(document, { subtree: true, childList: true, attributes: true })
  })
  return {
    async write(image) {
      const tokens = await page.evaluate(() => window.__goonkDependencyTokens())
      const name = image
        .split('/')
        .pop()
        .replace(/\.png$/, '')
      writeFileSync(
        `${directory}/deps-${name}.json`,
        JSON.stringify({ files: [...files].sort(), tokens: tokens.sort() }),
      )
    },
  }
}
