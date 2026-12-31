export const TOWN_AIR = `
uniform highp sampler2D u_noise;

const float SKY_DEPTH = .4;
const float HAZE_LIGHT = .28;

uniform vec3 u_air;

vec3 heatOf(vec3 paint, vec2 place) {
  float hot = smoothstep(.62, .9, paint.r) * smoothstep(.38, .7, paint.r - paint.b);
  float slow = texture(u_noise, place * 3. + TIME * vec2(.006, -.011)).b;
  return paint * paint * hot * u_air.x * (.7 + 1.5 * slow);
}

vec3 landColour(vec3 paint) {
  float grey = dot(paint, vec3(.35, .5, .15));
  return mix(vec3(grey), paint, .84) * vec3(.4, .4, .42);
}

float cloudShade(vec3 point) {
  vec2 place = vec2(point.x, point.z * .6) / 5200. + vec2(TIME * .005, 0.);
  return 1. - .42 * smoothstep(.5, .72, texture(u_noise, place).b) * (1. - NIGHT);
}

vec3 withHaze(vec3 colour, float distance) {
  float haze = 1. - exp(-max(distance - 3500., 0.) / 36000.);
  return mix(colour, u_hazeColour.rgb * HAZE_LIGHT, haze * .5);
}

float cloudNoise(vec2 place) {
  float wide = texture(u_noise, place).b * .58;
  float middle = texture(u_noise, place * 2.3 + vec2(.31, .17)).b * .28;
  return wide + middle + texture(u_noise, place * 5.1 + vec2(.7, .4)).b * .14;
}

vec3 skyColour(vec2 view, out float cloud) {
  float height = view.y;
  float flatness = 1. / (max(height, 0.) * 2.4 + .22);
  vec2 place = vec2(view.x * flatness * .16 + TIME * .0016, flatness * .115);
  float density = cloudNoise(place);
  float lit = cloudNoise(place + vec2(.012 * sign(u_sun.x), .016));
  cloud = smoothstep(.5, .7, density) * smoothstep(-.02, .08, height);
  float light = clamp(.72 + (density - lit) * 3.2, .35, 1.15);
  vec3 low = u_hazeColour.rgb * mix(.95, .55, smoothstep(.05, .4, NIGHT));
  vec3 high = u_skyColour.rgb * vec3(.6, .72, 1.12) * mix(1., .5, NIGHT);
  vec3 clear = mix(low, high, smoothstep(-.02, .24, height)) * 1.12;
  float towardsSun = max(dot(normalize(vec3(view, 1.)), u_sun.xyz), 0.);
  vec3 white = (u_sunColour.rgb * .4 + u_shadeColour.rgb * 1.1) * light;
  white += u_sunColour.rgb * pow(towardsSun, 6.) * .16;
  vec3 tint = u_hazeColour.rgb / max(max(u_hazeColour.r, u_hazeColour.g), u_hazeColour.b);
  white *= mix(vec3(1.), tint * .7, u_air.z);
  return mix(clear, white, cloud * .85 * u_air.y) * mix(SKY_DEPTH, 1., NIGHT);
}
`
