import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { TOWN_AIR } from './town-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const SKY_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec2 a_corner;
out vec2 v_view;
void main() {
  vec2 corner = a_corner * 2. - 1.;
  v_view = (corner - u_lens.zw) / u_lens.xy;
  gl_Position = vec4(corner, 0., 1.);
}`

const SKY_FRAGMENT = `${SCENE_HEADER}${TOWN_AIR}
in vec2 v_view;
out vec4 o_colour;
uniform sampler2D u_far;

vec3 stars(float cloud) {
  vec2 grid = v_view * 120.;
  float chance = fract(sin(dot(floor(grid), vec2(12.98, 78.23))) * 43758.5);
  float point = smoothstep(.14, .02, length(fract(grid) - .5)) * step(.93, chance);
  float twinkle = (.6 + .4 * sin(TIME * 2. + chance * 900.)) * fract(chance * 91.);
  return vec3(1.2, 1.35, 1.7) * point * twinkle * max(NIGHT - .35, 0.) * 2.4 * (1. - cloud);
}

vec4 farLand() {
  vec2 place = vec2(512. + 1446. * v_view.x, 90. - 1446. * v_view.y);
  vec4 land = texture(u_far, clamp(place, vec2(-9999., 1.), vec2(9999., 255.)) / vec2(1024., 256.));
  vec3 light = u_shadeColour.rgb * .6 + u_sunColour.rgb * .36;
  float haze = .16 + .22 * smoothstep(.03, 0., v_view.y) * (1. - NIGHT);
  vec3 colour = mix(land.rgb * land.rgb * light, u_hazeColour.rgb * HAZE_LIGHT, haze);
  colour += heatOf(land.rgb, place / 1024.);
  return vec4(colour, land.a * smoothstep(1., 6., place.y));
}

void main() {
  float cloud;
  vec3 colour = skyColour(v_view, cloud);
  float towardsSun = max(dot(normalize(vec3(v_view, 1.)), u_sun.xyz), 0.);
  float disc = smoothstep(.99955, .9998, towardsSun) * mix(12., 5., NIGHT);
  float glow = pow(towardsSun, 700.) * .9 + pow(towardsSun, 40.) * .22;
  vec3 lights = u_sunColour.rgb * (disc + glow) * (1. - cloud * .7) + stars(cloud);
  colour += lights * u_air.y;
  vec4 land = farLand();
  o_colour = vec4(mix(colour, land.rgb, land.a), 1.);
}`

const GROUND_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec2 a_corner;
out vec3 v_point;
out float v_distance;
void main() {
  float near = max(u_place.z + 120., 300.);
  float away = near + a_corner.y * a_corner.y * (41000. - near);
  v_point = vec3((a_corner.x * 2. - 1.) * 40000., 0., away);
  gl_Position = toScreen(v_point);
  v_distance = gl_Position.w;
}`

const GROUND_FRAGMENT = `${SCENE_HEADER}${TOWN_AIR}
in vec3 v_point;
in float v_distance;
out vec4 o_colour;
uniform sampler2D u_ground;

vec3 water(vec2 place, vec3 ground) {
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

void main() {
  vec2 place = vec2(512. + 1446. * v_point.x / v_point.z, 90. + 2090916. / v_point.z);
  float shown = smoothstep(148., 172., place.y);
  if (shown < .004) discard;
  place /= vec2(1024., 1536.);
  vec4 ground = texture(u_ground, place);
  vec3 colour = landColour(ground.rgb * ground.rgb);
  vec3 sun = u_sunColour.rgb * (.45 + .55 * max(u_sun.y, 0.)) * cloudShade(v_point);
  colour *= u_shadeColour.rgb * 1.25 + sun + lampLight(v_point, vec3(0., 1., 0.), .5);
  colour += heatOf(ground.rgb, place);
  if (ground.a < .99) colour = mix(water(place, colour), colour, ground.a);
  o_colour = vec4(withHaze(colour, v_distance) * shown, shown);
}`

const MIST_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec2 a_corner;
uniform vec4 u_mist;
out vec2 v_corner;
out vec3 v_point;
void main() {
  v_corner = a_corner;
  v_point = vec3((a_corner.x * 2. - 1.) * u_mist.x * 1.4, a_corner.y * u_mist.y, u_mist.x);
  gl_Position = toScreen(v_point);
}`

const MIST_FRAGMENT = `${SCENE_HEADER}${TOWN_AIR}
in vec2 v_corner;
in vec3 v_point;
out vec4 o_colour;
uniform vec4 u_mist;
void main() {
  vec2 place = v_point.xy / u_mist.x;
  float slow = texture(u_noise, place * vec2(.55, 1.4) + vec2(TIME * .004, 0.)).b;
  float fast = texture(u_noise, place * vec2(1.7, 3.4) - vec2(TIME * .007, 0.)).b;
  float edge = smoothstep(0., .35, v_corner.y) * smoothstep(1., .35, v_corner.y);
  float share = smoothstep(.3, .78, slow * .6 + fast * .4) * edge * u_mist.z;
  o_colour = vec4((u_hazeColour.rgb * HAZE_LIGHT + u_sunColour.rgb * .1) * share, share);
}`

export const SKY_SHADER: ShaderSource = {
  vertex: SKY_VERTEX,
  fragment: SKY_FRAGMENT,
}

export const GROUND_SHADER: ShaderSource = {
  vertex: GROUND_VERTEX,
  fragment: GROUND_FRAGMENT,
}

export const MIST_SHADER: ShaderSource = {
  vertex: MIST_VERTEX,
  fragment: MIST_FRAGMENT,
}
