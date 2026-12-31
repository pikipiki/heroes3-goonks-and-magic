import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'

const BODY_INPUTS = `
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_place;
layout(location = 2) in vec4 a_path;
layout(location = 3) in vec4 a_size;
layout(location = 4) in vec4 a_tone;
layout(location = 5) in vec4 a_look;
layout(location = 6) in vec4 a_bearing;
uniform float u_moment;
out vec3 v_point, v_normal;
out vec2 v_mesh;
flat out vec4 v_tone, v_state;
`

const BODY_FORMS = `
const float PI = 3.14159265;

float chanceAt(float seed) {
  return fract(sin(seed * 91.7) * 43758.5);
}

vec3 ballAt(vec2 mesh) {
  float turn = mesh.x * 2. * PI;
  float down = mesh.y * PI;
  return vec3(cos(turn) * sin(down), cos(down), sin(turn) * sin(down));
}

vec3 spun(vec3 point, float turn) {
  float cosine = cos(turn), sine = sin(turn);
  vec3 level = vec3(point.x * cosine - point.z * sine, point.y, point.x * sine + point.z * cosine);
  return vec3(level.x, level.y * cosine - level.z * sine, level.y * sine + level.z * cosine);
}

float roughAt(vec3 ball, float seed) {
  vec2 place = vec2(ball.x + ball.y * .4, ball.z - ball.y * .5) * .21 + seed;
  return textureLod(u_noise, place, 2.).b;
}

vec3 rockAt(float age, float share) {
  vec3 ball = ballAt(a_corner);
  float left = 1. - smoothstep(.8, 1., share);
  float flying = a_path.w < .001 ? age : min(age, a_path.w);
  vec3 form = ball * (.62 + .75 * roughAt(ball, a_look.z));
  v_normal = spun(ball, flying * a_look.y + a_look.z * 6.);
  return spun(form, flying * a_look.y + a_look.z * 6.) * a_size.xyz * left;
}

vec3 flameAt(float share) {
  vec3 ball = ballAt(a_corner);
  float left = 1. - share;
  float grown = .3 + .7 * (1. - left * left * left);
  float rough = roughAt(ball + vec3(0., -share * 1.6, share), a_look.z);
  v_normal = ball;
  vec3 form = ball * (.6 + .8 * rough) * a_size.xyz * grown;
  return form + vec3(0., a_size.y * .55 * share, 0.);
}

vec3 crystalAt(float age, float share) {
  float side = a_corner.x * 6.;
  float first = floor(min(side, 5.999)) / 3. * PI, next = first + PI / 3.;
  vec2 edge = mix(vec2(cos(first), sin(first)), vec2(cos(next), sin(next)), side - first * 3. / PI);
  float grown = 1. - pow(1. - min(age / .22, 1.), 3.);
  float left = grown * (1. - smoothstep(.84, 1., share));
  float narrow = a_corner.y < .68 ? 1. - .15 * a_corner.y : .9 * (1. - a_corner.y) / .32;
  float tall = a_size.y * (.65 + .6 * a_look.z) * left;
  vec2 level = edge * a_size.xz * narrow * min(1., left * 1.6);
  v_normal = vec3(edge.x, .3, edge.y);
  return vec3(level.x, tall * a_corner.y, level.y) + vec3(a_bearing.x, 0., a_bearing.y) * a_look.w * a_corner.y * left;
}

vec3 columnAt(float age) {
  float turn = a_corner.x * 2. * PI;
  float grown = 1. - pow(1. - min(age / .28, 1.), 3.);
  float round = mix(a_size.x, a_size.z, a_corner.y);
  v_normal = vec3(cos(turn), 0., sin(turn));
  return vec3(cos(turn) * round, a_corner.y * a_size.y * grown, sin(turn) * round);
}

vec3 boltAt() {
  float step = floor(TIME * 15.) + a_look.z * 40.;
  float along = a_corner.x;
  vec3 axis = normalize(a_path.xyz);
  vec3 side = normalize(cross(axis, u_forward.xyz));
  float fine = chanceAt(floor(along * 24. + .5) + step * 1.7) - .5;
  float place = along * 5., low = floor(place);
  float wide = mix(chanceAt(low + step * 3.1), chanceAt(low + 1. + step * 3.1), place - low) - .5;
  float swing = (wide * 1.5 + fine * .55) * a_size.x * min(1., along * 6.);
  float thick = a_size.z * (.75 + .5 * chanceAt(step));
  v_normal = u_forward.xyz;
  return a_path.xyz * along + side * (swing + (a_corner.y - .5) * thick);
}

vec3 waveAt(float share) {
  float turn = a_corner.x * 2. * PI;
  float left = 1. - share;
  float round = a_size.x * (1. - left * left) * (.68 + .32 * a_corner.y);
  float tall = sin(a_corner.y * PI) * (5. + min(a_size.x * .06, 12.)) * left;
  v_normal = vec3(0., 1., 0.);
  return vec3(cos(turn) * round, .8 + tall, sin(turn) * round);
}

vec3 discAt(float age, float height) {
  float turn = a_corner.x * 2. * PI;
  float grown = .55 + .45 * min(age / .25, 1.);
  float round = a_size.x * a_corner.y * grown;
  v_normal = vec3(0., 1., 0.);
  return vec3(cos(turn) * round, height, sin(turn) * round);
}

vec3 cometAt() {
  vec3 axis = normalize(a_path.xyz);
  vec3 side = normalize(cross(axis, vec3(0., .3, 1.)));
  vec3 other = cross(axis, side);
  float turn = a_corner.x * 2. * PI;
  float along = -cos(a_corner.y * PI);
  float tail = max(along, 0.);
  float round = sqrt(max(1. - along * along, 0.)) * a_size.x * (1. - tail * .55);
  float reach = along < 0. ? along * a_size.x : along * a_size.y;
  v_normal = side * cos(turn) + other * sin(turn);
  return axis * reach + v_normal * round;
}
`

const BODY_START = `
void main() {
  float age = u_moment - a_place.w;
  float share = age / max(a_size.w, .001);
  float kind = a_look.x;
  v_mesh = a_corner;
  v_tone = a_tone;
  v_state = vec4(kind, share, a_look.z, a_look.y * age);
  if (age < 0. || 1. < share) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  float flown = clamp((age + .001) / max(a_path.w, .001), 0., 1.);
  bool isBolt = abs(kind - 5.) < .5;
  vec3 centre = a_place.xyz + a_path.xyz * (isBolt ? 0. : 1. - flown * flown);
  vec3 form;
  if (kind < .5) form = rockAt(age, share);
  else if (kind < 1.5) form = flameAt(share);
  else if (kind < 2.5) form = crystalAt(age, share);
  else if (kind < 3.5) {
    v_normal = ballAt(a_corner);
    form = v_normal * a_size.xyz * (.5 + .5 * smoothstep(0., .22, age));
  }
  else if (kind < 4.5) form = columnAt(age);
  else if (isBolt) form = boltAt();
  else if (kind < 6.5) form = waveAt(share);
  else if (kind < 7.5) form = discAt(age, .5);
  else if (kind < 8.5) form = discAt(age, 1.);
  else form = cometAt();
  vec3 point = centre + form;
  point.y = max(point.y, .4);
  v_point = point;
  gl_Position = toField(point);
}`

export const SPELL_BODY_VERTEX = `${SCENE_HEADER}${FIELD_AIR}${BODY_INPUTS}${BODY_FORMS}${BODY_START}`
