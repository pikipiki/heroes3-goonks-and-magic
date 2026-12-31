import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { MAP_AIR } from './map-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const WEATHER_VERTEX = `${SCENE_HEADER}${MAP_AIR}
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_drop;
uniform sampler2D u_ground;
out vec2 v_place;
flat out float v_kind;
flat out float v_shown;
flat out float v_seed;

void main() {
  v_place = a_corner * 2. - 1.;
  v_seed = a_drop.w;
  float distance = u_place.y / max(-u_forward.y, .1);
  float reach = exp2(ceil(log2(distance * 1.1) * 2.) * .5);
  vec2 centre = u_place.xz + u_forward.xz * distance;
  vec2 ground = centre + (fract(a_drop.xy - centre / reach) - .5) * reach;
  vec3 soil = textureLod(u_ground, ground / 2048., 5.).rgb;
  float seen = smoothstep(.9, 1., tilesAt(ground).r);
  float dry = 1. - smoothstep(.1, .3, tilesAt(ground).g);
  float snow = smoothstep(.5, .62, dot(soil, vec3(.334))) * (1. - smoothstep(.04, .12, soil.r - soil.b));
  float green = smoothstep(.02, .06, soil.g - max(soil.r, soil.b)) * dry;
  float swamp = green * smoothstep(-.02, .04, soil.b - soil.r);
  float front = textureLod(u_noise, ground / 2900. + TIME * .0025, 0.).b;
  float shower = green * smoothstep(.36, .5, front + swamp * .1);
  bool isMist = .93 < a_drop.w;
  float size = distance * .0028;
  vec3 point = vec3(ground.x, 0., ground.y);
  vec2 shape;
  if (isMist) {
    v_kind = 2.;
    float turn = fract(TIME * .02 + a_drop.z);
    v_shown = max(swamp, snow * .5) * sin(turn * 3.1416) * .3;
    point.xz += vec2(turn - .5, .2 * turn) * 120.;
    point.y = 14.;
    shape = v_place * vec2(105., 42.);
  } else if (shower < snow) {
    v_kind = 0.;
    float fall = fract(TIME * .085 + a_drop.z);
    v_shown = snow * smoothstep(0., .15, fall) * (1. - smoothstep(.9, 1., fall)) * .85;
    float sway = TIME * .9 + a_drop.w * 40.;
    point += vec3(sin(sway) * 7. + fall * 26., 130. * (1. - fall), cos(sway * .7) * 5.);
    shape = v_place * size * (.7 + .8 * fract(a_drop.w * 17.));
  } else {
    v_kind = 1.;
    float fall = fract(TIME * 1.15 + a_drop.z);
    v_shown = shower * .65;
    point += vec3(fall * 16., 170. * (1. - fall), 0.);
    shape = vec2(v_place.x * size * .45 - v_place.y * size * .8, v_place.y * size * 8.);
  }
  v_shown *= seen;
  point += u_right.xyz * shape.x + u_upward.xyz * shape.y;
  gl_Position = v_shown < .01 ? vec4(2., 2., 2., 1.) : toScreen(point);
}`

const WEATHER_FRAGMENT = `${SCENE_HEADER}${MAP_AIR}
in vec2 v_place;
flat in float v_kind;
flat in float v_shown;
flat in float v_seed;
uniform vec3 u_hero;
out vec4 o_colour;

void main() {
  float thick = 1. - smoothstep(.2, 1., length(v_place));
  vec3 day = u_shadeColour.rgb * 1.1 + u_sunColour.rgb * .45;
  vec3 colour = mix(day * vec3(.2, .27, .4), day * 1.7, smoothstep(.25, .65, thick));
  if (v_kind > 1.5) {
    float cloud = texture(u_noise, v_place * vec2(.16, .07) + v_seed * 5. + TIME * .008).b;
    thick *= smoothstep(.3, .75, cloud);
    colour = day * .6;
  } else if (v_kind > .5) {
    thick = (1. - abs(v_place.x)) * (1. - v_place.y * v_place.y);
    colour = day * vec3(1.15, 1.3, 1.5);
  }
  float apart = distance(gl_FragCoord.xy, u_hero.xy) / u_hero.z;
  thick *= v_shown * mix(.2, 1., smoothstep(.5, 1.1, apart));
  if (.004 > thick) discard;
  o_colour = vec4(colour * thick, thick);
}`

export const MAP_WEATHER_SHADER: ShaderSource = {
  vertex: WEATHER_VERTEX,
  fragment: WEATHER_FRAGMENT,
}
