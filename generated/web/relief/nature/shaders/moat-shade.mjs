export const MOAT_SHADE = `
vec3 moatColour(vec3 tint, float glow, float across, vec3 towardsEye) {
  vec2 place = v_point.xz / 150.;
  vec2 waves = texture(u_noise, place + TIME * vec2(.016, .01)).rg;
  waves += texture(u_noise, place * 2.3 - TIME * vec2(.013, .02)).rg - 1.;
  vec3 facing = normalize(vec3(waves.x * .55, 1., waves.y * .55));
  float edge = min(across, 1. - across);
  float mirror = .06 + .94 * pow(1. - max(dot(facing, towardsEye), 0.), 4.);
  float shade = sunShade(v_point);
  vec3 back = reflect(-towardsEye, facing);
  vec3 sky = mix(u_hazeColour.rgb * .8, u_skyColour.rgb, smoothstep(0., .5, back.y));
  float wall = smoothstep(.75, .15, across + waves.x * .5);
  sky = mix(sky, (u_shadeColour.rgb + u_sunColour.rgb * .3) * .28, wall * .75);
  vec3 light = u_shadeColour.rgb * 1.4 + u_sunColour.rgb * shade * .8;
  vec3 colour = tint * tint * light * (1. - .45 * smoothstep(0., .3, edge));
  colour += sky * mirror;
  float shine = pow(max(dot(back, u_sun.xyz), 0.), 140.) * 2.4;
  colour += u_sunColour.rgb * shade * shine + spellLight(v_point, facing, .5) * .12;
  float foam = smoothstep(.09, .03, edge + (waves.x + waves.y) * .05);
  colour += (u_shadeColour.rgb + u_sunColour.rgb * shade * .6) * .42 * foam;
  float crust = texture(u_noise, place * 1.6 + TIME * .012).b;
  vec3 lava = mix(vec3(.1, .02, .01), vec3(4.2, .95, .08), smoothstep(.42, .72, crust + waves.x * .2));
  return mix(colour, lava, step(.5, glow));
}
`
