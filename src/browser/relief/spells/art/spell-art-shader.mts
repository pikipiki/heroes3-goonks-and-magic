import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const ART_VERTEX = `${SCENE_HEADER}${FIELD_AIR}
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_place;
layout(location = 2) in vec4 a_size;
layout(location = 3) in vec4 a_frame;
layout(location = 4) in vec4 a_sheet;
out vec3 v_point;
flat out vec3 v_middle, v_across, v_above, v_front;
flat out vec4 v_size, v_frame, v_sheet;
void main() {
  bool isFlat = .5 < a_frame.w;
  vec3 above = normalize(mix(vec3(0., 1., 0.), u_upward.xyz, .55));
  vec3 front = normalize(cross(u_right.xyz, above));
  front = dot(front, u_forward.xyz) < 0. ? front : -front;
  vec3 across = u_right.xyz * cos(a_place.w) + front * sin(a_place.w);
  v_front = isFlat ? vec3(0., 1., 0.) : front * cos(a_place.w) - u_right.xyz * sin(a_place.w);
  v_across = isFlat ? vec3(1., 0., 0.) : across;
  v_above = isFlat ? vec3(0., 0., -1.) : above;
  v_middle = a_place.xyz;
  v_size = a_size;
  v_frame = a_frame;
  v_sheet = a_sheet;
  vec2 corner = (a_corner - .5) * (a_size.xy + a_size.z * (isFlat ? 0. : 1.2));
  v_point = v_middle + v_across * corner.x + v_above * corner.y + v_front * a_size.z;
  gl_Position = toField(v_point - u_forward.xyz * (isFlat ? 0. : 14.));
}`

const ART_READING = `
in vec3 v_point;
flat in vec3 v_middle, v_across, v_above, v_front;
flat in vec4 v_size, v_frame, v_sheet;
out vec4 o_colour;
uniform sampler2D u_art;
const float STEPS = 14.;
const float EDGE = .125;

vec4 readFrame(float frame, vec2 place) {
  vec2 cell = vec2(mod(frame, v_sheet.x), floor(frame / v_sheet.x));
  return textureLod(u_art, (cell + place) / v_sheet.xy, 0.);
}

vec4 readArt(vec2 local) {
  vec2 place = vec2(.5 + local.x / v_size.x, .5 - local.y / v_size.y);
  vec2 inside = step(vec2(.01), place) * step(place, vec2(.99));
  vec4 now = readFrame(v_frame.x, place);
  vec4 next = readFrame(v_frame.y, place);
  float height = mix(now.a, next.a, v_frame.z) * inside.x * inside.y;
  float share = v_frame.z * next.a / max(.001, mix(now.a, next.a, v_frame.z));
  return vec4(mix(now.rgb, next.rgb, share), height);
}

float riseAt(vec2 local) {
  return max(0., (readArt(local).a - EDGE) / (1. - EDGE));
}
`

const ART_FRAGMENT = `${SCENE_HEADER}${FIELD_AIR}${ART_READING}
vec3 facingAt(vec2 local, float glow) {
  vec2 step_size = vec2(1.6, 0.);
  float across = riseAt(local + step_size.xy) - riseAt(local - step_size.xy);
  float above = riseAt(local + step_size.yx) - riseAt(local - step_size.yx);
  vec2 rough = texture(u_noise, local * .035).bg - .5;
  vec3 slope = vec3(-across, -above, .42) + vec3(rough * .16 * (1. - glow), 0.);
  slope = normalize(slope);
  return normalize(v_across * slope.x + v_above * slope.y + v_front * slope.z);
}

void main() {
  vec3 view = normalize(v_point - u_place.xyz);
  vec3 start = v_point - v_middle;
  vec3 origin = vec3(dot(start, v_across), dot(start, v_above), dot(start, v_front));
  vec3 way = vec3(dot(view, v_across), dot(view, v_above), min(dot(view, v_front), -.05));
  vec2 slide = way.xy / -way.z;
  float thick = v_size.z;
  float depth = thick;
  float outer = thick;
  vec4 paint = vec4(0.);
  bool isHit = false;
  for (float index = 0.; index < STEPS; index++) {
    depth = thick * (1. - 2. * index / STEPS);
    paint = readArt(origin.xy + slide * (origin.z - depth));
    float rise = (paint.a - EDGE) / (1. - EDGE);
    if (0. < rise && abs(depth) <= thick * rise) {
      isHit = true;
      break;
    }
    outer = depth;
  }
  if (!isHit) discard;
  for (int index = 0; index < 3; index++) {
    float middle = (outer + depth) * .5;
    float rise = (readArt(origin.xy + slide * (origin.z - middle)).a - EDGE) / (1. - EDGE);
    if (0. < rise && abs(middle) <= thick * rise) depth = middle;
    else outer = middle;
  }
  vec2 local = origin.xy + slide * (origin.z - depth);
  paint = readArt(local);
  float glow = v_size.w;
  vec3 colour = paint.rgb * paint.rgb;
  vec3 facing = facingAt(local, glow);
  float strongest = max(paint.r, max(paint.g, paint.b));
  float burning = clamp(glow * strongest + pow(strongest, 9.) * (.25 + glow), 0., 1.);
  float sun = max(dot(facing, u_sun.xyz), 0.);
  float shine = pow(max(dot(facing, normalize(u_sun.xyz - view)), 0.), 30.);
  float rim = pow(1. - abs(dot(facing, view)), 3.);
  vec3 light = .34 + u_shadeColour.rgb + u_sunColour.rgb * sun * .9 + spellLight(v_point, facing, .5) * .12;
  vec3 solid = colour * light + (shine * .55 + rim * .12) * (.25 + colour);
  vec3 bright = colour * (1. + 1.5 * pow(strongest, 5.)) * (.75 + .45 * max(facing.y, 0.));
  float shown = v_sheet.z * mix(1., .88, glow);
  o_colour = vec4(mix(solid, bright, burning) * shown, shown);
}`

export const SPELL_ART_SHADER: ShaderSource = {
  vertex: ART_VERTEX,
  fragment: ART_FRAGMENT,
}
