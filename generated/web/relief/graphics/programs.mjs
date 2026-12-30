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
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    throw new Error(failureOf(context, program, shaders))
  }
  for (const shader of shaders) {
    context.deleteShader(shader)
  }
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
