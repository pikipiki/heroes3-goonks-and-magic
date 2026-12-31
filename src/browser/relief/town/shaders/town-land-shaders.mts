import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { SUN_SHADE } from '../../nature/shaders/sun-shade.mjs'
import { TOWN_AIR } from './town-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const STAND = `
layout(location = 0) in vec3 a_place;
layout(location = 1) in vec3 a_facing;
layout(location = 2) in vec2 a_picture;
layout(location = 3) in vec4 a_tint;
layout(location = 4) in vec3 a_material;
layout(location = 5) in vec4 a_stand;
layout(location = 6) in vec4 a_turn;

vec3 turned(vec3 part) {
  float across = part.x * (1. - a_turn.y) + part.z * a_turn.x;
  float away = part.z * (1. - a_turn.y) - part.x * a_turn.x;
  return vec3(across, part.y, away);
}

vec3 standing(vec3 part) {
  vec3 point = turned(part) * a_stand.w;
  point.y *= 1. + a_turn.z;
  return point + a_stand.xyz;
}
`

const TOWN_DEPTH = `
vec4 toTown(vec3 point) {
  vec4 place = toScreen(point);
  place.z = place.w - 200.;
  return place;
}
`

const PLANT_VERTEX = `${SCENE_HEADER}${STAND}${TOWN_DEPTH}
out vec3 v_point, v_facing, v_tint, v_picture;
out float v_distance, v_height;
flat out vec2 v_look;
void main() {
  float breeze = TIME * 1.5 + a_stand.x * .004 + a_place.x * .013;
  vec3 sway = vec3(sin(breeze) + .5 * sin(breeze * 2.3), 0., cos(breeze * .8) * .7);
  vec3 point = standing(a_place + sway * a_tint.a * 4.5);
  v_point = point;
  v_facing = turned(a_facing) * vec3(1., sign(1. + a_turn.z), 1.);
  v_tint = a_tint.rgb * a_turn.w;
  v_picture = vec3(a_picture, a_material.x);
  v_look = a_material.yz / 255.;
  v_height = a_place.y;
  gl_Position = toTown(point);
  v_distance = gl_Position.w;
}`

const PLANT_FRAGMENT = `${SCENE_HEADER}${TOWN_AIR}${SUN_SHADE}
in vec3 v_point, v_facing, v_tint, v_picture;
in float v_distance, v_height;
flat in vec2 v_look;
out vec4 o_colour;
uniform mediump sampler2DArray u_materials;
uniform vec4 u_cover;
void main() {
  vec4 paint = texture(u_materials, v_picture);
  vec2 spread = fwidth(v_picture.xy);
  float level = max(0., log2(max(spread.x, spread.y) * 256.));
  if (paint.a * (1. + .22 * level) < .5) discard;
  bool isPlant = v_picture.z < 2.5 || abs(v_picture.z - 5.5) < 1.;
  vec3 facing = normalize(v_facing);
  vec3 towardsEye = normalize(u_place.xyz - v_point);
  vec3 raw = paint.rgb * v_tint;
  raw *= raw;
  float patches = (texture(u_noise, v_point.xz / 700.).b - .5) * .8;
  float cover = u_cover.a * v_look.y * smoothstep(.35, .75, facing.y + patches);
  raw = mix(raw, u_cover.rgb * u_cover.rgb * mix(.7, 1., paint.g), cover);
  float shade = cloudShade(v_point) * sunShade(v_point + facing * 14.);
  float towards = dot(facing, u_sun.xyz);
  float sun = isPlant ? smoothstep(-.55, 1., towards) : max(towards, 0.);
  float foot = mix(.5, 1., smoothstep(0., 46., v_height));
  vec3 light = u_shadeColour.rgb * (.8 + .4 * facing.y) * foot;
  light += u_sunColour.rgb * sun * shade * .95;
  light += lampLight(v_point, facing, isPlant ? .5 : .2);
  light += u_hazeColour.rgb * .1 * max(-towards, 0.) * foot;
  float through = pow(max(dot(-towardsEye, u_sun.xyz), 0.), 5.) * .6;
  if (isPlant) light += u_sunColour.rgb * shade * through;
  vec3 colour = raw * light * .52;
  float glow = (.35 + .9 * NIGHT) * (.55 + .45 * max(dot(facing, towardsEye), 0.));
  colour += v_tint * v_tint * v_look.x * glow * (1. + .12 * sin(TIME * 2. + v_point.x));
  o_colour = vec4(withHaze(colour, v_distance), 1.);
}`

const LAND_VERTEX = `${SCENE_HEADER}${STAND}${TOWN_DEPTH}
out vec3 v_point, v_facing;
out float v_distance;
void main() {
  v_point = a_place;
  v_facing = a_facing;
  gl_Position = toTown(a_place);
  v_distance = gl_Position.w;
}`

const LAND_FRAGMENT = `${SCENE_HEADER}${TOWN_AIR}${SUN_SHADE}
in vec3 v_point, v_facing;
in float v_distance;
out vec4 o_colour;
uniform sampler2D u_ground;

vec3 water(vec2 place) {
  vec2 ripple = place * vec2(9., 13.);
  vec2 wave = texture(u_noise, ripple + TIME * vec2(.05, -.09)).rg;
  wave += texture(u_noise, ripple * 2.1 + TIME * vec2(.03, -.15)).rg - 1.;
  vec3 below = texture(u_ground, place + wave * vec2(.007, .006)).rgb;
  float cloud;
  vec3 sky = skyColour(vec2(wave.x * .2, .16 + wave.y * .1), cloud);
  float glint = smoothstep(.3, .46, wave.x + wave.y);
  vec3 light = u_shadeColour.rgb * .8 + u_sunColour.rgb * .45;
  vec3 shine = (u_sunColour.rgb * .55 + u_skyColour.rgb * .5) * glint;
  return below * below * light + sky * .13 + shine;
}

vec3 carved(vec2 place, vec3 facing) {
  vec2 near = vec2(1.6) / vec2(1024., 1536.);
  const vec3 GREY = vec3(.35, .5, .15);
  float left = dot(texture(u_ground, place - vec2(near.x, 0.)).rgb, GREY);
  float right = dot(texture(u_ground, place + vec2(near.x, 0.)).rgb, GREY);
  float upper = dot(texture(u_ground, place - vec2(0., near.y)).rgb, GREY);
  float lower = dot(texture(u_ground, place + vec2(0., near.y)).rgb, GREY);
  return normalize(facing + vec3(left - right, 0., lower - upper) * 1.3);
}

void main() {
  float enlargement = v_point.z / 1446.;
  vec2 place = vec2(512. + v_point.x / enlargement, 90. + (1446. - v_point.y) / enlargement);
  float shown = smoothstep(148., 172., place.y);
  if (shown < .004) discard;
  place /= vec2(1024., 1536.);
  vec4 ground = texture(u_ground, place);
  vec3 facing = carved(place, normalize(v_facing));
  float shade = cloudShade(v_point) * sunShade(v_point + facing * (18. + v_distance * .012));
  vec3 sun = u_sunColour.rgb * (.45 + .55 * max(dot(facing, u_sun.xyz), 0.)) * shade;
  vec3 colour = landColour(ground.rgb * ground.rgb);
  colour *= u_shadeColour.rgb * 1.25 + sun + lampLight(v_point, facing, .5);
  colour += heatOf(ground.rgb, place);
  if (ground.a < .99) colour = mix(water(place), colour, ground.a);
  o_colour = vec4(withHaze(colour, v_distance) * shown, shown);
}`

const DEPTH_VERTEX = `#version 300 es
precision highp float;${STAND}
uniform vec4 u_sunRows[3];
out vec3 v_picture;
void main() {
  vec4 point = vec4(standing(a_place), 1.);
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

export const TOWN_PLANT_SHADER: ShaderSource = {
  vertex: PLANT_VERTEX,
  fragment: PLANT_FRAGMENT,
}

export const TOWN_LAND_SHADER: ShaderSource = {
  vertex: LAND_VERTEX,
  fragment: LAND_FRAGMENT,
}

export const TOWN_DEPTH_SHADER: ShaderSource = {
  vertex: DEPTH_VERTEX,
  fragment: DEPTH_FRAGMENT,
}
