import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { TOWN_AIR } from './town-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const SHADOW_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_place;
layout(location = 2) in vec4 a_size;
layout(location = 3) in vec4 a_area;
uniform vec3 u_cast;
out vec2 v_pixel;
out float v_height;
flat out vec4 v_area;
void main() {
  vec3 point = a_place.xyz;
  point.x += (a_corner.x - .5) * a_size.x + u_cast.x * a_corner.y * a_size.y;
  point.z += u_cast.y * a_corner.y * a_size.y;
  v_height = a_corner.y;
  v_pixel = a_area.xy + vec2(a_corner.x, 1. - a_corner.y) * a_area.zw;
  v_area = a_area;
  bool isFlat = a_place.w < .5 && a_size.z >= 1.;
  gl_Position = isFlat ? toScreen(point) : vec4(2., 2., 2., 1.);
}`

const SHADOW_FRAGMENT = `${SCENE_HEADER}
in vec2 v_pixel;
in float v_height;
flat in vec4 v_area;
out vec4 o_colour;
uniform sampler2D u_colours;
uniform vec2 u_atlasSize;
uniform vec3 u_cast;

float shapeAt(vec2 step) {
  vec2 place = clamp(v_pixel + step, v_area.xy - 2., v_area.xy + v_area.zw + 2.);
  return texture(u_colours, place / u_atlasSize, 1. + v_height * 2.5).a;
}

void main() {
  float blur = 1. + v_height * 5.;
  float shade = shapeAt(vec2(0.)) * 2. + shapeAt(vec2(blur, 0.)) + shapeAt(vec2(-blur, 0.));
  shade = (shade + shapeAt(vec2(0., blur)) + shapeAt(vec2(0., -blur))) / 6.;
  shade *= u_cast.z * (1. - .55 * v_height);
  o_colour = vec4(vec3(.004, .006, .014) * shade, shade);
}`

const BUILDING_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_place;
layout(location = 2) in vec4 a_size;
layout(location = 3) in vec4 a_area;
out vec2 v_pixel;
out vec2 v_corner;
out vec3 v_point;
out float v_distance;
flat out vec4 v_area;
flat out vec4 v_state;
void main() {
  v_point = a_place.xyz + vec3((a_corner.x - .5) * a_size.x, a_corner.y * a_size.y, 0.);
  if (1.5 < a_place.w && a_place.w < 2.5) v_point.y += sin(TIME * .5) * 10.;
  v_corner = a_corner;
  v_pixel = a_area.xy + vec2(a_corner.x, 1. - a_corner.y) * a_area.zw;
  v_area = vec4(a_area.xy, a_area.xy + a_area.zw);
  v_state = vec4(a_place.w, a_size.z, a_size.w, 0.);
  gl_Position = toScreen(v_point);
  v_distance = gl_Position.w;
}`

const BUILDING_FRAGMENT = `${SCENE_HEADER}${TOWN_AIR}
in vec2 v_pixel;
in vec2 v_corner;
in vec3 v_point;
in float v_distance;
flat in vec4 v_area;
flat in vec4 v_state;
out vec4 o_colour;
uniform sampler2D u_colours, u_relief, u_windows;
uniform vec2 u_atlasSize;

vec4 colourAt(vec2 pixel) {
  return texture(u_colours, clamp(pixel, v_area.xy - 1., v_area.zw + 1.) / u_atlasSize);
}

vec3 daylight(vec3 relief) {
  vec2 slope = relief.xy * 2. - 1.;
  vec3 facing = normalize(vec3(slope, -sqrt(max(.04, 1. - dot(slope, slope)))));
  vec3 painted = normalize(vec3(-.45, .55, -.7));
  vec3 sun = normalize(mix(painted, vec3(u_sun.x * 1.5, u_sun.y, -.45), .6));
  float lit = smoothstep(-.35, 1., dot(facing, sun));
  float hollow = mix(relief.z, 1., .55);
  float behind = smoothstep(-.1, .7, u_sun.z);
  vec3 light = u_shadeColour.rgb * (1.05 + .35 * facing.y);
  light += u_sunColour.rgb * (.14 + .74 * lit) * mix(1., .55, behind) * cloudShade(v_point);
  return (light + lampLight(v_point, facing, .35)) * hollow;
}

vec3 windowLight(vec3 paint) {
  vec3 pane = texture(u_windows, v_pixel / u_atlasSize).rgb;
  float number = pane.g;
  float evening = smoothstep(.22 + number * .35, .62 + number * .35, NIGHT);
  float fire = .88 + .12 * sin(TIME * (3. + number * 5.) + number * 60.);
  float brightness = dot(paint, vec3(.35, .5, .15));
  float bars = mix(1., .12 + 1.6 * brightness, pane.b);
  float force = clamp(pane.r * bars, 0., 1.);
  return mix(vec3(1.5, .4, .05), vec3(3.4, 1.95, .72), force * force) * force * evening * fire;
}

float outlineAt() {
  float outside = 0.;
  for (int turn = 0; turn < 8; turn++) {
    float angle = float(turn) * .785;
    vec2 step = vec2(cos(angle), sin(angle)) * 1.6;
    outside = max(outside, 1. - colourAt(v_pixel + step).a);
  }
  return outside;
}

void main() {
  float kind = v_state.x;
  bool isBuilding = kind < .5 || 2.5 < kind;
  bool isGate = 1.5 < kind && kind < 2.5;
  vec4 paint = colourAt(v_pixel);
  float cloth = smoothstep(.1, .24, paint.b - paint.r) * smoothstep(.2, .05, abs(paint.r - paint.g));
  cloth *= kind < .5 ? 1. : 0.;
  float wave = sin(v_pixel.x * .55 + v_pixel.y * .22 - TIME * 4.2 + v_point.x * .02);
  vec3 waving = colourAt(v_pixel + vec2(wave * .5, 0.)).rgb;
  paint.rgb = mix(paint.rgb, waving, .7 * step(.2, cloth));
  float size = max(length(dFdx(v_pixel)), length(dFdy(v_pixel)));
  float shape = clamp((paint.a - .5) / clamp(size * .9, .25, 1.) + .5, 0., 1.);
  if (!isBuilding) shape = paint.a;

  float built = v_state.y;
  float rough = (texture(u_noise, v_point.xy / 420.).b - .5) * .16;
  float missing = built * 1.2 - .05 - v_corner.y - rough;
  if (built < 1.) shape *= step(0., missing);
  if (shape < .02) discard;

  vec3 colour = paint.rgb * paint.rgb;
  if (.5 < kind && kind < 1.5) {
    colour = mix(vec3(dot(colour, vec3(.35, .5, .15))), colour, .74) * vec3(.9, .82, .86);
  }
  vec3 raw = colour;
  colour *= daylight(texture(u_relief, v_pixel / u_atlasSize).rgb) * (1. + cloth * wave * .22);
  if (isGate) {
    vec3 gold = raw * vec3(1., .82, .45) * (.25 + .9 * NIGHT) * (.8 + .2 * sin(TIME * 1.3));
    colour = raw * (u_shadeColour.rgb * 1.3 + u_sunColour.rgb * .85) + gold;
  }
  if (isBuilding) {
    vec2 towardsSun = vec2(sign(u_sun.x) * 1.3, -1.1);
    float edge = shape * (1. - colourAt(v_pixel + towardsSun).a);
    float behind = smoothstep(-.1, .7, u_sun.z);
    colour += u_sunColour.rgb * edge * (.1 + .75 * behind) * (raw + .12);
    colour += windowLight(paint.rgb) * (1. - cloth);
    colour *= mix(.62, 1., smoothstep(0., .1, v_corner.y));
  }
  if (2.5 < kind) {
    float crystal = smoothstep(.04, .16, min(paint.g, paint.b) - paint.r) * smoothstep(.55, .8, paint.b);
    colour += vec3(.25, 1.5, 1.9) * crystal * (.25 + 1.3 * NIGHT) * (.8 + .2 * sin(TIME * 2.4 + v_point.x));
  }
  if (built < 1.) colour += vec3(4.2, 2., .45) * smoothstep(.09, 0., missing);
  if (.01 < v_state.z) {
    colour += vec3(1.7, 1.1, .32) * outlineAt() * v_state.z + raw * vec3(.5, .36, .14) * v_state.z;
  }
  o_colour = vec4(withHaze(colour, v_distance) * shape, shape);
}`

const SPARK_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec4 a_place;
layout(location = 1) in vec4 a_colour;
uniform float u_height;
out vec4 v_colour;
void main() {
  v_colour = a_colour;
  gl_Position = toScreen(a_place.xyz);
  float size = a_place.w * u_height * .5 * u_lens.y / max(gl_Position.w, 1.);
  gl_PointSize = clamp(size, 1., 64.);
}`

const SPARK_FRAGMENT = `${SCENE_HEADER}
in vec4 v_colour;
out vec4 o_colour;
void main() {
  float light = max(0., 1. - length(gl_PointCoord * 2. - 1.));
  o_colour = vec4(v_colour.rgb * light * (.4 + light), light * v_colour.a);
}`

export const SHADOW_SHADER: ShaderSource = {
  vertex: SHADOW_VERTEX,
  fragment: SHADOW_FRAGMENT,
}

export const BUILDING_SHADER: ShaderSource = {
  vertex: BUILDING_VERTEX,
  fragment: BUILDING_FRAGMENT,
}

export const SPARK_SHADER: ShaderSource = {
  vertex: SPARK_VERTEX,
  fragment: SPARK_FRAGMENT,
}
