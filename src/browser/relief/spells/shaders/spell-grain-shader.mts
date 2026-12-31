import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const GRAIN_VERTEX = `${SCENE_HEADER}${FIELD_AIR}
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_place;
layout(location = 2) in vec4 a_speed;
layout(location = 3) in vec4 a_tone;
layout(location = 4) in vec4 a_rules;
layout(location = 5) in vec4 a_centre;
uniform float u_moment;
out vec2 v_square;
flat out vec4 v_colour;
flat out vec2 v_kind;

vec3 placeAt(float age) {
  float drag = a_rules.y;
  float flown = drag < .01 ? age : (1. - exp(-drag * age)) / drag;
  vec3 point = a_place.xyz + a_speed.xyz * flown;
  point.y -= .5 * a_rules.x * age * age;
  vec2 offset = point.xz - a_centre.xy;
  float cosine = cos(a_rules.z * age), sine = sin(a_rules.z * age);
  point.xz = a_centre.xy + mat2(cosine, sine, -sine, cosine) * offset;
  point.y = max(point.y, 1.);
  return point;
}

void main() {
  float age = u_moment - a_place.w;
  float share = age / max(a_speed.w, .001);
  v_square = a_corner * 2. - 1.;
  v_kind = vec2(a_rules.w, a_centre.w);
  v_colour = vec4(0.);
  if (age < 0. || 1. < share) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  vec3 point = placeAt(age);
  bool isSmoke = abs(a_rules.w - 1.) < .5;
  float size = a_tone.w * (isSmoke ? .5 + 1.1 * sqrt(share) : 1.6 - share);
  vec3 across = u_right.xyz, upward = u_upward.xyz;
  if (1.5 < a_centre.z) {
    vec3 way = placeAt(age + .02) - point;
    vec2 flat_way = vec2(dot(way, across), dot(way, upward));
    float speed = length(flat_way);
    vec2 axis = speed < .001 ? vec2(0., 1.) : flat_way / speed;
    vec3 along = across * axis.x + upward * axis.y;
    vec3 side = upward * axis.x - across * axis.y;
    upward = along * (1. + (a_centre.z - 1.) * min(speed * .35, 1.));
    across = side;
  }
  float left = isSmoke ? smoothstep(0., .15, share) * pow(1. - share, 1.2) : 1. - share * share;
  vec3 light = u_shadeColour.rgb * 1.3 + u_sunColour.rgb * .35 + spellLight(point, vec3(0., 1., 0.), .8) * .6;
  bool isSpark = a_rules.w < .5;
  v_colour = vec4(isSpark ? a_tone.rgb : a_tone.rgb * light, left);
  point += (across * v_square.x + upward * v_square.y) * size;
  gl_Position = toField(point);
}`

const GRAIN_FRAGMENT = `${SCENE_HEADER}
uniform sampler2D u_noise;
in vec2 v_square;
flat in vec4 v_colour;
flat in vec2 v_kind;
out vec4 o_colour;
void main() {
  float far = dot(v_square, v_square);
  if (1. < far) discard;
  float soft = 1. - far;
  if (v_kind.x < .5) {
    float power = soft * soft * v_colour.a;
    o_colour = vec4((v_colour.rgb * .6 + soft * soft * .6) * power, power * .15);
  } else if (v_kind.x < 1.5) {
    float cloud = texture(u_noise, v_square * .11 + v_kind.y).b;
    float solid = smoothstep(.2, .8, cloud * soft * 1.7) * v_colour.a * .5;
    o_colour = vec4(v_colour.rgb * (.7 + .5 * v_square.y) * solid, solid);
  } else {
    float solid = min(1., v_colour.a * 3.);
    o_colour = vec4(v_colour.rgb * (1. + .5 * v_square.y) * solid, solid);
  }
}`

export const SPELL_GRAIN_SHADER: ShaderSource = {
  vertex: GRAIN_VERTEX,
  fragment: GRAIN_FRAGMENT,
}
