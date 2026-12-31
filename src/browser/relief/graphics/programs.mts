import type {
  ReliefProgram,
  ShaderSource,
} from '../contracts/graphics.types.mjs'
import type { StartedProgram } from './programs.types.mjs'

const startedPrograms = new WeakMap<
  WebGL2RenderingContext,
  readonly StartedProgram[]
>()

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

function rememberProgram(
  context: WebGL2RenderingContext,
  program: WebGLProgram,
  shaders: readonly WebGLShader[],
): void {
  const parallel = context.getExtension('KHR_parallel_shader_compile')
  const finished = parallel?.COMPLETION_STATUS_KHR
  const others = startedPrograms.get(context) ?? []

  startedPrograms.set(context, [...others, { program, shaders, finished }])
}

function isLinked(
  context: WebGL2RenderingContext,
  { program, finished }: StartedProgram,
): boolean {
  const isUnknown = finished === undefined

  return isUnknown || context.getProgramParameter(program, finished) !== false
}

function checkProgram(
  context: WebGL2RenderingContext,
  { program, shaders }: StartedProgram,
): void {
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    throw new Error(failureOf(context, program, shaders))
  }

  for (const shader of shaders) {
    context.deleteShader(shader)
  }
}

function nextPicture(): Promise<number> {
  return new Promise(requestAnimationFrame)
}

export async function linkPrograms(
  context: WebGL2RenderingContext,
): Promise<void> {
  const programs = startedPrograms.get(context) ?? []

  startedPrograms.delete(context)

  for (const started of programs) {
    while (!isLinked(context, started)) {
      await nextPicture()
    }

    checkProgram(context, started)
  }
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

  rememberProgram(context, program, shaders)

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
