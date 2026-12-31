import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from './field-air.mjs'
import { MOAT_SHADE } from './moat-shade.mjs'
import { SUN_SHADE } from './sun-shade.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const LAND_VERTEX = `${SCENE_HEADER}${FIELD_AIR}
layout(location = 0) in vec3 a_place;
layout(location = 1) in vec3 a_facing;
layout(location = 2) in vec2 a_picture;
layout(location = 3) in vec4 a_tint;
layout(location = 4) in vec3 a_material;
out vec3 v_point, v_facing, v_tint, v_picture;
flat out vec2 v_look;
void main() {
  float breeze = TIME * 1.7 + a_place.x * .013 + a_place.z * .017;
  vec3 sway = vec3(sin(breeze) + .5 * sin(breeze * 2.3), 0., cos(breeze * .8) * .7);
  vec3 point = a_place + sway * a_tint.a * 3.6;
  v_point = point;
  v_facing = a_facing;
  v_tint = a_tint.rgb;
  v_picture = vec3(a_picture, a_material.x);
  v_look = a_material.yz / 255.;
  gl_Position = toField(point);
}`

const LAND_FRAGMENT = `${SCENE_HEADER}${FIELD_AIR}${SUN_SHADE}
in vec3 v_point, v_facing, v_tint, v_picture;
flat in vec2 v_look;
out vec4 o_colour;
uniform mediump sampler2DArray u_materials;
uniform vec4 u_cover;
uniform vec2 u_nearFade;
uniform float u_lava;
uniform vec4 u_kept[4];

${MOAT_SHADE}
float keepClear(float shown) {
  for (int index = 0; index < 4; index++) {
    if (u_kept[index].w < 1.) continue;
    vec3 towards = u_kept[index].xyz - u_place.xyz;
    vec3 here = v_point - u_place.xyz;
    float reach = length(towards);
    float along = dot(here, towards) / (reach * reach);
    if (.475 < abs(along - .525)) continue;
    float aside = length(here - towards * along) / along / u_kept[index].w;
    float cover = smoothstep(1.15, .8, aside) * smoothstep(8., 24., (1. - along) * reach);
    shown = min(shown, 1. - cover);
  }
  return shown;
}

float sieve() {
  vec2 cell = floor(mod(gl_FragCoord.xy, 4.));
  float fine = floor(cell.y * .5) * .125 + floor(cell.x * .5) * .0625;
  return fract(dot(cell, vec2(.5, .75)) + fine);
}

vec3 roughen(vec3 facing, float grain, float level) {
  vec3 across = dFdx(v_point), upward = dFdy(v_point);
  vec3 first = cross(upward, facing), second = cross(facing, across);
  float side = dot(across, first);
  vec3 slope = sign(side) * (dFdx(grain) * first + dFdy(grain) * second);
  return normalize(abs(side) * facing - slope * 3.2 * exp(-level * .5));
}

void main() {
  if (v_point.y < -1.) discard;
  float distance = dot(v_point - u_place.xyz, u_forward.xyz);
  float shown = keepClear(smoothstep(u_nearFade.x, u_nearFade.y, distance));
  shown = clamp((shown - .5) * 6. + .5, 0., 1.);
  if (shown < 1. && shown <= sieve()) discard;
  vec3 towardsEye = normalize(u_place.xyz - v_point);
  if (12.5 < v_picture.z) {
    vec3 water = moatColour(v_tint, v_look.x, v_picture.x, towardsEye);
    o_colour = vec4(fieldHaze(water, distance), 1.);
    return;
  }
  vec4 paint = texture(u_materials, v_picture);
  vec2 spread = fwidth(v_picture.xy);
  float level = max(0., log2(max(spread.x, spread.y) * 256.));
  if (paint.a * (1. + .22 * level) < .5) discard;
  bool isPlant = v_picture.z < 2.5 || abs(v_picture.z - 5.5) < 1.;
  vec3 facing = normalize(v_facing);
  vec3 raw = paint.rgb * v_tint;
  raw *= raw;
  if (!isPlant) facing = roughen(facing, paint.g, level);
  float patches = (texture(u_noise, v_point.xz / 90.).b - .5) * .8;
  float cover = u_cover.a * v_look.y * smoothstep(.3, .72, facing.y + patches);
  raw = mix(raw, u_cover.rgb * mix(.7, 1., paint.g), cover);
  float shade = cloudShade(v_point.xz) * sunShade(v_point + facing * 2.5);
  float towards = dot(facing, u_sun.xyz);
  float sun = isPlant ? smoothstep(-.55, 1., towards) : max(towards, 0.);
  float foot = mix(.55, 1., smoothstep(0., 46., v_point.y));
  vec3 light = u_shadeColour.rgb * (.8 + .45 * facing.y) * foot * 1.15;
  light += u_sunColour.rgb * sun * shade * 1.12;
  light += spellLight(v_point, facing, isPlant ? .5 : .15) * mix(1., .45, cover);
  float front = .3 + .7 * abs(dot(facing, towardsEye));
  light += (u_shadeColour.rgb * .75 + u_sunColour.rgb * .13) * front * foot;
  light += u_hazeColour.rgb * .12 * max(-towards, 0.) * foot;
  float through = pow(max(dot(-towardsEye, u_sun.xyz), 0.), 5.) * .9;
  if (isPlant) light += u_sunColour.rgb * shade * through;
  float heat = (1. - smoothstep(0., 95., v_point.y)) * (.5 + .5 * max(.5 - facing.y, 0.));
  light += vec3(1.5, .24, .03) * heat * u_lava;
  vec3 colour = raw * light;
  float glow = (.5 + 1.3 * NIGHT) * (.55 + .45 * max(dot(facing, towardsEye), 0.));
  float pane = smoothstep(.45, .8, paint.g) * (.06 + 6.5 * NIGHT);
  glow = abs(v_picture.z - 11.) < .5 ? pane : glow;
  colour += v_tint * v_tint * v_look.x * glow * (1. + .12 * sin(TIME * 7. + v_point.x));
  o_colour = vec4(fieldHaze(colour, distance), 1.);
}`

const DEPTH_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_place;
layout(location = 2) in vec2 a_picture;
layout(location = 4) in vec3 a_material;
uniform vec4 u_sunRows[3];
out vec3 v_picture;
void main() {
  vec4 point = vec4(a_place, 1.);
  v_picture = vec3(a_picture, a_material.x);
  gl_Position = vec4(dot(u_sunRows[0], point), dot(u_sunRows[1], point), dot(u_sunRows[2], point), 1.);
}`

const DEPTH_FRAGMENT = `#version 300 es
precision mediump float;
in vec3 v_picture;
out vec4 o_colour;
uniform mediump sampler2DArray u_materials;
void main() {
  if (texture(u_materials, v_picture).a < .42) discard;
  o_colour = vec4(0.);
}`

export const LAND_SHADER: ShaderSource = {
  vertex: LAND_VERTEX,
  fragment: LAND_FRAGMENT,
}

export const LAND_DEPTH_SHADER: ShaderSource = {
  vertex: DEPTH_VERTEX,
  fragment: DEPTH_FRAGMENT,
}
