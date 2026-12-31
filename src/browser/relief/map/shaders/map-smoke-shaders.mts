import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { MAP_AIR } from './map-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const PUFF = `
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_vent;
layout(location = 2) in vec4 a_puff;
out vec2 v_place;
flat out float v_age;
flat out float v_seed;
flat out float v_shown;

float sendPuff() {
  v_place = a_corner * 2. - 1.;
  v_age = fract(TIME * .045 + a_puff.z);
  v_seed = a_puff.w;
  v_shown = a_puff.y * smoothstep(0., .1, v_age) * (1. - smoothstep(.45, 1., v_age));
  v_shown *= seenAt(a_vent.xy - vec2(0., 16.));
  return a_puff.x * (7. + 30. * v_age);
}

vec3 puffCentre() {
  float drift = pow(v_age, 1.5) * 62. + sin(v_age * 9. + v_seed * 6.3) * 5. * v_age;
  vec3 vent = vec3(a_vent.x, 0., a_vent.y) + u_right.xyz * a_vent.z + u_upward.xyz * a_vent.w;
  return vent + vec3(drift, 92. * pow(v_age, .8), drift * -.3) * a_puff.x;
}
`

const PUFF_SHAPE = `
in vec2 v_place;
flat in float v_age;
flat in float v_seed;
flat in float v_shown;
out vec4 o_colour;

vec3 grainAt() {
  return texture(u_noise, v_place * .13 + vec2(v_seed, v_seed * 3.7 - v_age * .35)).rgb;
}

float thicknessOf(float grain) {
  float apart = length(v_place);
  return (1. - smoothstep(.15, .95, apart + (.5 - grain) * 1.3)) * (1. - smoothstep(.7, 1., apart));
}
`

const SMOKE_VERTEX = `${SCENE_HEADER}${MAP_AIR}${PUFF}
void main() {
  float radius = sendPuff();
  vec3 point = puffCentre();
  point += (u_right.xyz * v_place.x + u_upward.xyz * v_place.y) * radius;
  gl_Position = toScreen(point);
}`

const SMOKE_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}${PUFF_SHAPE}
uniform vec3 u_hero;

void main() {
  vec3 grain = grainAt();
  float thick = thicknessOf(grain.b) * v_shown;
  thick *= mix(.15, 1., smoothstep(.5, 1.2, distance(gl_FragCoord.xy, u_hero.xy) / u_hero.z));
  if (.01 > thick) discard;
  vec2 slope = v_place * .75 + (grain.rg - .5) * 2.4;
  float front = sqrt(max(.1, 1. - dot(slope, slope)));
  vec3 facing = normalize(u_right.xyz * slope.x + u_upward.xyz * slope.y - u_forward.xyz * front);
  float sun = smoothstep(-.5, .9, dot(facing, u_sun.xyz));
  vec3 ash = mix(vec3(.05, .046, .045), vec3(.17, .162, .158), v_age);
  vec3 colour = ash * (u_shadeColour.rgb * 1.3 + u_sunColour.rgb * sun * .9) * (.2 + 1.6 * grain.b * grain.b);
  float ember = exp(-v_age * 11.) * (.45 + .55 * NIGHT) * (.75 - .5 * v_place.y);
  colour += vec3(1.5, .36, .06) * ember * (.4 + grain.b);
  thick *= .72;
  o_colour = vec4(colour * thick, thick);
}`

const SMOKE_SHADOW_VERTEX = `${SCENE_HEADER}${MAP_AIR}${PUFF}
uniform vec3 u_cast;
void main() {
  float radius = sendPuff();
  vec3 centre = puffCentre();
  v_shown *= u_cast.z;
  vec2 ground = centre.xz + u_cast.xy * centre.y + v_place * radius;
  gl_Position = toScreen(vec3(ground.x, 0., ground.y));
}`

const SMOKE_SHADOW_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}${PUFF_SHAPE}
void main() {
  o_colour = vec4(thicknessOf(grainAt().b) * v_shown * .6);
}`

export const SMOKE_SHADER: ShaderSource = {
  vertex: SMOKE_VERTEX,
  fragment: SMOKE_FRAGMENT,
}

export const SMOKE_SHADOW_SHADER: ShaderSource = {
  vertex: SMOKE_SHADOW_VERTEX,
  fragment: SMOKE_SHADOW_FRAGMENT,
}
