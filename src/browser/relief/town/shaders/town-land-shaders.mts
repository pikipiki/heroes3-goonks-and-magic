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
out vec3 v_point, v_facing, v_marks;
out float v_distance;
void main() {
  v_point = a_place;
  v_facing = a_facing;
  v_marks = a_tint.rgb;
  gl_Position = toTown(a_place);
  v_distance = gl_Position.w;
}`

const LAND_FRAGMENT = `${SCENE_HEADER}${TOWN_AIR}${SUN_SHADE}
in vec3 v_point, v_facing, v_marks;
in float v_distance;
out vec4 o_colour;
uniform mediump sampler2DArray u_materials;
uniform vec4 u_lower, u_upper, u_cliff, u_crest, u_path, u_liquid;

float grainAt(vec3 place, vec3 weight) {
  float across = texture(u_materials, vec3(place.zy, 4.)).g * weight.x;
  float upward = texture(u_materials, vec3(place.xz, 4.)).g * weight.y;
  return across + upward + texture(u_materials, vec3(place.xy, 4.)).g * weight.z;
}

vec3 roughen(vec3 facing, float grain, float force) {
  vec3 across = dFdx(v_point), upward = dFdy(v_point);
  vec3 first = cross(upward, facing), second = cross(facing, across);
  float side = dot(across, first);
  vec3 slope = sign(side) * (dFdx(grain) * first + dFdy(grain) * second);
  return normalize(abs(side) * facing - slope * force);
}

vec3 flowing(float depth) {
  float size = max(v_distance, 1.);
  vec2 place = v_point.xz / mix(900., size * .5, .4);
  vec2 wave = texture(u_noise, place * vec2(1.6, 1.1) + TIME * vec2(.008, -.014)).rg;
  wave += texture(u_noise, place * vec2(3.7, 2.3) + TIME * vec2(-.013, -.02)).rg - 1.;
  float slow = cloudNoise(place * .45 + TIME * vec2(.002, -.004));
  float deep = smoothstep(0., .5, depth);
  vec3 paint = u_liquid.rgb * u_liquid.rgb;
  vec3 light = u_shadeColour.rgb + u_sunColour.rgb * .45;
  if (u_liquid.a < .5) {
    float cloud;
    vec3 sky = skyColour(vec2(wave.x * .2, .16 + wave.y * .1), cloud);
    vec2 ripple = texture(u_noise, v_point.xz / vec2(520., 300.) + TIME * vec2(.02, -.05) + wave * .12).rg;
    float glint = smoothstep(.52, .8, ripple.x) * smoothstep(.4, .7, wave.y + .5);
    float foam = smoothstep(.09, .01, depth + wave.x * .07);
    vec3 water = paint * light * mix(1.7, .75, deep) * (.22 + .5 * ripple.y) + sky * (.14 + .3 * slow);
    return water + (u_sunColour.rgb + u_skyColour.rgb) * (glint * .22 + foam * .12);
  }
  if (u_liquid.a < 1.5) {
    float crust = smoothstep(.44, .6, slow + wave.x * .3 + .1 * smoothstep(.16, 0., depth));
    vec3 hot = mix(vec3(2.3, .52, .05), vec3(2.8, 1.35, .28), smoothstep(.1, .4, wave.y + .1));
    return mix(hot, vec3(.16, .025, .012), crust * .92) * (.62 + .2 * NIGHT);
  }
  float puff = cloudNoise(place * .8 + TIME * vec2(.0015, .001));
  vec3 white = paint * light * mix(.32, .8, smoothstep(.34, .66, puff));
  return white + u_hazeColour.rgb * .05;
}

void main() {
  vec3 facing = normalize(v_facing);
  vec3 weight = abs(facing) * abs(facing);
  weight /= weight.x + weight.y + weight.z;
  float far = smoothstep(6000., 22000., v_distance);
  float grain = mix(grainAt(v_point / 420., weight), grainAt(v_point / 3700., weight), far);
  float fine = texture(u_materials, vec3(v_point.xz / mix(130., 900., step(.5, far)), 4.)).g;
  float wide = cloudNoise(v_point.xz / 5200.);
  float middle = cloudNoise((v_point.xz + v_point.y * .7) / mix(900., 5200., far) + .3);
  float depth = (v_marks.g - .5) * 2.;
  float rise = (v_marks.b - .5) * 800.;
  float steep = 1. - smoothstep(.55, .82, facing.y + (middle - .5) * .5);
  vec3 ground = mix(u_lower.rgb, u_upper.rgb, smoothstep(.36, .64, wide * .5 + middle * .5));
  float soft = texture(u_noise, v_point.xz / 210.).b;
  ground *= .7 + .5 * mix(mix(soft, middle, .5), fine, u_lower.a);
  float trail = smoothstep(.62, .78, v_marks.r + (middle - .5) * .22 + (fine - .5) * .1);
  ground = mix(ground, u_path.rgb * (.72 + .4 * soft), trail * .85 * (1. - steep));
  float layer = sin(rise * .19 + middle * 5.) * .5 + .5;
  vec3 rock = u_cliff.rgb * (.55 + .75 * grain) * mix(1., .62 + .6 * layer, u_cliff.a);
  vec3 paint = mix(ground, rock, steep);
  float crest = smoothstep(0., 30., rise - u_crest.a + (middle - .5) * 90.);
  paint = mix(paint, u_crest.rgb * (.8 + .25 * soft), crest * smoothstep(.3, .62, facing.y + (grain - .5) * .6));
  float shore = smoothstep(-.32, -.03, depth);
  paint *= mix(1., .55, shore);
  float force = mix(8. + 34. * u_lower.a, 90. + 500. * far, steep) * smoothstep(40000., 9000., v_distance);
  facing = roughen(facing, grain * .7 + fine * .3, force);
  float shade = cloudShade(v_point) * sunShade(v_point + facing * (18. + v_distance * .012));
  float sun = max(dot(facing, normalize(u_sun.xyz + vec3(0., .25, 0.))), 0.);
  vec3 light = u_shadeColour.rgb * (.85 + .4 * facing.y);
  light += u_sunColour.rgb * (.16 + .9 * sun) * shade;
  light += lampLight(v_point, facing, .5);
  vec3 colour = landColour(paint * paint) * light;
  float isLava = step(.5, u_liquid.a) * step(u_liquid.a, 1.5);
  colour += vec3(1.1, .2, .02) * isLava * smoothstep(-.5, 0., depth) * .22;
  float stream = smoothstep(.022, .006, abs(texture(u_noise, vec2(v_point.x / 9000. + middle * .05, rise * .0007)).b - .5));
  float slope = smoothstep(150., 330., rise) * (1. - smoothstep(9000., 4000., v_distance));
  colour += mix(vec3(1.6, .3, .03), vec3(2.6, 1.1, .2), stream) * stream * slope * isLava;
  float wet = smoothstep(-.012, .012, depth + (fine - .5) * .03) * step(0., u_liquid.a);
  if (0. < wet) colour = mix(colour, flowing(depth), wet);
  o_colour = vec4(withHaze(colour, v_distance), 1.);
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
