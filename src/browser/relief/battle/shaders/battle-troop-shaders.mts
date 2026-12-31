import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'
import { FINE_PAINT } from './fine-paint-shader.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const TROOP_INPUTS = `
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_foot;
layout(location = 2) in vec4 a_box;
layout(location = 3) in vec4 a_tile;
out vec2 v_pixel;
out float v_opacity;
flat out vec4 v_tile;
flat out float v_kind;
`

const TROOP_VERTEX = `${SCENE_HEADER}${FIELD_AIR}${TROOP_INPUTS}
layout(location = 4) in vec4 a_look;
layout(location = 5) in vec4 a_grain;
out vec3 v_point;
out float v_height;
flat out vec4 v_look, v_grain;
void main() {
  vec2 local = a_box.xy + a_corner * a_box.zw;
  vec3 foot = vec3(a_foot.x, 0., a_foot.z);
  vec3 point = foot + u_right.xyz * local.x + u_upward.xyz * local.y;
  v_point = point;
  v_height = local.y;
  v_look = a_look;
  v_grain = a_grain;
  v_pixel = a_tile.xy + vec2(a_corner.x, 1. - a_corner.y) * a_tile.zw;
  v_tile = vec4(a_tile.xy, a_tile.xy + a_tile.zw);
  v_kind = a_foot.y;
  v_opacity = a_foot.w;
  gl_Position = toField(point);
}`

const BODY = `
flat in float v_kind;
uniform sampler2D u_creatures, u_scenery;
uniform vec2 u_sheet, u_scenerySheet;
vec4 paintOf(vec2 pixel) {
  vec2 edge = vec2(.5 * step(.5, v_kind));
  vec2 place = clamp(pixel, v_tile.xy + edge, v_tile.zw - edge);
  bool isObject = v_kind > .5;
  return isObject ? textureLod(u_scenery, place / u_scenerySheet, 0.) : textureLod(u_creatures, place / u_sheet, 0.);
}
float raggedAt(vec2 pixel) {
  float across = (pixel.x - v_tile.x) / (v_tile.z - v_tile.x);
  float side = min(across, 1. - across) * 9. - .3 * sin(pixel.y * .8) - .15 * sin(pixel.y * 1.9);
  float teeth = 4. + 3. * sin(pixel.x * .55) + 2.5 * sin(pixel.x * 1.3 + v_tile.x);
  float upper = (pixel.y - v_tile.y - teeth) * .3;
  return v_kind > 1.5 ? smoothstep(0., 1., min(side, upper)) : 1.;
}
float solidAt(float ink) {
  return smoothstep(.54, .7, ink);
}
float drawnShadeAt(vec2 pixel, vec4 paint) {
  float low = step(.62, (pixel.y - v_tile.y) / (v_tile.w - v_tile.y));
  float ink = max(paint.r, max(paint.g, paint.b));
  return low * (1. - step(.5, v_kind)) * smoothstep(.016, .006, ink);
}
float bodyOf(vec2 pixel) {
  vec4 paint = paintOf(pixel);
  return solidAt(paint.a) * (1. - drawnShadeAt(pixel, paint));
}
float insideBody(vec2 pixel) {
  return min(bodyOf(pixel - vec2(2., 0.)), bodyOf(pixel + vec2(2., 0.)));
}
`

const TROOP_FRAGMENT = `${SCENE_HEADER}${FIELD_AIR}
in vec2 v_pixel;
in vec3 v_point;
in float v_height, v_opacity;
flat in vec4 v_tile, v_look, v_grain;
out vec4 o_colour;
uniform float u_behind;
${BODY}
const vec3 BRIGHTNESS = vec3(.3, .59, .11);
vec3 liftDark(vec3 raw) {
  float strongest = max(raw.r, max(raw.g, raw.b));
  float weakest = min(raw.r, min(raw.g, raw.b));
  float vivid = smoothstep(.55, 1., 1. - weakest / max(strongest, .001));
  float dark = 1. - smoothstep(.06, .62, sqrt(strongest));
  vec3 calm = mix(raw, vec3(dot(raw, BRIGHTNESS)), vivid * mix(.08, .5, dark));
  return calm * (1. + 1.1 * dark);
}
float rimAround(float body) {
  if (v_look.a == 0.) return 0.;
  float rim = 0.;
  for (int count = 0; count < 8; count++) {
    float turn = float(count) * .7854;
    rim = max(rim, bodyOf(v_pixel + vec2(cos(turn), sin(turn)) * 2.4));
  }
  return rim * v_look.a * (1. - body);
}
vec4 drawnPaint(vec2 point, bool isWhole) {
  vec2 pixel = v_grain.xy + (point + .5) * abs(v_grain.zw);
  vec4 paint = paintOf(floor(pixel) + .5);
  return isWhole ? paint : paint * (1. - drawnShadeAt(pixel, paint));
}
${FINE_PAINT}
void main() {
  vec2 point = (v_pixel - v_grain.xy) / abs(v_grain.zw);
  float spread = max(length(dFdx(point)), length(dFdy(point)));
  FineLook look = finePaint(point, .5 < insideBody(v_pixel));
  vec4 paint = look.paint;
  float body = clamp((paint.a - .55) / clamp(spread * .9, .25, .8) + .5, 0., 1.);
  float rim = rimAround(body);
  if (body + rim < .02) discard;
  vec3 colour = paint.rgb / max(paint.a, .01);
  vec3 raw = liftDark(colour * colour);
  if (.5 < u_behind) {
    if (.5 < v_kind) discard;
    float seen = body * v_opacity * .55;
    o_colour = vec4((raw * .55 + vec3(.13, .11, .06)) * seen, seen);
    return;
  }
  vec2 slope = vec2(0.);
  for (int count = 0; count < 3; count++) {
    float reach = float(count) * 3.8 + 1.9;
    slope.x += bodyOf(v_pixel - vec2(reach, 0.)) - bodyOf(v_pixel + vec2(reach, 0.));
    slope.y += bodyOf(v_pixel + vec2(0., reach)) - bodyOf(v_pixel - vec2(0., reach));
  }
  slope = slope * -.3 + look.slope * .55;
  slope.x *= sign(v_grain.z);
  slope /= max(1., length(slope) * 1.08);
  float front = sqrt(max(.08, 1. - dot(slope, slope)));
  vec3 facing = normalize(u_right.xyz * slope.x + u_upward.xyz * slope.y - u_forward.xyz * front);
  float sun = smoothstep(-.35, .9, dot(facing, u_sun.xyz)) * cloudShade(v_point.xz);
  float foot = mix(.82, 1., smoothstep(-4., 26., v_height));
  vec3 light = u_shadeColour.rgb * (1.25 + .3 * facing.y) + u_sunColour.rgb * sun * .86;
  light = mix(light, vec3(dot(light, BRIGHTNESS)), .55);
  light = light * foot + spellLight(v_point, facing, .3);
  vec2 towards = vec2(sign(dot(u_sun.xyz, u_right.xyz)) * 1.6, -1.5);
  float edge = 1. - bodyOf(v_pixel + towards);
  colour = raw * light + u_sunColour.rgb * edge * (raw + .03) * .2;
  float shown = body * raggedAt(v_pixel) * v_opacity;
  o_colour = vec4(colour * shown + v_look.rgb * rim, shown + rim);
}`

const SHADOW_VERTEX = `${SCENE_HEADER}${FIELD_AIR}${TROOP_INPUTS}
uniform vec3 u_cast;
void main() {
  vec2 local = a_box.xy + a_corner * a_box.zw;
  float height = max(local.y + 9., 0.);
  vec3 point = vec3(a_foot.x, 0., a_foot.z) + u_right.xyz * local.x;
  point.xz += u_cast.xy * height;
  v_pixel = a_tile.xy + vec2(a_corner.x, 1. - a_corner.y) * a_tile.zw;
  v_tile = vec4(a_tile.xy, a_tile.xy + a_tile.zw);
  v_kind = a_foot.y;
  v_opacity = a_foot.w * u_cast.z * mix(1., .55, a_corner.y);
  gl_Position = toField(point);
}`

const SHADOW_FRAGMENT = `${SCENE_HEADER}
in vec2 v_pixel;
in float v_opacity;
flat in vec4 v_tile;
out vec4 o_colour;
${BODY}
void main() {
  float shade = 0.;
  for (int count = 0; count < 4; count++) {
    vec2 step = vec2(count < 2 ? -1.3 : 1.3, count % 2 == 0 ? -1.3 : 1.3);
    shade += bodyOf(v_pixel + step) * .25;
  }
  o_colour = vec4(vec3(0.), shade * raggedAt(v_pixel) * v_opacity);
}`

export const TROOP_SHADER: ShaderSource = {
  vertex: TROOP_VERTEX,
  fragment: TROOP_FRAGMENT,
}

export const TROOP_SHADOW_SHADER: ShaderSource = {
  vertex: SHADOW_VERTEX,
  fragment: SHADOW_FRAGMENT,
}
