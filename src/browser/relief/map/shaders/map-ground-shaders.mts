import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { MAP_AIR } from './map-air.mjs'
import { MAP_WATER } from './map-water.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const VIEW_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec2 a_corner;
out vec3 v_ray;
void main() {
  vec2 corner = a_corner * 2. - 1.;
  vec2 view = (corner - u_lens.zw) / u_lens.xy;
  v_ray = u_forward.xyz + u_right.xyz * view.x + u_upward.xyz * view.y;
  gl_Position = vec4(corner, 0., 1.);
}`

const GROUND_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}
in vec3 v_ray;
out vec4 o_colour;
uniform sampler2D u_ground, u_shade;
uniform vec2 u_size;

vec3 paintAt(vec2 ground) {
  return texture(u_ground, ground / 2048., -.4).rgb;
}

float greyAt(vec2 ground) {
  return dot(paintAt(ground), vec3(.35, .5, .15));
}

vec3 bedAt(vec2 shift) {
  return paintAt(v_ray.xz * (-u_place.y / min(v_ray.y, -1e-3)) + u_place.xz + shift);
}
${MAP_WATER}
vec3 mistAt(vec2 ground) {
  if (u_window.z > .5) return vec3(0.);
  vec2 drift = vec2(TIME * .0045, TIME * .0018);
  float cloud = texture(u_noise, ground / 1150. + drift).b;
  return u_hazeColour.rgb * .12 * (.25 + 1.2 * cloud);
}

vec3 marked(vec3 colour, vec2 ground) {
  vec2 cell = floor(ground / 32.) - u_window.xy;
  float mark = texelFetch(u_tiles, clamp(ivec2(cell), ivec2(0), ivec2(63)), 0).a;
  vec2 edge = abs(fract(ground / 32.) - .5);
  float border = smoothstep(.4, .47, max(edge.x, edge.y));
  if (mark > .8) return mix(colour, vec3(.9, .62, .14), .22 + .6 * border);
  return mark > .3 ? colour * .3 : colour;
}

void main() {
  vec3 point = u_place.xyz + v_ray * (-u_place.y / min(v_ray.y, -1e-3));
  vec2 ground = point.xz;
  float seen = seenAt(ground);
  vec3 mist = mistAt(ground) * (1. - seen);
  if (.004 > seen) {
    o_colour = vec4(mist, 1.);
    return;
  }
  vec3 paint = paintAt(ground);
  vec3 raw = paint * paint;
  raw *= .86 + .36 * texture(u_noise, ground / 900.).b + (texture(u_noise, ground / 46.).b - .5) * .22;
  float grey = greyAt(ground);
  vec2 slope = vec2(grey - greyAt(ground + vec2(2., 0.)), grey - greyAt(ground + vec2(0., 2.)));
  vec3 facing = normalize(vec3(slope.x * 1.1, 1., slope.y * 1.1));
  float shade = texture(u_shade, gl_FragCoord.xy / u_size).r;
  float sun = max(dot(facing, u_sun.xyz), 0.) * cloudShade(ground) * (1. - shade);
  vec3 lamp = lampLight(point, facing, .5);
  vec3 light = u_shadeColour.rgb * (1. - shade * .3) + u_sunColour.rgb * sun + lamp;
  vec4 tiles = shoreTiles(ground);
  vec3 colour = raw * light;
  float water = smoothstep(.08, .24, tiles.g) * waterIn(paint);
  if (water > .01) colour = mix(colour, waterAt(ground, tiles, sun, lamp), water);
  float ember = tiles.b * smoothstep(.35, .7, paint.r - paint.b);
  float heat = texture(u_noise, ground / 170. + TIME * .012).b;
  colour += raw * vec3(3.2, 1.1, .4) * ember * (.35 + heat);
  o_colour = vec4(marked(colour, ground) * seen + mist, 1.);
}`

const FOG_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}
in vec3 v_ray;
out vec4 o_colour;

float hiddenAt(vec2 ground) {
  float seen = tilesAt(ground + vec2(13., 9.)).r + tilesAt(ground - vec2(13., 9.)).r;
  seen += tilesAt(ground + vec2(9., -13.)).r + tilesAt(ground + vec2(-9., 13.)).r;
  return 1. - smoothstep(.3, .95, seen * .25);
}

vec4 starsAt(vec2 ground, float hidden) {
  vec3 colour = vec3(.004, .006, .018) + texture(u_noise, ground / 900.).b * vec3(.004, .003, .02);
  for (float layer = 0.; layer < 2.; layer += 1.) {
    vec2 place = ground / (15. + 13. * layer) + layer * 7.3 + TIME * .01 * layer;
    vec3 luck = fract(sin(vec3(dot(floor(place), vec2(127.1, 311.7)), dot(floor(place), vec2(269.5, 183.3)), dot(floor(place), vec2(74.7, 246.1)))) * 43758.5453);
    float glow = smoothstep(.09, 0., distance(fract(place), luck.xy * .7 + .15));
    float twinkle = .6 + .4 * sin(TIME * (1. + luck.z * 2.) + luck.x * 40.);
    colour += mix(vec3(.6, .72, 1.), vec3(1., .82, .66), luck.y) * glow * twinkle * smoothstep(.55, 1., luck.z);
  }
  return vec4(colour * hidden, hidden);
}

void main() {
  if (u_window.z > .5) {
    vec2 floorPlace = (u_place.xyz + v_ray * (-u_place.y / min(v_ray.y, -1e-3))).xz;
    float hidden = hiddenAt(floorPlace);
    o_colour = u_window.z > 1.5 ? starsAt(floorPlace, hidden) : vec4(0., 0., 0., hidden);
    return;
  }
  float layers = u_upward.w > .5 ? 6. : 3.;
  vec2 drift = vec2(TIME * .0045, TIME * .0018);
  vec2 towards = u_sun.xz * 70.;
  vec3 sum = vec3(0.);
  float left = 1.;
  float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (float layer = layers - 1.; layer > -.5; layer -= 1.) {
    float level = (layer + start) / layers;
    float reach = (2. + 26. * level - u_place.y) / min(v_ray.y, -1e-3);
    vec2 ground = u_place.xz + v_ray.xz * reach;
    float hidden = hiddenAt(ground);
    if (.04 > hidden) continue;
    float broad = textureLod(u_noise, ground / 1150. + drift + level * .03, 0.).b;
    float fine = textureLod(u_noise, ground / 390. - drift * 1.6 + level * .07, 0.).b;
    float cloud = broad * .68 + fine * .32;
    float cover = smoothstep(0., .42, hidden * 1.25 - level * .62 - (1. - cloud) * .62);
    float beyond = textureLod(u_noise, (ground + towards) / 1150. + drift + level * .03, 0.).b;
    float lit = clamp((cloud - beyond * .68 - fine * .32) * 3.6 + .05 * level, 0., .9);
    vec3 colour = u_hazeColour.rgb * (.08 + .1 * level) * (.25 + 1.2 * cloud);
    colour += u_sunColour.rgb * lit * .13;
    sum += colour * cover * left;
    left *= 1. - cover;
    if (.03 > left) break;
  }
  o_colour = vec4(sum, 1. - left);
}`

export const MAP_GROUND_SHADER: ShaderSource = {
  vertex: VIEW_VERTEX,
  fragment: GROUND_FRAGMENT,
}

export const MAP_FOG_SHADER: ShaderSource = {
  vertex: VIEW_VERTEX,
  fragment: FOG_FRAGMENT,
}
