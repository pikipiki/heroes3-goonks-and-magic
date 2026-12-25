import crypto from 'node:crypto'

export type Environment = Readonly<Record<string, string | undefined>>

const digest = (bytes: string | Uint8Array): string =>
  'sha256-' + crypto.createHash('sha256').update(bytes).digest('base64')

export function bundledScriptSources(
  rootScripts: readonly string[],
  env: Environment,
): string[] {
  const netlifyHost = 'heroes3-goonks-and-magic.netlify.app'
  const bases = [
    `https://${netlifyHost}`,
    'https://pikipiki.github.io/heroes3-goonks-and-magic',
  ]
  const testOrigin = env['GOONK_TEST_ORIGIN']
  if (testOrigin) bases.push(new URL(testOrigin).origin)

  if (env['NETLIFY'] === 'true' && env['CONTEXT'] === 'deploy-preview') {
    const reviewId = env['REVIEW_ID'] ?? ''
    const deployId = env['DEPLOY_ID'] ?? ''
    if (/^[1-9][0-9]*$/.test(reviewId))
      bases.push(`https://deploy-preview-${reviewId}--${netlifyHost}`)

    if (/^[0-9a-f]{24}$/.test(deployId))
      bases.push(`https://${deployId}--${netlifyHost}`)
  }

  return bases.flatMap((base) => [
    `${base}/web/`,
    ...rootScripts.map((name) => `${base}/${name}`),
  ])
}

export function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = []
  for (const match of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
  )) {
    const attributes = String(match[1])
    const body = String(match[2])
    if (/(?:^|\s)src\s*=/i.test(attributes) || !body.trim()) continue

    hashes.push("'" + digest(body) + "'")
  }

  return hashes
}

export function authorizeExternalScripts(
  html: string,
  readFile: (source: string) => string | Uint8Array,
): { html: string; hashes: string[] } {
  const hashes: string[] = []
  const replaced = html.replace(
    /<script\b([^>]*)>/gi,
    (tag: string, attrs: string) => {
      const matched = attrs.match(/(?:^|\s)src\s*=\s*(["'])(.*?)\1/i)
      const src = matched?.[2]
      if (!src) return tag

      if (/^(https?:)?\/\//i.test(src))
        throw Error(
          'External script must be bundled before authorization: ' + src,
        )

      const hash = digest(readFile(src))
      hashes.push("'" + hash + "'")

      return (
        '<script' +
        attrs.replace(/\s+integrity\s*=\s*(["']).*?\1/gi, '') +
        ' integrity="' +
        hash +
        '">'
      )
    },
  )

  return { html: replaced, hashes }
}

export function scriptPolicy(
  documents: readonly string[],
  externalHashes: readonly string[] = [],
  scriptSources: readonly string[] = [],
  env: Environment = process.env,
): string {
  const destinations: string[] = ["'self'", 'blob:']
  const settings: readonly (readonly [string, boolean])[] = [
    ['GOONK_LOBBY_RELAY', true],
    ['GOONK_HOSTED_ENDPOINT', false],
    ['GOONK_HOSTED_POOL_ENDPOINT', false],
  ]
  for (const [setting, socket] of settings) {
    const value = env[setting]
    if (!value) continue

    const url = new URL(value)
    destinations.push(url.origin)
    if (!socket) {
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      destinations.push(url.origin)
    }
  }

  if (!env['GOONK_LOBBY_RELAY']) destinations.push('wss://cloud.dos.zone:8443')

  return (
    "script-src 'unsafe-eval' 'wasm-unsafe-eval' " +
    [
      ...new Set([
        ...documents.flatMap((html) => inlineScriptHashes(html)),
        ...externalHashes,
        ...scriptSources,
      ]),
    ].join(' ') +
    "; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; " +
    'connect-src ' +
    [...new Set(destinations)].join(' ')
  )
}

export function applyScriptPolicy(html: string, policy: string): string {
  return html.replace(
    /<head>/i,
    '<head>\n  <meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '">',
  )
}
