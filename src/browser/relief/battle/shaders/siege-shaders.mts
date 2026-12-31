import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const PIECE_INPUTS = `
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_line;
layout(location = 2) in vec4 a_state;
layout(location = 3) in vec4 a_tile;
out vec3 v_point;
out vec2 v_share;
flat out vec4 v_tile, v_state;
flat out vec3 v_facing;

vec3 pointOf() {
  vec2 foot = mix(a_line.xy, a_line.zw, a_corner.x);
  float height = a_corner.y * a_state.x;
  bool isFlat = a_state.w > 2.5;
  v_share = a_corner;
  v_tile = a_tile;
  v_state = a_state;
  vec2 along = normalize(a_line.zw - a_line.xy);
  v_facing = isFlat ? vec3(0., 1., 0.) : vec3(-along.y, 0., along.x);
  if (a_state.w > 3.5) return vec3(foot.x, 0., foot.y - height);
  return isFlat ? vec3(foot.x - height, .5, foot.y) : vec3(foot.x, height, foot.y);
}
`

const PIECE_VERTEX = `${SCENE_HEADER}${FIELD_AIR}${PIECE_INPUTS}
void main() {
  v_point = pointOf();
  gl_Position = toField(v_point);
}`

const SHADOW_VERTEX = `${SCENE_HEADER}${FIELD_AIR}${PIECE_INPUTS}
uniform vec3 u_cast;
out float v_dark;
void main() {
  v_point = pointOf();
  vec3 ground = vec3(v_point.x + u_cast.x * v_point.y, 0., v_point.z + u_cast.y * v_point.y);
  v_dark = u_cast.z * a_state.z * (a_state.w > 2.5 ? 0. : mix(1., .6, a_corner.y));
  gl_Position = toField(ground);
}`

const PIECE_PAINT = `
in vec3 v_point;
in vec2 v_share;
flat in vec4 v_tile, v_state;
uniform sampler2D u_fort;
uniform vec2 u_sheet;

vec4 pictureAt(vec2 share) {
  vec2 pixel = v_tile.xy + clamp(share, vec2(.01), vec2(.99)) * v_tile.zw;
  return texture(u_fort, pixel / u_sheet);
}

vec4 wallPaint() {
  float along = fract(v_point.z / v_tile.z);
  return pictureAt(vec2(along, 1. - v_share.y));
}

vec4 woodPaint() {
  float plank = v_share.x * 6.;
  float grain = texture(u_noise, vec2(plank * .13, v_share.y * .5)).b;
  float gap = smoothstep(.0, .09, abs(fract(plank) - .5) * -1. + .5);
  vec3 colour = vec3(.42, .27, .14) * (.75 + grain * .5) * mix(.35, 1., gap);
  float band = step(abs(abs(v_share.y - .5) - .24), .045);
  colour = mix(colour, vec3(.4, .43, .46) * (.8 + grain * .4), band);
  return vec4(colour, 1.);
}

float brokenAt() {
  float place = v_point.z + v_point.x * .7;
  float coarse = texture(u_noise, vec2(place / 90., .31)).b;
  float fine = texture(u_noise, vec2(place / 24., .67)).b;
  float edge = v_state.y + (coarse - .5) * .5 + (fine - .5) * .22;
  return v_state.y > .99 ? 1. : 1. - smoothstep(edge - .015, edge + .015, v_share.y);
}

vec4 paintOf() {
  bool isPicture = .5 > abs(v_state.w - 1.) || v_state.w > 3.5;
  vec4 paint = v_state.w > 1.5 ? woodPaint() : wallPaint();
  paint = isPicture ? pictureAt(vec2(v_share.x, 1. - v_share.y)) : paint;
  float hole = texture(u_noise, v_share * .23 + .4).b;
  float bridge = v_state.y > .99 ? 1. : smoothstep(.42, .45, hole);
  float standing = .5 > abs(v_state.w - 3.) ? bridge : brokenAt();
  return paint * standing;
}
`

const PIECE_FRAGMENT = `${SCENE_HEADER}${FIELD_AIR}
flat in vec3 v_facing;
out vec4 o_colour;
${PIECE_PAINT}
void main() {
  vec4 paint = paintOf();
  float body = smoothstep(.3, .7, paint.a);
  if (.02 > body) discard;
  vec3 colour = paint.rgb / max(paint.a, .01);
  vec3 raw = colour * colour;
  float worn = v_state.y > .99 ? 1. : .72;
  float sun = smoothstep(-.5, 1., dot(v_facing, u_sun.xyz)) * cloudShade(v_point.xz);
  float foot = mix(.55, 1., smoothstep(0., 30., v_point.y + (v_state.w > 2.5 ? 30. : 0.)));
  vec3 light = mix(u_shadeColour.rgb, vec3(u_shadeColour.g), .6) * 2.3 + u_sunColour.rgb * (.35 + sun * .7);
  light = light * foot * worn + spellLight(v_point, v_facing, .4);
  float shown = body * v_state.z;
  o_colour = vec4(raw * light * shown, shown);
}`

const SHADOW_FRAGMENT = `${SCENE_HEADER}
uniform sampler2D u_noise;
in float v_dark;
out vec4 o_colour;
${PIECE_PAINT}
void main() {
  o_colour = vec4(vec3(0.), smoothstep(.3, .7, paintOf().a) * v_dark);
}`

export const SIEGE_SHADER: ShaderSource = {
  vertex: PIECE_VERTEX,
  fragment: PIECE_FRAGMENT,
}

export const SIEGE_SHADOW_SHADER: ShaderSource = {
  vertex: SHADOW_VERTEX,
  fragment: SHADOW_FRAGMENT,
}
