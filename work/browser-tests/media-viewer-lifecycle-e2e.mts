import assert from 'node:assert/strict'
import { build } from 'esbuild'
import {
  forEachBrowser,
  openEngineBridge,
  eventually,
} from './engine-bridge-fixture.mjs'
import type { EngineBridge, MediaSnapshot } from './engine-bridge-fixture.mjs'
import type { Browser, Locator, Page, Route } from 'playwright'
interface BrowserRun {
  readonly name: string
  readonly browser: Browser
}
interface ViewerControls {
  show(...source: string[]): Promise<void>
  media(): Promise<MediaSnapshot | null>
  becomes(
    accept: (value: MediaSnapshot | null) => unknown,
    message: string,
  ): Promise<MediaSnapshot | null>
  play: Locator
  pause: Locator
  mute: Locator
  unmute: Locator
  seek: Locator
  error: Locator
  picture: Locator
}
interface PlaybackViewer {
  becomes: ViewerControls['becomes']
  play: Locator
  pause: Locator
  mute: Locator
  seek: Locator
}

const fixture = await build({
  stdin: {
    contents: `
      import React from 'react';
      import {createRoot} from 'react-dom/client';
      import {MediaViewer} from './src/components/game/services.mts';
      const root = createRoot(document.querySelector('main'));
      const showMedia = (src, kind = 'video') => {
        root.render(React.createElement(MediaViewer, {src, kind, title: 'Source test'}));
      };
      addEventListener('show', ({detail}) => showMedia(...detail));
      addEventListener('inspect', () => {
        const media = document.querySelector('video');
        window.reportEngineCall('media', [media && {
          source: media.getAttribute('src'),
          paused: media.paused,
          muted: media.muted,
          position: media.currentTime,
          duration: media.duration,
        }]);
      });
      showMedia('/first.wav');
    `,
    resolveDir: process.cwd(),
  },
  format: 'esm',
  jsx: 'automatic',
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
})

function silentWav(): Buffer {
  const sampleRate = 8_000
  const bytesPerSample = 2
  const sampleBytes = 12 * sampleRate * bytesPerSample
  const clip = Buffer.alloc(44 + sampleBytes)
  clip.write('RIFF', 0)
  clip.writeUInt32LE(36 + sampleBytes, 4)
  clip.write('WAVEfmt ', 8)
  clip.writeUInt32LE(16, 16)
  clip.writeUInt16LE(1, 20)
  clip.writeUInt16LE(1, 22)
  clip.writeUInt32LE(sampleRate, 24)
  clip.writeUInt32LE(sampleRate * bytesPerSample, 28)
  clip.writeUInt16LE(bytesPerSample, 32)
  clip.writeUInt16LE(16, 34)
  clip.write('data', 36)
  clip.writeUInt32LE(sampleBytes, 40)

  return clip
}

async function serveClip(route: Route): Promise<void> {
  const clip = silentWav()
  const range = route
    .request()
    .headers()
    .range?.match(/^bytes=(\d+)-(\d*)$/)
  if (!range) {
    await route.fulfill({ contentType: 'audio/wav', body: clip })

    return
  }

  const start = Number(range[1])
  const end = Math.min(
    range[2] ? Number(range[2]) : clip.length - 1,
    clip.length - 1,
  )
  await route.fulfill({
    status: 206,
    contentType: 'audio/wav',
    headers: {
      'accept-ranges': 'bytes',
      'content-range': `bytes ${start}-${end}/${clip.length}`,
    },
    body: clip.subarray(start, end + 1),
  })
}

async function serveMedia(page: Page): Promise<void> {
  await page.route('**/fixture.js', (route: Route) => {
    if (fixture.outputFiles[0] === undefined) {
      throw new Error('Missing browser fixture')
    }

    return route.fulfill({
      contentType: 'text/javascript',
      body: fixture.outputFiles[0].text,
    })
  })
  await page.route(/\/(first|second)\.wav$/, serveClip)
  await page.route('**/missing.wav', (route: Route) =>
    route.fulfill({ status: 404, body: '' }),
  )
  await page.route('**/picture.svg', (route: Route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="10"/></svg>',
    }),
  )
}

function viewerControls(page: Page, bridge: EngineBridge): ViewerControls {
  const button = (name: string): Locator =>
    page.getByRole('button', { name, exact: true })

  const media = async (): Promise<MediaSnapshot | null> => {
    await bridge.emit('inspect')

    const latest = bridge.recorded('media').at(-1)
    if (latest === undefined) {
      throw new Error('Missing media report')
    }

    return latest[0]
  }

  return {
    show: (...source: string[]): Promise<void> => bridge.emit('show', source),
    media,
    becomes: (
      accept: (value: MediaSnapshot | null) => unknown,
      message: string,
    ): Promise<MediaSnapshot | null> => eventually(media, accept, message),
    play: button('Lire'),
    pause: button('Pause'),
    mute: button('Couper le son'),
    unmute: button('Activer le son'),
    seek: page.getByRole('slider'),
    error: page.getByRole('alert'),
    picture: page.getByRole('img', { name: 'Source test' }),
  }
}

async function checkPlayback({
  becomes,
  play,
  pause,
  mute,
  seek,
}: PlaybackViewer): Promise<void> {
  await becomes(
    (media: MediaSnapshot | null) => media?.duration === 12,
    'The first clip is ready',
  )
  await mute.click()
  await play.click()
  await pause.waitFor()
  await pause.click()
  await play.waitFor()
  await seek.press('End')
  await seek.press('ArrowLeft')
  await becomes(
    (media: MediaSnapshot | null) => media?.position === 11,
    'Seeking stops at 11 s',
  )
  await play.click()
  await pause.waitFor()
}

async function checkSourceChanges(viewer: ViewerControls): Promise<void> {
  const { show, media, becomes, play, unmute, seek, error, picture } = viewer
  await show('/second.wav')
  await play.waitFor()
  await unmute.waitFor()
  await becomes(
    (current: MediaSnapshot | null) =>
      current?.source === '/second.wav' &&
      current.paused &&
      current.position === 0,
    'A new source starts paused at zero',
  )
  const secondClip = await media()
  if (secondClip === null) {
    throw new Error('Missing media element')
  }

  assert(secondClip.muted, 'The mute preference is kept')
  await show('/missing.wav')
  await error.waitFor()
  assert(await play.isDisabled())
  assert.equal(await media(), null)
  await show('/picture.svg', 'image')
  await picture.waitFor()
  assert.equal(await error.count(), 0)
  assert.equal(await seek.count(), 0)
  await show('/first.wav')
  await play.waitFor()
  await unmute.waitFor()
  const restoredClip = await media()
  if (restoredClip === null) {
    throw new Error('Missing media element')
  }

  assert(restoredClip.muted, 'The mute preference survives a picture')
}

await forEachBrowser(async ({ name, browser }: BrowserRun) => {
  const page = await browser.newPage()
  page.setDefaultTimeout(7500)
  await serveMedia(page)
  const bridge = await openEngineBridge(page, {
    styles: [],
    modules: [],
    markup: '<main></main><script type="module" src="/fixture.js"></script>',
  })
  const viewer = viewerControls(page, bridge)
  await checkPlayback(viewer)
  await checkSourceChanges(viewer)
  assert.deepEqual(bridge.errors, [])
  console.log(
    `PASS ${name} playback, source reset, error recovery and mute preference`,
  )
})
