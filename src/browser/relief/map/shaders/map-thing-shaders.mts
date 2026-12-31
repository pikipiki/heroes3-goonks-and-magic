import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { MAP_AIR } from './map-air.mjs'
import { MAP_WATER } from './map-water.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const THING_INPUTS = `
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_foot;
layout(location = 2) in vec4 a_box;
layout(location = 3) in vec4 a_tile;
layout(location = 4) in vec4 a_flat;
out vec2 v_pixel;
out vec2 v_flat;
out float v_opacity;
flat out vec4 v_tile;
flat out float v_page;
flat out float v_cut;

void sendPicture() {
  vec2 share = vec2(a_corner.x, 1. - a_corner.y);
  v_pixel = a_tile.xy + share * a_tile.zw;
  v_flat = a_flat.xy + share * a_box.zw;
  v_tile = vec4(a_tile.xy + .5, a_tile.xy + a_tile.zw - .5);
  v_page = a_foot.w;
  v_opacity = a_foot.z;
  v_cut = a_flat.w;
}
`

const PICTURE = `
in vec2 v_pixel, v_flat;
in float v_opacity;
flat in vec4 v_tile;
flat in float v_page;
flat in float v_cut;
uniform highp sampler2DArray u_sprites;
vec4 paintOf(vec2 pixel) {
  return texture(u_sprites, vec3(clamp(pixel, v_tile.xy, v_tile.zw) / 2048., v_page));
}
`

const PAINTED_SMOKE = `
in float v_height;
float underSmoke() {
  return 1. - step(1., v_cut) * smoothstep(v_cut, v_cut + 9., v_height);
}
`

const STANDING_VERTEX = `${SCENE_HEADER}${THING_INPUTS}
out vec3 v_point;
out float v_height;
void main() {
  sendPicture();
  vec2 local = a_box.xy + a_corner * a_box.zw;
  v_point = vec3(a_foot.x, 0., a_foot.y) + u_right.xyz * local.x + u_upward.xyz * local.y;
  v_height = local.y;
  gl_Position = toScreen(v_point);
}`

const STANDING_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}${PICTURE}${PAINTED_SMOKE}
in vec3 v_point;
out vec4 o_colour;

vec2 slopeAt() {
  vec2 slope = vec2(0.);
  for (int count = 1; count < 3; count++) {
    float reach = float(count) * 2.;
    slope.x += paintOf(v_pixel - vec2(reach, 0.)).a - paintOf(v_pixel + vec2(reach, 0.)).a;
    slope.y += paintOf(v_pixel + vec2(0., reach)).a - paintOf(v_pixel - vec2(0., reach)).a;
  }
  return slope * -.32;
}

void main() {
  vec4 paint = paintOf(v_pixel);
  float body = smoothstep(.25, .7, paint.a) * seenAt(v_flat) * underSmoke();
  if (.02 > body) discard;
  vec3 colour = paint.rgb / max(paint.a, .01);
  vec3 raw = colour * colour;
  bool isHigh = u_upward.w > .5;
  vec2 slope = isHigh ? slopeAt() : vec2(0.);
  float front = sqrt(max(.08, 1. - dot(slope, slope)));
  vec3 facing = normalize(u_right.xyz * slope.x + u_upward.xyz * slope.y - u_forward.xyz * front);
  float sun = smoothstep(-.35, .9, dot(facing, u_sun.xyz)) * cloudShade(v_point.xz);
  float foot = mix(.68, 1., smoothstep(-2., 18., v_height));
  vec3 light = u_shadeColour.rgb * (1.2 + .3 * facing.y) + u_sunColour.rgb * sun * .68;
  light = light * foot + lampLight(v_point, facing, .5);
  colour = raw * light;
  if (isHigh) {
    vec2 towards = vec2(sign(dot(u_sun.xyz, u_right.xyz)) * 1.4, -1.3);
    float edge = 1. - paintOf(v_pixel + towards).a;
    colour += u_sunColour.rgb * edge * (raw + .06) * .36;
  }
  float shown = body * v_opacity;
  o_colour = vec4(colour * shown, shown);
}`

const FLAT_VERTEX = `${SCENE_HEADER}${THING_INPUTS}
flat out float v_bright;
void main() {
  sendPicture();
  v_bright = a_flat.z;
  gl_Position = toScreen(vec3(v_flat.x, 0., v_flat.y));
}`

const FLAT_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}${PICTURE}
flat in float v_bright;
out vec4 o_colour;
uniform sampler2D u_shade;
uniform vec2 u_size;

vec3 bedAt(vec2 shift) {
  vec4 paint = paintOf(v_pixel + shift * .4);
  return paint.rgb / max(paint.a, .01);
}
${MAP_WATER}
void main() {
  vec4 paint = paintOf(v_pixel);
  float shown = paint.a * v_opacity * seenAt(v_flat);
  if (.02 > shown) discard;
  vec3 colour = paint.rgb / max(paint.a, .01);
  float shade = texture(u_shade, gl_FragCoord.xy / u_size).r;
  vec3 point = vec3(v_flat.x, 0., v_flat.y);
  float sun = u_sun.y * cloudShade(v_flat) * (1. - shade);
  vec3 light = u_shadeColour.rgb * (1. - shade * .3) + u_sunColour.rgb * sun;
  vec3 lamp = lampLight(point, vec3(0., 1., 0.), .5);
  light = mix(light + lamp, vec3(1.7), v_bright);
  vec3 lit = colour * colour * light;
  float water = v_cut * waterIn(colour);
  if (water > .01) {
    vec4 tiles = shoreTiles(v_flat);
    tiles.g = max(tiles.g, .5);
    lit = mix(lit, waterAt(v_flat, tiles, sun, lamp), water);
  }
  o_colour = vec4(lit * shown, shown);
}`

const SHADOW_VERTEX = `${SCENE_HEADER}${THING_INPUTS}
uniform vec3 u_cast;
out float v_height;
void main() {
  sendPicture();
  vec2 local = a_box.xy + a_corner * a_box.zw;
  v_height = local.y;
  vec3 point = vec3(a_foot.x + local.x, 0., a_foot.y);
  point.xz += u_cast.xy * max(local.y, 0.);
  v_opacity *= u_cast.z * mix(1., .6, a_corner.y);
  gl_Position = toScreen(point);
}`

const SHADOW_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}${PICTURE}${PAINTED_SMOKE}
out vec4 o_colour;
void main() {
  float shade = 0.;
  for (int count = 0; count < 4; count++) {
    vec2 offset = vec2(count < 2 ? -1.2 : 1.2, count % 2 == 0 ? -1.2 : 1.2);
    shade += paintOf(v_pixel + offset).a * .25;
  }
  o_colour = vec4(shade * v_opacity * seenAt(v_flat) * underSmoke());
}`

export const STANDING_SHADER: ShaderSource = {
  vertex: STANDING_VERTEX,
  fragment: STANDING_FRAGMENT,
}

export const FLAT_SHADER: ShaderSource = {
  vertex: FLAT_VERTEX,
  fragment: FLAT_FRAGMENT,
}

export const THING_SHADOW_SHADER: ShaderSource = {
  vertex: SHADOW_VERTEX,
  fragment: SHADOW_FRAGMENT,
}
