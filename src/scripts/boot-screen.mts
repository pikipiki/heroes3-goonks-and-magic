import filesystem from 'node:fs'

const HOSTING_LOCALES = ['fr', 'en']
const HOSTING_MESSAGE_KEYS = [
  'hosting.startup.installExpired',
  'hosting.startup.installing',
  'hosting.startup.retriesExhausted',
  'hosting.startup.retry',
  'hosting.startup.secureContextRequired',
  'hosting.startup.workerRequired',
]

function hostingCatalogue(locale: string): string {
  const filename = new URL(`../src/i18n/${locale}.json`, import.meta.url)
  const catalogue: unknown = JSON.parse(
    filesystem.readFileSync(filename, 'utf8'),
  )
  if (typeof catalogue !== 'object' || catalogue === null) {
    throw new TypeError(
      `Invalid hosting message catalogue: ${filename.pathname}`,
    )
  }

  const messages: Record<string, string> = {}
  for (const messageKey of HOSTING_MESSAGE_KEYS) {
    const message: unknown = Reflect.get(catalogue, messageKey)
    if (typeof message !== 'string') {
      throw new TypeError(
        `Missing hosting message ${messageKey}: ${filename.pathname}`,
      )
    }

    messages[messageKey] = message
  }

  return JSON.stringify(messages)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

export function inlineBootScreen(html: string): string {
  return html
    .replace(/<body(\s[^>]*)?>/, '<body$1 data-goonk-boot>')
    .replace(
      '</head>',
      '<style id="goonk-boot-style">' +
        filesystem.readFileSync(
          new URL('../web/ui/tokens.css', import.meta.url),
          'utf8',
        ) +
        filesystem.readFileSync(
          new URL('../web/boot-screen.css', import.meta.url),
          'utf8',
        ) +
        '</style></head>',
    )
}

export function inlineHostingBootScreen(html: string): string {
  const catalogues = HOSTING_LOCALES.map((locale) => {
    const content = hostingCatalogue(locale)

    return `<meta name="goonk-hosting-messages-${locale}" content="${content}">`
  })
  const metadata = catalogues.join('')
  const booted = inlineBootScreen(html)

  return booted.replace('</head>', () => `${metadata}</head>`)
}
