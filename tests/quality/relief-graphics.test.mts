import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createFinish,
  createFinishTargets,
  deleteFinishTargets,
} from '../../generated/web/relief/graphics/finish.mjs'
import {
  createGraphics,
  openContext,
  readAbilities,
} from '../../generated/web/relief/graphics/graphics.mjs'
import { createNoisePicture } from '../../generated/web/relief/graphics/noise-picture.mjs'
import {
  createProgram,
  linkPrograms,
} from '../../generated/web/relief/graphics/programs.mjs'
import {
  createPicture,
  createTarget,
} from '../../generated/web/relief/graphics/textures.mjs'
import {
  createFakeContext,
  createFakeFrames,
  stubScreen,
} from './relief/graphics-fixtures.mts'

const SHADER = { vertex: 'vertex source', fragment: 'fragment source' }
const LOOK = {
  night: 0.4,
  sunColour: [2, 1, 0.5],
  sharpHeight: 0.5,
  sharpSpan: 0.42,
  raysFrom: { x: 0.2, y: 1.2 },
}

beforeEach(() => {
  stubScreen()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function describeParallel(): object {
  return { COMPLETION_STATUS_KHR: 'finished' }
}

function refuse(): boolean {
  return false
}

function giveNothing(): null {
  return null
}

describe('programs', () => {
  it('compiles both shaders once and remembers each place', async () => {
    const { context, named } = createFakeContext()
    const program = createProgram(context, SHADER)

    expect(named('shaderSource').map(([, source]) => source)).toEqual([
      'vertex source',
      'fragment source',
    ])
    expect(program.locate('u_time')).toBe(program.locate('u_time'))
    expect(named('getUniformLocation')).toHaveLength(1)
    expect(named('deleteShader')).toHaveLength(0)

    await linkPrograms(context)
    await linkPrograms(context)

    expect(named('deleteShader')).toHaveLength(2)
  })

  it('reports why a program is refused', async () => {
    const { context } = createFakeContext({ getProgramParameter: refuse })

    createProgram(context, SHADER)

    await expect(linkPrograms(context)).rejects.toThrow(
      'program report\nshader report\nshader report',
    )
  })

  it('waits for the shaders without holding the page', async () => {
    const answers = [false, false, true]
    const read = vi.fn(() => answers.shift() ?? true)
    const { frames, advance, isWaiting } = createFakeFrames()
    const { context } = createFakeContext({
      getExtension: describeParallel,
      getProgramParameter: read,
    })
    const linked = vi.fn()

    vi.stubGlobal('requestAnimationFrame', frames.request)
    createProgram(context, SHADER)

    const linking = linkPrograms(context).then(linked)

    advance(16, 16)
    await vi.waitFor(() => {
      expect(isWaiting()).toBe(true)
    })

    expect(linked).not.toHaveBeenCalled()

    advance(16, 16)
    await linking

    expect(read).toHaveBeenCalledTimes(4)
  })

  it('stops when the graphics card gives no shader', () => {
    const { context } = createFakeContext({ createShader: giveNothing })

    expect(() => createProgram(context, SHADER)).toThrow('refused a shader')
  })
})

describe('pictures', () => {
  it('sends a decoded picture with its reduced copies', () => {
    const { context, named } = createFakeContext()
    const bitmap = { width: 10, height: 20 }

    createPicture(context, bitmap)

    expect(named('texImage2D')[0]?.at(-1)).toBe(bitmap)
    expect(named('generateMipmap')).toHaveLength(1)
  })

  it('sends raw pixels without reduced copies when asked', () => {
    const { context, named } = createFakeContext()
    const pixels = new Uint8Array(4)

    createPicture(
      context,
      { width: 1, height: 1, pixels },
      { wrap: 'REPEAT', mipmaps: false },
    )

    expect(named('texImage2D')[0]?.at(-1)).toBe(pixels)
    expect(named('generateMipmap')).toHaveLength(0)
    expect(named('texParameteri').map(([, , value]) => value)).toEqual([
      'LINEAR',
      'LINEAR',
      'REPEAT',
      'REPEAT',
    ])
  })

  it('reserves every reduced copy of a drawing target', () => {
    const { context, named } = createFakeContext()

    createTarget(context, { width: 1024, height: 600 }, { mipmaps: true })

    expect(named('texStorage2D')[0]?.[1]).toBe(11)
  })

  it('draws the same noise at each start', () => {
    const noise = createNoisePicture()
    const heights = noise.pixels.filter((_colour, place) => place % 4 === 2)

    expect(noise).toEqual(createNoisePicture())
    expect(noise.pixels).toHaveLength(noise.width * noise.height * 4)
    expect(heights.reduce((least, height) => Math.min(least, height))).toBe(0)
    expect(heights.reduce((most, height) => Math.max(most, height))).toBe(255)
  })
})

describe('graphics card', () => {
  it('asks for WebGL 2 without unused buffers', () => {
    const canvas = { getContext: vi.fn(() => null) }

    expect(openContext(canvas)).toBeNull()
    expect(canvas.getContext).toHaveBeenCalledWith(
      'webgl2',
      expect.objectContaining({ depth: false, antialias: false }),
    )
  })

  it('reads what the device can do', () => {
    const { context } = createFakeContext()

    expect(readAbilities(context)).toEqual({
      largestTexture: 8192,
      sceneTextures: 8192,
    })
  })

  it('uses bright and wide colours only when the device has them', () => {
    const plain = createFakeContext({ getExtension: giveNothing })
    const wide = createFakeContext({ drawingBufferColorSpace: 'srgb' })

    expect(createGraphics(plain.context)).toMatchObject({
      brightFormat: 'RGBA8',
      wideColours: false,
    })

    stubScreen(true)

    expect(createGraphics(wide.context)).toMatchObject({
      brightFormat: 'R11F_G11F_B10F',
      wideColours: true,
    })
    expect(createGraphics(plain.context).wideColours).toBe(false)
  })
})

describe('final picture', () => {
  it.each([
    { quality: 'light', targets: 7, squares: 7, isWide: false },
    { quality: 'high', targets: 8, squares: 12, isWide: true },
  ])(
    'blurs, adds the halo and shows the scene in $quality quality',
    ({ quality, targets: count, squares, isWide }) => {
      stubScreen(isWide)

      const { context, named } = createFakeContext({
        drawingBufferColorSpace: 'srgb',
      })
      const graphics = createGraphics(context)
      const size = { width: 400, height: 100 }
      const targets = createFinishTargets(graphics, size, quality)

      createFinish(graphics)(targets, LOOK)
      deleteFinishTargets(graphics, targets)

      expect(targets.farHalo).toMatchObject({ width: 12, height: 8 })
      expect(named('drawArrays')).toHaveLength(squares)
      expect(named('bindFramebuffer').at(-1)?.[1]).toBeNull()
      expect(named('viewport').at(-1)).toEqual([0, 0, 300, 600])
      expect(named('deleteTexture')).toHaveLength(count)
    },
  )
})
