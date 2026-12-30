import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const VERSION = '#version 300 es'

export const WHOLE_SCREEN = `${VERSION}
layout(location = 0) in vec2 a_corner;
out vec2 v_place;
void main() {
  v_place = a_corner;
  gl_Position = vec4(a_corner * 2. - 1., 0., 1.);
}`

const BLUR = `${VERSION}
precision highp float;
in vec2 v_place;
out vec4 o_colour;
uniform sampler2D u_picture;
uniform vec2 u_step;
uniform float u_least;

vec3 brightPart(vec2 place) {
  vec3 colour = min(texture(u_picture, place).rgb, vec3(12.));
  if (u_least > 0.) {
    float strongest = max(colour.r, max(colour.g, colour.b));
    colour *= max(0., strongest - u_least) / max(strongest, 1e-3);
  }
  return colour;
}

void main() {
  vec3 near = brightPart(v_place + u_step * 1.385) + brightPart(v_place - u_step * 1.385);
  vec3 far = brightPart(v_place + u_step * 3.231) + brightPart(v_place - u_step * 3.231);
  o_colour = vec4(brightPart(v_place) * .227 + near * .316 + far * .0705, 1.);
}`

const RAYS = `${VERSION}
precision highp float;
in vec2 v_place;
out vec4 o_colour;
uniform sampler2D u_picture;
uniform vec2 u_from;

void main() {
  vec2 stride = (u_from - v_place) / 18. * .75;
  float start = fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 437.5);
  vec2 place = v_place + stride * start;
  vec3 light = vec3(0.);
  float weight = 1.;
  float total = 0.;
  for (int count = 0; count < 18; count++) {
    vec3 colour = texture(u_picture, clamp(place, .002, .998)).rgb;
    light += max(colour - .55, 0.) * weight;
    total += weight;
    weight *= .93;
    place += stride;
  }
  o_colour = vec4(min(light / total, vec3(3.)), 1.);
}`

const PICTURE = `${VERSION}
precision highp float;
in vec2 v_place;
out vec4 o_colour;
uniform sampler2D u_scene, u_soft, u_nearHalo, u_farHalo, u_rays;
uniform vec2 u_pixel;
uniform vec3 u_rayColour;
uniform float u_high, u_night, u_wide, u_sharpHeight, u_sharpSpan;

const vec3 GREY = vec3(.3, .59, .11);

float filmCurve(float light) {
  float scaled = light * .92;
  float low = (scaled * (2.2 * scaled + .03)) / (scaled * (2.2 * scaled + .59) + .14);
  float high = 1. - exp(-max(light - .55, 0.) * .92);
  return light < .55 ? low : min(.985, .5774 + .4076 * high);
}

vec3 film(vec3 colour) {
  colour *= 1.1;
  colour = max(mix(vec3(dot(colour, GREY)), colour, 1.07), 0.);
  float strongest = max(colour.r, max(colour.g, colour.b));
  vec3 sameHue = colour * (filmCurve(strongest) / max(strongest, 1e-4));
  vec3 separate = vec3(filmCurve(colour.r), filmCurve(colour.g), filmCurve(colour.b));
  return mix(sameHue, separate, .22);
}

vec3 toWideColours(vec3 colour) {
  return vec3(
    dot(colour, vec3(.8225, .1774, 0.)),
    dot(colour, vec3(.0332, .9669, 0.)),
    dot(colour, vec3(.0171, .0724, .9108))
  );
}

vec3 sharpen(vec3 colour) {
  vec2 across = vec2(u_pixel.x, 0.);
  vec2 upward = vec2(0., u_pixel.y);
  vec3 around = texture(u_scene, v_place + across).rgb + texture(u_scene, v_place - across).rgb;
  around += texture(u_scene, v_place + upward).rgb + texture(u_scene, v_place - upward).rgb;
  return clamp(colour + (colour - around * .25) * .12, colour * .7, colour * 1.35 + .02);
}

vec3 focusOn(vec3 colour, vec3 soft) {
  const vec3 LIGHT = vec3(.2126, .7152, .0722);
  float away = (v_place.y - u_sharpHeight) * u_sharpSpan;
  float blurred = smoothstep(.24, .56, away) + smoothstep(.24, .48, -away) * .7;
  float share = clamp(blurred, 0., 1.);
  colour = mix(colour, soft, share * .8);
  float contrast = (dot(colour, LIGHT) + .02) / (dot(soft, LIGHT) + .02);
  return colour * clamp(pow(contrast, .1 * (1. - share)), .8, 1.25);
}

vec3 addHalo(vec3 colour) {
  vec3 halo = texture(u_nearHalo, v_place).rgb * .6 + texture(u_farHalo, v_place).rgb * .95;
  colour += halo / (1. + 1.6 * max(colour.r, max(colour.g, colour.b)));
  if (u_high > .5) colour += texture(u_rays, v_place).rgb * u_rayColour;
  return colour;
}

vec3 deepen(vec3 colour) {
  float strongest = max(colour.r, max(colour.g, colour.b));
  float level = clamp(strongest, 0., 1.);
  float share = mix(.45, .28, u_night) * (1. - .85 * smoothstep(.55, .9, level));
  level = mix(level, level * level * (3. - 2. * level), share);
  return colour * level / max(strongest, 1e-3);
}

vec3 grade(vec3 colour) {
  float grey = dot(colour, GREY);
  float green = clamp((colour.g - max(colour.r, colour.b)) * 3., 0., 1.);
  colour = mix(vec3(grey), colour, 1.03 - .2 * green);
  colour.r += green * .012;
  float shade = (1. - grey) * (1. - grey);
  return colour + vec3(-.02, .01, .03) * shade + vec3(.022, .008, -.02) * grey;
}

void main() {
  vec3 colour = texture(u_scene, v_place).rgb;
  if (u_high > .5) colour = sharpen(colour);
  colour = film(addHalo(focusOn(colour, texture(u_soft, v_place).rgb)));
  if (u_wide > .5) {
    float warm = smoothstep(.76, .95, (colour.r - colour.b) / max(colour.r, .01));
    float vivid = smoothstep(.45, .9, colour.r) * warm;
    colour = mix(toWideColours(colour), colour, vivid * .75);
  }
  colour = grade(deepen(sqrt(max(colour, 0.))));
  vec2 edge = (v_place - .5) * vec2(.9, .8);
  colour *= 1. - dot(edge, edge) * .7;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5;
  o_colour = vec4(colour + grain / 255., 1.);
}`

export const BLUR_SHADER: ShaderSource = {
  vertex: WHOLE_SCREEN,
  fragment: BLUR,
}

export const RAYS_SHADER: ShaderSource = {
  vertex: WHOLE_SCREEN,
  fragment: RAYS,
}

export const PICTURE_SHADER: ShaderSource = {
  vertex: WHOLE_SCREEN,
  fragment: PICTURE,
}
