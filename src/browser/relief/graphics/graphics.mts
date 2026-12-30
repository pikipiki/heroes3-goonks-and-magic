import type {
  GraphicsAbilities,
  ReliefGraphics,
} from '../contracts/graphics.types.mjs'

const SQUARE_CORNERS = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])
const SQUARE_CORNER_COUNT = 4
const WIDE_COLOURS = 'display-p3'

export function openContext(
  canvas: HTMLCanvasElement,
): WebGL2RenderingContext | null {
  return canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
  })
}

export function readAbilities(
  context: WebGL2RenderingContext,
): GraphicsAbilities {
  const largestTexture = Number(context.getParameter(context.MAX_TEXTURE_SIZE))
  const sceneTextures = Number(
    context.getParameter(context.MAX_TEXTURE_IMAGE_UNITS),
  )

  return { largestTexture, sceneTextures }
}

function useWideColours(context: WebGL2RenderingContext): boolean {
  const isKnown = 'drawingBufferColorSpace' in context
  const isWideScreen = globalThis.matchMedia('(color-gamut: p3)').matches

  if (!isKnown || !isWideScreen) {
    return false
  }

  context.drawingBufferColorSpace = WIDE_COLOURS

  return context.drawingBufferColorSpace === WIDE_COLOURS
}

export function createGraphics(
  context: WebGL2RenderingContext,
): ReliefGraphics {
  const isBright = context.getExtension('EXT_color_buffer_float') !== null
  const brightFormat = isBright ? context.R11F_G11F_B10F : context.RGBA8
  const wideColours = useWideColours(context)
  const square = context.createVertexArray()

  context.pixelStorei(context.UNPACK_ALIGNMENT, 1)
  context.bindVertexArray(square)
  context.bindBuffer(context.ARRAY_BUFFER, context.createBuffer())
  context.bufferData(context.ARRAY_BUFFER, SQUARE_CORNERS, context.STATIC_DRAW)
  context.enableVertexAttribArray(0)
  context.vertexAttribPointer(0, 2, context.FLOAT, false, 0, 0)

  function drawSquare(): void {
    context.bindVertexArray(square)
    context.drawArrays(context.TRIANGLE_STRIP, 0, SQUARE_CORNER_COUNT)
  }

  return { context, drawSquare, brightFormat, wideColours }
}
