export const BATTLE_AIR = `
uniform sampler2D u_noise;

float cloudShade(vec2 ground) {
  float cloud = texture(u_noise, ground / 1500. + vec2(TIME * .006, TIME * .002)).b;
  return 1. - .34 * smoothstep(.48, .7, cloud) * (1. - NIGHT * .6);
}

vec3 spellLight(vec3 point, vec3 facing, float wrap) {
  vec3 light = vec3(0.);
  for (int index = 0; index < 6; index++) {
    vec3 offset = u_lampPlace[index].xyz - point;
    float reach = max(u_lampPlace[index].w, 1.);
    float nearness = max(0., 1. - length(offset) / reach);
    float facingLamp = max(dot(facing, normalize(offset + vec3(0., 1e-3, 0.))), 0.);
    light += u_lampColour[index].rgb * nearness * nearness * mix(facingLamp, 1., wrap);
  }
  return light;
}
`
