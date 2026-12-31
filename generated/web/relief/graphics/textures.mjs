function setSampling(context, wrap, mipmaps) {
  const kind = context.TEXTURE_2D
  const reduced = mipmaps ? context.LINEAR_MIPMAP_LINEAR : context.LINEAR
  context.texParameteri(kind, context.TEXTURE_MIN_FILTER, reduced)
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, context.LINEAR)
  context.texParameteri(kind, context.TEXTURE_WRAP_S, wrap)
  context.texParameteri(kind, context.TEXTURE_WRAP_T, wrap)
}
export function createPicture(
  context,
  picture,
  { wrap = context.CLAMP_TO_EDGE, mipmaps = true } = {},
) {
  const texture = context.createTexture()
  const { TEXTURE_2D: kind, RGBA: colours, UNSIGNED_BYTE: bytes } = context
  context.bindTexture(kind, texture)
  if ('pixels' in picture) {
    const { width, height, pixels } = picture
    context.texImage2D(
      kind,
      0,
      context.RGBA8,
      width,
      height,
      0,
      colours,
      bytes,
      pixels,
    )
  } else {
    context.texImage2D(kind, 0, context.RGBA8, colours, bytes, picture)
  }
  if (mipmaps) {
    context.generateMipmap(kind)
  }
  setSampling(context, wrap, mipmaps)
  return texture
}
function levelsOf({ width, height }) {
  return Math.floor(Math.log2(Math.max(width, height))) + 1
}
function addDepth(context, { width, height }) {
  const { FRAMEBUFFER, RENDERBUFFER } = context
  const depth = context.createRenderbuffer()
  context.bindRenderbuffer(RENDERBUFFER, depth)
  context.renderbufferStorage(
    RENDERBUFFER,
    context.DEPTH_COMPONENT24,
    width,
    height,
  )
  context.framebufferRenderbuffer(
    FRAMEBUFFER,
    context.DEPTH_ATTACHMENT,
    RENDERBUFFER,
    depth,
  )
  return depth
}
export function createTarget(
  context,
  { width, height },
  { format = context.RGBA8, mipmaps = false, hasDepth = false } = {},
) {
  const texture = context.createTexture()
  const frame = context.createFramebuffer()
  const levels = mipmaps ? levelsOf({ width, height }) : 1
  context.bindTexture(context.TEXTURE_2D, texture)
  context.texStorage2D(context.TEXTURE_2D, levels, format, width, height)
  setSampling(context, context.CLAMP_TO_EDGE, mipmaps)
  context.bindFramebuffer(context.FRAMEBUFFER, frame)
  context.framebufferTexture2D(
    context.FRAMEBUFFER,
    context.COLOR_ATTACHMENT0,
    context.TEXTURE_2D,
    texture,
    0,
  )
  const depth = hasDepth ? addDepth(context, { width, height }) : undefined
  return { width, height, texture, frame, depth }
}
export function deleteTarget(context, { texture, frame, depth }) {
  if (depth) {
    context.deleteRenderbuffer(depth)
  }
  context.deleteTexture(texture)
  context.deleteFramebuffer(frame)
}
export function drawInto(context, target) {
  const { width, height } = target ?? context.canvas
  const { FRAMEBUFFER, COLOR, COLOR_ATTACHMENT0 } = context
  const replaced = target ? COLOR_ATTACHMENT0 : COLOR
  context.bindFramebuffer(FRAMEBUFFER, target?.frame ?? null)
  context.invalidateFramebuffer(FRAMEBUFFER, [replaced])
  context.viewport(0, 0, width, height)
}
export function dropDepth(context, { frame, depth }) {
  if (depth) {
    const { FRAMEBUFFER, DEPTH_ATTACHMENT } = context
    context.bindFramebuffer(FRAMEBUFFER, frame)
    context.invalidateFramebuffer(FRAMEBUFFER, [DEPTH_ATTACHMENT])
  }
}
export function readPicture(context, { locate }, name, unit, texture) {
  context.activeTexture(context.TEXTURE0 + unit)
  context.bindTexture(context.TEXTURE_2D, texture)
  context.uniform1i(locate(name), unit)
}
