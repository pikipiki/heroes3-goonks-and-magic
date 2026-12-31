import { WHOLE_SCREEN } from './finish-shaders.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const ENLARGE = `#version 300 es
precision highp float;
uniform highp sampler2D u_picture;
uniform sampler2D u_shape;
uniform float u_crisp;
out vec4 o_colour;

const ivec2 STEPS[12] = ivec2[](
  ivec2(0, -1), ivec2(1, -1), ivec2(-1, 0), ivec2(0, 0), ivec2(1, 0), ivec2(2, 0),
  ivec2(-1, 1), ivec2(0, 1), ivec2(1, 1), ivec2(2, 1), ivec2(0, 2), ivec2(1, 2)
);

void followEdge(
  inout vec2 direction, inout float strength, float weight,
  float above, float left, float middle, float right, float below
) {
  vec2 slope = vec2(right - left, below - above);
  vec2 largest = max(abs(vec2(right, below) - middle), abs(middle - vec2(left, above)));
  vec2 share = clamp(abs(slope) / max(max(largest.x, largest.y), 1e-4), 0., 1.);
  direction += slope * weight;
  strength += dot(share * share, vec2(weight));
}

vec4 enlarge(vec2 place) {
  vec2 corner = floor(place - .5);
  vec2 inner = place - .5 - corner;
  ivec2 last = textureSize(u_picture, 0) - 1;
  vec2 size = vec2(last + 1);
  vec4 colours[12];
  float lights[12];
  for (int index = 0; index < 12; index++) {
    ivec2 pixel = clamp(ivec2(corner) + STEPS[index], ivec2(0), last);
    float shape = texture(u_shape, (vec2(pixel) + .5) / size).r;
    vec4 colour = vec4(texelFetch(u_picture, pixel, 0).rgb * shape, shape);
    colours[index] = colour;
    lights[index] = dot(colour, vec4(.3, .6, .1, .5));
  }
  vec2 direction = vec2(0.);
  float strength = 0.;
  followEdge(direction, strength, (1. - inner.x) * (1. - inner.y),
    lights[0], lights[2], lights[3], lights[4], lights[7]);
  followEdge(direction, strength, inner.x * (1. - inner.y),
    lights[1], lights[3], lights[4], lights[5], lights[8]);
  followEdge(direction, strength, (1. - inner.x) * inner.y,
    lights[3], lights[6], lights[7], lights[8], lights[10]);
  followEdge(direction, strength, inner.x * inner.y,
    lights[4], lights[7], lights[8], lights[9], lights[11]);
  float force = dot(direction, direction);
  direction = force < 3e-5 ? vec2(1., 0.) : direction * inversesqrt(force);
  strength *= .5;
  strength *= strength;
  float stretch = 1. / max(abs(direction.x), abs(direction.y));
  vec2 scale = vec2(1. + (stretch - 1.) * strength, 1. - .5 * strength);
  float lobe = .5 - .29 * strength;
  vec4 sharp = vec4(0.);
  vec4 soft = vec4(0.);
  float sharpTotal = 0.;
  float softTotal = 0.;
  for (int index = 0; index < 12; index++) {
    vec2 offset = vec2(STEPS[index]) - inner;
    vec2 turned = vec2(dot(offset, direction), dot(offset, vec2(-direction.y, direction.x)));
    turned *= scale;
    float distance = min(dot(turned, turned), 1. / lobe);
    float first = .4 * distance - 1.;
    float second = lobe * distance - 1.;
    float weight = (1.5625 * first * first - .5625) * second * second;
    float around = exp(-.8 * dot(offset, offset));
    sharp += colours[index] * weight;
    sharpTotal += weight;
    soft += colours[index] * around;
    softTotal += around;
  }
  vec4 least = min(min(colours[3], colours[4]), min(colours[7], colours[8]));
  vec4 most = max(max(colours[3], colours[4]), max(colours[7], colours[8]));
  sharp = clamp(sharp / sharpTotal, least, most);
  vec3 detail = (sharp.rgb - soft.rgb / softTotal) * u_crisp;
  detail *= smoothstep(.6, 1., soft.a / softTotal);
  vec3 highest = mix(most.rgb, vec3(sharp.a), .2);
  return vec4(clamp(sharp.rgb + detail, least.rgb * .8, highest), sharp.a);
}

void main() {
  vec2 place = gl_FragCoord.xy * .5;
  vec4 colour = enlarge(place);
  vec3 plain = texelFetch(u_picture, ivec2(place), 0).rgb;
  o_colour = colour.a > .03 ? vec4(colour.rgb / colour.a, colour.a) : vec4(plain, colour.a);
}`

export const ENLARGE_SHADER: ShaderSource = {
  vertex: WHOLE_SCREEN,
  fragment: ENLARGE,
}
