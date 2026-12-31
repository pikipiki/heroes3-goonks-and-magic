const startedPrograms = new WeakMap()
function compile(context, kind, source) {
  const shader = context.createShader(kind)
  if (!shader) {
    throw new Error('The graphics card refused a shader')
  }
  context.shaderSource(shader, source)
  context.compileShader(shader)
  return shader
}
function failureOf(context, program, shaders) {
  const reports = shaders.map((shader) => context.getShaderInfoLog(shader))
  return [context.getProgramInfoLog(program), ...reports].join('\n').trim()
}
function rememberProgram(context, program, shaders) {
  const parallel = context.getExtension('KHR_parallel_shader_compile')
  const finished = parallel?.COMPLETION_STATUS_KHR
  const others = startedPrograms.get(context) ?? []
  startedPrograms.set(context, [...others, { program, shaders, finished }])
}
function isLinked(context, { program, finished }) {
  const isUnknown = finished === undefined
  return isUnknown || context.getProgramParameter(program, finished) !== false
}
function checkProgram(context, { program, shaders }) {
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    throw new Error(failureOf(context, program, shaders))
  }
  for (const shader of shaders) {
    context.deleteShader(shader)
  }
}
function nextPicture() {
  return new Promise(requestAnimationFrame)
}
export async function linkPrograms(context) {
  const programs = startedPrograms.get(context) ?? []
  startedPrograms.delete(context)
  for (const started of programs) {
    while (!isLinked(context, started)) {
      await nextPicture()
    }
    checkProgram(context, started)
  }
}
export function createProgram(context, { vertex, fragment }) {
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
  const places = new Map()
  function locate(name) {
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
