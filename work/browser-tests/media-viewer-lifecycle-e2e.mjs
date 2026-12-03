import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium, webkit} from 'playwright-core';
import {silenceTestAudio} from './silent-audio.mjs';

const origin = 'http://media-viewer.test';
const fixture = await build({
  stdin: {
    contents: `
      import React from 'react';
      import {createRoot} from 'react-dom/client';
      import {MediaViewer} from './src/ui/game/services.jsx';
      const root = createRoot(document.querySelector('main'));
      window.showMedia = (src, kind = 'video') => {
        root.render(React.createElement(MediaViewer, {src, kind, title: 'Source test'}));
      };
      window.showMedia('/first.wav');
    `,
    resolveDir: process.cwd(),
  },
  format: 'esm',
  bundle: true,
  write: false,
  define: {'process.env.NODE_ENV': '"production"'},
});

function silentWav() {
  const sampleRate = 8_000;
  const bytesPerSample = 2;
  const sampleBytes = 12 * sampleRate * bytesPerSample;
  const clip = Buffer.alloc(44 + sampleBytes);
  clip.write('RIFF', 0);
  clip.writeUInt32LE(36 + sampleBytes, 4);
  clip.write('WAVEfmt ', 8);
  clip.writeUInt32LE(16, 16);
  clip.writeUInt16LE(1, 20);
  clip.writeUInt16LE(1, 22);
  clip.writeUInt32LE(sampleRate, 24);
  clip.writeUInt32LE(sampleRate * bytesPerSample, 28);
  clip.writeUInt16LE(bytesPerSample, 32);
  clip.writeUInt16LE(16, 34);
  clip.write('data', 36);
  clip.writeUInt32LE(sampleBytes, 40);
  return clip;
}

async function serveClip(route) {
  const clip = silentWav();
  const range = route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/);
  if (!range) {
    await route.fulfill({contentType: 'audio/wav', body: clip});
    return;
  }
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : clip.length - 1, clip.length - 1);
  await route.fulfill({
    status: 206,
    contentType: 'audio/wav',
    headers: {'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${clip.length}`},
    body: clip.subarray(start, end + 1),
  });
}

async function exerciseMediaViewer(page) {
  await silenceTestAudio(page);
  await page.route(origin + '/*', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/') {
      await route.fulfill({contentType: 'text/html', body: '<!doctype html><main></main><script type="module" src="/fixture.js"></script>'});
    } else if (pathname === '/fixture.js') {
      await route.fulfill({contentType: 'text/javascript', body: fixture.outputFiles[0].text});
    } else if (pathname === '/first.wav' || pathname === '/second.wav') {
      await serveClip(route);
    } else if (pathname === '/picture.svg') {
      await route.fulfill({contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="10"/></svg>'});
    } else {
      await route.fulfill({status: 404, body: ''});
    }
  });
  await page.goto(origin);

  const video = page.locator('video');
  const play = page.getByRole('button', {name: 'Lire', exact: true});
  const pause = page.getByRole('button', {name: 'Pause', exact: true});
  const unmute = page.getByRole('button', {name: 'Activer le son', exact: true});
  const seek = page.getByRole('slider');
  const error = page.getByRole('alert');
  await page.waitForFunction(() => document.querySelector('video')?.duration === 12);
  await page.getByRole('button', {name: 'Couper le son', exact: true}).click();
  await play.click();
  await pause.waitFor();
  await pause.click();
  await play.waitFor();
  await seek.press('End');
  await seek.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('video')?.currentTime === 11);
  await play.click();
  await pause.waitFor();

  await page.evaluate(() => window.showMedia('/second.wav'));
  await play.waitFor();
  await unmute.waitFor();
  await page.waitForFunction(() => {
    const media = document.querySelector('video');
    return media?.getAttribute('src') === '/second.wav' && media.paused && media.currentTime === 0;
  });
  assert(await video.evaluate((media) => media.muted));

  await page.evaluate(() => window.showMedia('/missing.wav'));
  await error.waitFor();
  assert(await play.isDisabled());
  assert.equal(await video.count(), 0);

  await page.evaluate(() => window.showMedia('/picture.svg', 'image'));
  await page.getByRole('img', {name: 'Source test'}).waitFor();
  assert.equal(await error.count(), 0);
  assert.equal(await seek.count(), 0);
  await page.evaluate(() => window.showMedia('/first.wav'));
  await play.waitFor();
  await unmute.waitFor();
  assert(await video.evaluate((media) => media.muted));
}

for (const [name, engine] of Object.entries({chromium, webkit})) {
  const browser = await engine.launch({headless: true});
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await exerciseMediaViewer(page);
    assert.deepEqual(errors, []);
    console.log(`PASS ${name} playback, source reset, error recovery and mute preference`);
  } finally {
    await browser.close();
  }
}
