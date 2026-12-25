import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const contentRoot = new URL(
  '../../mod/wake-of-gods/Mods/mapSupport/Content/',
  import.meta.url,
)
const bitmapKey = 'cmp.res/11_013.bmp'
const movieKey = 'cmp.res/11_out.avi'
const campaignName = 'Long Live the Queen'
const campaign = {
  name: campaignName,
  selected: 0,
  scenarioName: 'Homecoming',
  scenarioDescription: '',
  difficulty: 1,
  canStart: false,
  scenarios: [],
}

function campaignMediaState(mediaKey, queryId) {
  return {
    mode: 'dialog',
    dialogKind: 'source-campaign',
    campaignPending: true,
    dialogPresentation: {
      queryId,
      title: 'Campaign illustration',
      lines: [],
      choices: [],
      scriptDialog: {
        kind: 'input',
        queryId,
        canCancel: true,
        pictures: [
          {
            rect: { x: 0, y: 0, w: 100, h: 100 },
            mediaKey,
            hint: 'Campaign illustration',
          },
        ],
      },
    },
  }
}

export const campaignMediaScreenCases = [
  ['campaign-media-bitmap', campaignMediaState(bitmapKey, 74)],
  ['campaign-media-movie', campaignMediaState(movieKey, 75)],
  [
    'campaign-media-intro',
    { mode: 'campaign-intro', campaignScenario: campaign },
  ],
  [
    'campaign-media-loading',
    { mode: 'campaign-loading', campaignScenario: campaign },
  ],
]

function pngPreviewFrame(bytes) {
  const signatureLength = 8
  const frame = [bytes.subarray(0, signatureLength)]
  let declaredFrames = 0
  for (let offset = signatureLength; offset < bytes.length;) {
    const bodyLength = bytes.readUInt32BE(offset)
    const end = offset + bodyLength + 12
    const kind = bytes.toString('ascii', offset + 4, offset + 8)
    assert(end <= bytes.length, 'PNG chunk ends within the fixture')
    if (kind === 'acTL') declaredFrames = bytes.readUInt32BE(offset + 8)
    if (!['acTL', 'fcTL', 'fdAT'].includes(kind)) {
      frame.push(bytes.subarray(offset, end))
    }
    offset = end
  }
  assert.equal(declaredFrames, 6)
  return Buffer.concat(frame)
}

export function routeCampaignMedia(page) {
  const fixtures = new Map([
    [
      '/web/campaign-media/2c51012d84f0824c8f5692d9f5052fa0dd68f696206a44fd5ab9f9421fd202aa.bmp',
      {
        source: 'data/zvs/cmp.res/11_013.bmp',
        contentType: 'image/bmp',
      },
    ],
    [
      '/web/campaign-media/f1a7e2b80ab0d720609eb049f9cfce728e6a25c2fbd45661767a471f4fe2b58c.png',
      {
        source: 'data/zvs/cmp.res/derived/11_out.png',
        contentType: 'image/png',
      },
    ],
  ])
  return page.route('**/web/campaign-media/**', async (route) => {
    const asset = fixtures.get(new URL(route.request().url()).pathname)
    assert(asset, 'The fixture requires a catalogued campaign illustration')
    const bytes = await readFile(
      fileURLToPath(new URL(asset.source, contentRoot)),
    )
    const body =
      asset.contentType === 'image/png' ? pngPreviewFrame(bytes) : bytes
    await route.fulfill({ contentType: asset.contentType, body })
  })
}

export async function assertCampaignMediaScreen(page, screen, language) {
  if (screen === 'campaign-media-intro') {
    const intro = page.locator('.campaign-setup:visible')
    await intro
      .getByRole('heading', { name: campaignName, exact: true })
      .waitFor()
    await intro.locator('canvas.campaign-video').waitFor()
    await page.evaluate(() => {
      const source = document.querySelector('#canvas')
      const context = source.getContext('2d')
      context.fillStyle = '#795238'
      context.fillRect(0, 0, source.width, source.height)
      context.fillStyle = '#6f8e98'
      context.fillRect(source.width / 2, 0, source.width / 2, source.height)
    })
    await page.waitForFunction(() => {
      const canvas = document.querySelector('.campaign-video')
      const context = canvas.getContext('2d')
      const firstPixel = context.getImageData(
        canvas.width * 0.4,
        canvas.height / 2,
        1,
        1,
      ).data
      const secondPixel = context.getImageData(
        canvas.width * 0.6,
        canvas.height / 2,
        1,
        1,
      ).data
      return firstPixel[0] === 121 && secondPixel[0] === 111
    })
    assert(await intro.locator('[data-campaign-continue]').isEnabled())
    return
  }
  if (screen === 'campaign-media-loading') {
    const loading = page.locator('.campaign-setup:visible')
    await loading
      .getByRole('heading', { name: campaignName, exact: true })
      .waitFor()
    await loading.getByRole('status').waitFor()
    assert.equal(await loading.locator('[data-campaign-continue]').count(), 0)
    return
  }
  const thumbnail = page.getByRole('button', {
    name: language === 'fr' ? 'Agrandir l’image' : 'Enlarge image',
  })
  await thumbnail.locator('img').evaluate((image) => image.decode())
  await thumbnail.press('Enter')
  const viewer = page.locator('.campaign-media-viewer')
  const dimensions = await viewer.locator('img').evaluate(async (image) => {
    await image.decode()
    return [image.naturalWidth, image.naturalHeight]
  })
  assert.deepEqual(
    dimensions,
    screen === 'campaign-media-bitmap' ? [640, 360] : [160, 120],
  )
  const close = viewer.getByRole('button', {
    name: language === 'fr' ? 'Fermer' : 'Close',
  })
  assert(await close.isVisible())
  assert.equal(
    await page.evaluate(() => calls.some(([command]) => command === 68)),
    false,
  )
}
