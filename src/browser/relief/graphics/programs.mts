import type {
  ReliefProgram,
  ShaderSource,
} from '../contracts/graphics.types.mjs'

function compile(
  context: WebGL2RenderingContext,
  kind: GLenum,
  source: string,
): WebGLShader {
  const shader = context.createShader(kind)

  if (!shader) {
    throw new Error('The graphics card refused a shader')
  }

  context.shaderSource(shader, source)
  context.compileShader(shader)

  return shader
}

function failureOf(
  context: WebGL2RenderingContext,
  program: WebGLProgram,
  shaders: readonly WebGLShader[],
): string {
  const reports = shaders.map((shader) => context.getShaderInfoLog(shader))

  return [context.getProgramInfoLog(program), ...reports].join('\n').trim()
}

export function createProgram(
  context: WebGL2RenderingContext,
  { vertex, fragment }: ShaderSource,
): ReliefProgram {
  const program = context.createProgram()
  const shaders = [
    compile(context, context.VERTEX_SHADER, vertex),
    compile(context, context.FRAGMENT_SHADER, fragment),
  ]

  for (const shader of shaders) {
    context.attachShader(program, shader)
  }

  context.linkProgram(program)

  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    throw new Error(failureOf(context, program, shaders))
  }

  for (const shader of shaders) {
    context.deleteShader(shader)
  }

  const places = new Map<string, WebGLUniformLocation | null>()

  function locate(name: string): WebGLUniformLocation | null {
    const known = places.get(name)

    if (known !== undefined) {
      return known
    }

    const place = context.getUniformLocation(program, name)

    places.set(name, place)

    return place
  }

  return { program, locate }
}
