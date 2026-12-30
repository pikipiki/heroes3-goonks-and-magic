export const SCENE_HEADER = `#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Scene {
  vec4 u_place;
  vec4 u_right;
  vec4 u_upward;
  vec4 u_forward;
  vec4 u_lens;
  vec4 u_sun;
  vec4 u_sunColour;
  vec4 u_shadeColour;
  vec4 u_skyColour;
  vec4 u_hazeColour;
  vec4 u_lampPlace[6];
  vec4 u_lampColour[6];
};
#define TIME u_place.w
#define NIGHT u_right.w

vec4 toScreen(vec3 point) {
  vec3 offset = point - u_place.xyz;
  float distance = dot(offset, u_forward.xyz);
  float across = dot(offset, u_right.xyz) * u_lens.x + u_lens.z * distance;
  float upward = dot(offset, u_upward.xyz) * u_lens.y + u_lens.w * distance;
  return vec4(across, upward, 0., distance);
}

vec3 lampLight(vec3 point, vec3 facing, float wrap) {
  vec3 light = vec3(0.);
  for (int index = 0; index < 6; index++) {
    vec3 offset = u_lampPlace[index].xyz - point;
    float nearness = max(0., 1. - length(offset) / max(u_lampPlace[index].w, 1.));
    float facingLamp = max(dot(facing, normalize(offset)), 0.);
    light += u_lampColour[index].rgb * nearness * nearness * mix(facingLamp, 1., wrap);
  }
  float flicker = .92 + .08 * sin(TIME * 7. + point.x * .01);
  return light * flicker * clamp((NIGHT - .3) * 1.8, 0., 1.);
}
`
