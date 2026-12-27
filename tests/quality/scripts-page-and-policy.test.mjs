import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import {
  inlineBootScreen,
  inlineHostingBootScreen,
} from '../../scripts/boot-screen.mjs'
import { copyPublicTree } from '../../scripts/copy-public-tree.mjs'
import { renderPage } from '../../scripts/page.mjs'
import {
  applyScriptPolicy,
  authorizeExternalScripts,
  bundledScriptSources,
  inlineScriptHashes,
  scriptPolicy,
} from '../../scripts/script-policy.mjs'
import {
  createRuntimeVersion,
  versionModuleImports,
  versionScriptTags,
  versionStylesheetImports,
} from '../../scripts/version-runtime.mjs'

const temporaryDirs = []
const savedEnv = {
  GOONK_LOBBY_RELAY: process.env.GOONK_LOBBY_RELAY,
  GOONK_HOSTED_ENDPOINT: process.env.GOONK_HOSTED_ENDPOINT,
  GOONK_HOSTED_POOL_ENDPOINT: process.env.GOONK_HOSTED_POOL_ENDPOINT,
  GOONK_PUSH_PUBLIC_KEY: process.env.GOONK_PUSH_PUBLIC_KEY,
  GOONK_TEST_ORIGIN: process.env.GOONK_TEST_ORIGIN,
}

function makeTempDir() {
  const dir = nodeFs.mkdtempSync(
    path.join(nodeOs.tmpdir(), 'goonk-scripts-test-'),
  )

  temporaryDirs.push(dir)

  return dir
}

function sampleGameHtml() {
  return `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width, height=device-height, user-scalable=0" />
</head><body>
<div id="spinner"></div>
<div id="status"></div>
<script type="module">
import DOSVCMI from './vcmiclient.js';
window.VCMI_WASM_URL = 'a';
window.VCMI_DATA_URL = 'b';
const v8Endpoint = '';
const module = {
  websocket: { url: "wss://cloud.dos.zone:8443/vcmi-wss" },
  quitGame: () => {
    window.close();
      },
  onRuntimeInitialized: async () => {
    const FS = module.FS;
    const OPFS = module.OPFS;
    FS.mount(OPFS, {});
        await new Promise(resolve => {
          OPFS.syncFsOnProgress();
        });
    module.canvas = document.getElementById("canvas");
    document.getElementById("spinner").style.display = "none";
    let currentCanvasSize = { width: 800, height: 600 };
    currentCanvasSize = {
            width: Math.round(cssWidth * dpi),
            height: Math.round(cssHeight * dpi),
    };
    canvasResizeObserver.observe(module.canvas);
    module._vcmiOnCanvasResize();
    module.getWidth = () => currentCanvasSize.width;
    module.getHeight = () => currentCanvasSize.height;
    module.callMain(["--disable-video"]);
      },
};
document.addEventListener("contextmenu", (event) => {
      event.preventDefault();
});
DOSVCMI(window.Module);
</script>
</body></html>`
}

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }

  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('renders game page with default, relay and hosted endpoints and validates untrusted URLs', () => {
  const dir = makeTempDir()

  nodeFs.writeFileSync(path.join(dir, 'game.html'), sampleGameHtml())
  delete process.env.GOONK_LOBBY_RELAY
  delete process.env.GOONK_HOSTED_ENDPOINT
  delete process.env.GOONK_HOSTED_POOL_ENDPOINT
  delete process.env.GOONK_PUSH_PUBLIC_KEY
  delete process.env.GOONK_TEST_ORIGIN

  const baseHtml = renderPage(dir)

  expect(baseHtml).toContain('data-goonk-boot')
  expect(baseHtml).toContain('goonk-boot-style')
  expect(baseHtml).toContain("window.VCMI_WASM_URL = './vcmiclient.wasm';")
  expect(baseHtml).toContain('fitDesktopSelection')

  const validKey = 'A'.repeat(87)

  process.env.GOONK_LOBBY_RELAY = 'wss://relay.example/lobby'
  process.env.GOONK_HOSTED_ENDPOINT =
    'https://relay.example/hosted/turn-notifications'
  process.env.GOONK_HOSTED_POOL_ENDPOINT =
    'https://pool.example/hosted/turn-notifications'
  process.env.GOONK_PUSH_PUBLIC_KEY = validKey

  const configured = renderPage(dir)

  expect(configured).toContain('window.goonkOnlineConfigured = true')
  expect(configured).toContain('window.goonkHostedAlerts =')

  process.env.GOONK_TEST_ORIGIN = 'http://127.0.0.1:8080'
  process.env.GOONK_LOBBY_RELAY = 'ws://127.0.0.1:8080/lobby'
  process.env.GOONK_HOSTED_ENDPOINT =
    'http://localhost:8080/hosted/turn-notifications'
  process.env.GOONK_HOSTED_POOL_ENDPOINT =
    'http://[::1]:8080/hosted/turn-notifications'

  expect(renderPage(dir)).toContain('ws://127.0.0.1:8080/lobby')

  delete process.env.GOONK_HOSTED_POOL_ENDPOINT

  expect(renderPage(dir)).toContain(
    'http://localhost:8080/hosted/turn-notifications',
  )

  process.env.GOONK_LOBBY_RELAY = 'http://evil.example/lobby'

  expect(() => renderPage(dir)).toThrow(/GOONK_LOBBY_RELAY/)

  process.env.GOONK_LOBBY_RELAY = 'wss://relay.example/lobby'
  delete process.env.GOONK_PUSH_PUBLIC_KEY

  expect(() => renderPage(dir)).toThrow(/VAPID/)

  process.env.GOONK_PUSH_PUBLIC_KEY = 'short'

  expect(() => renderPage(dir)).toThrow(/VAPID/)

  process.env.GOONK_PUSH_PUBLIC_KEY = validKey
  process.env.GOONK_HOSTED_POOL_ENDPOINT =
    'http://evil.example/hosted/turn-notifications'

  expect(() => renderPage(dir)).toThrow(/dedicated match creation/)
})

const netlifyContext = {
  NETLIFY: 'true',
  CONTEXT: 'deploy-preview',
  REVIEW_ID: '12',
  DEPLOY_ID: '5b243e66dd6a547b4fee73ae',
}
const netlifyDomain = 'heroes3-goonks-and-magic.netlify.app'
const bundledFiles = ['hosting-bootstrap.mjs', 'vcmiclient.demo.js']

it('allows the packaged scripts on both addresses of the current Deploy Preview', () => {
  const sources = bundledScriptSources(bundledFiles, netlifyContext)

  for (const prefix of ['deploy-preview-12', netlifyContext.DEPLOY_ID]) {
    const origin = `https://${prefix}--${netlifyDomain}`

    expect(sources.filter((source) => source.startsWith(origin))).toEqual([
      `${origin}/web/`,
      `${origin}/hosting-bootstrap.mjs`,
      `${origin}/vcmiclient.demo.js`,
    ])
  }

  expect(sources).not.toContain(`https://deploy-preview-12--${netlifyDomain}/`)
})

it('keeps production and non-Netlify builds limited to their configured paths', () => {
  const standardSources = bundledScriptSources(bundledFiles, {})

  expect(standardSources).toContain(`https://${netlifyDomain}/web/`)
  expect(standardSources).toContain(
    'https://pikipiki.github.io/heroes3-goonks-and-magic/web/',
  )
  expect(
    bundledScriptSources(bundledFiles, {
      ...netlifyContext,
      CONTEXT: 'production',
    }),
  ).toEqual(standardSources)
  expect(
    bundledScriptSources(bundledFiles, {
      ...netlifyContext,
      NETLIFY: undefined,
    }),
  ).toEqual(standardSources)
  expect(
    bundledScriptSources(bundledFiles, {
      ...netlifyContext,
      REVIEW_ID: '12.example',
      DEPLOY_ID: 'foreign-origin',
    }),
  ).toEqual(standardSources)
  expect(
    bundledScriptSources(bundledFiles, {
      NETLIFY: 'true',
      CONTEXT: 'deploy-preview',
    }),
  ).toEqual(standardSources)
  expect(
    bundledScriptSources(bundledFiles, {
      GOONK_TEST_ORIGIN: 'http://127.0.0.1:8000/local',
    }),
  ).toContain('http://127.0.0.1:8000/web/')
})

it.each([
  ['false', /Invalid hosting message catalogue/],
  ['null', /Invalid hosting message catalogue/],
  ['{}', /Missing hosting message hosting.startup.installExpired/],
])('rejects unusable hosting catalogue %s', (catalogue, diagnostic) => {
  const readCatalogue = vi
    .spyOn(nodeFs, 'readFileSync')
    .mockReturnValue(catalogue)

  try {
    expect(() => inlineHostingBootScreen('<head></head>')).toThrow(diagnostic)
  } finally {
    readCatalogue.mockRestore()
  }
})

it('inlines boot screen, computes CSP script policies and versions runtime imports', () => {
  const booted = inlineBootScreen(
    '<html><head></head><body class="dark"></body></html>',
  )

  expect(booted).toContain('<body class="dark" data-goonk-boot>')
  expect(booted).toContain('<style id="goonk-boot-style">')

  const rawHtml =
    '<head></head><script>console.log(1)</script><script>   </script><script src="./app.mjs" integrity="old"></script>'
  const inlineHashes = inlineScriptHashes(rawHtml)

  expect(inlineHashes).toHaveLength(1)

  const authorized = authorizeExternalScripts(rawHtml, (src) =>
    Buffer.from(`source:${src}`),
  )

  expect(authorized.hashes).toHaveLength(1)
  expect(authorized.html).toContain('integrity="sha256-')

  expect(() =>
    authorizeExternalScripts(
      '<script src="https://cdn.example/a.js"></script>',
      () => '',
    ),
  ).toThrow(/External script must be bundled/)

  const policy = scriptPolicy([rawHtml], authorized.hashes, ["'self'"])

  expect(policy).toContain("worker-src 'self' blob:")
  expect(applyScriptPolicy('<head></head>', policy)).toContain(
    'Content-Security-Policy',
  )

  expect(
    versionModuleImports(
      "import './a.mjs'; import {x} from '../b.js'; await import('./c.mjs');",
      'v1',
    ),
  ).toBe(
    "import './a.mjs?v=v1'; import {x} from '../b.js?v=v1'; await import('./c.mjs?v=v1');",
  )
  expect(
    versionScriptTags(
      '<script src="./a.mjs"></script><link href="./b.css">',
      'v2',
    ),
  ).toBe('<script src="./a.mjs?v=v2"></script><link href="./b.css?v=v2">')
  expect(
    versionStylesheetImports(
      '@import \'./tokens.css\'; @import url("../base.css");',
      'v3',
    ),
  ).toBe('@import \'./tokens.css?v=v3\'; @import url("../base.css?v=v3");')

  const versionA = createRuntimeVersion('<html>', [
    ['b.mjs', Buffer.from('b')],
    ['a.mjs', Buffer.from('a')],
  ])
  const versionB = createRuntimeVersion('<html>', [
    ['a.mjs', Buffer.from('a')],
    ['b.mjs', Buffer.from('b')],
  ])

  expect(versionA).toBe(versionB)
  expect(versionA).toHaveLength(16)
})

it('copies public trees cleanly, replaces destination symlinks and rejects unsupported types', () => {
  const dir = makeTempDir()
  const source = path.join(dir, 'src')
  const destination = path.join(dir, 'dest')

  nodeFs.mkdirSync(path.join(source, 'sub'), { recursive: true })
  nodeFs.writeFileSync(path.join(source, 'sub', 'a.txt'), 'hello')
  nodeFs.symlinkSync(source, destination)

  copyPublicTree(source, destination)

  expect(nodeFs.lstatSync(destination).isDirectory()).toBe(true)
  expect(
    nodeFs.readFileSync(path.join(destination, 'sub', 'a.txt'), 'utf8'),
  ).toBe('hello')

  const originalStat = nodeFs.statSync

  nodeFs.statSync = () => ({ isDirectory: () => false, isFile: () => false })

  try {
    expect(() => copyPublicTree(source, destination)).toThrow(
      /Unsupported public source file/,
    )
  } finally {
    nodeFs.statSync = originalStat
  }
})

it('allows only configured hosted and relay connections with both secure and local sockets', () => {
  const policy = scriptPolicy([], [], [], {
    GOONK_LOBBY_RELAY: 'wss://lobby.example/lobby',
    GOONK_HOSTED_ENDPOINT: 'https://matches.example/hosted/turn-notifications',
    GOONK_HOSTED_POOL_ENDPOINT:
      'http://127.0.0.1:8765/hosted/turn-notifications',
  })

  expect(policy).toContain(
    "connect-src 'self' blob: wss://lobby.example https://matches.example wss://matches.example http://127.0.0.1:8765 ws://127.0.0.1:8765",
  )
})
