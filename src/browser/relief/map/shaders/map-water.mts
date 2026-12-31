export const MAP_WATER = `
vec3 withWater(vec3 dry, vec3 paint, vec2 ground, float wet, float sun, vec3 lamp) {
  float blue = smoothstep(.02, .16, paint.b - paint.r);
  float water = smoothstep(.3, .7, wet) * blue;
  if (.01 > water) return dry;
  float time = TIME;
  vec3 broad = texture(u_noise, ground * vec2(.9, 1.3) / 420. + vec2(time * .013, time * .01)).rgb;
  vec3 middle = texture(u_noise, ground.yx * vec2(1.2, .9) / 170. + vec2(-time * .024, time * .019)).rgb;
  vec3 small = texture(u_noise, ground * vec2(1., 1.4) / 71. + vec2(time * .035, -time * .045)).rgb;
  vec2 ripple = (broad.rg - .5) * .34 + (middle.rg - .5) * .26 + (small.rg - .5) * .16;
  float open = smoothstep(.7, 1., wet);
  vec3 facing = normalize(vec3(-ripple.x * 1.3, 1., -ripple.y * 1.3));
  vec3 view = normalize(u_place.xyz - vec3(ground.x, 0., ground.y));
  vec3 bed = paintAt(ground + ripple * 14.);
  vec3 day = u_shadeColour.rgb * 1.3 + u_sunColour.rgb * (.35 + .65 * sun);
  vec3 body = bed * bed * day * (.95 + .9 * (broad.b - .5));
  float bend = .03 + .97 * pow(1. - max(dot(facing, view), 0.), 4.2);
  vec3 bounce = reflect(-view, facing);
  vec3 heaven = mix(u_hazeColour.rgb, u_skyColour.rgb, smoothstep(.05, .75, bounce.y));
  vec3 colour = mix(body, heaven, clamp(bend * 1.1, 0., .6));
  vec3 halfway = normalize(view + normalize(vec3(-.3, .86, -.62)));
  vec3 glint = normalize(vec3(-ripple.x * 1.5 - (small.r - .5) * .7, 1., -ripple.y * 1.5 - (small.g - .5) * .7));
  float spark = max(dot(glint, halfway), 0.);
  colour += (u_sunColour.rgb + u_skyColour.rgb * .35) * (pow(spark, 700.) * .3 + pow(spark, 40.) * .025);
  float lace = middle.b * .55 + small.b * .45;
  float hem = (1. - open) * smoothstep(.46, .66, lace + .12 * sin(time * .8 + broad.r * 9.));
  colour = mix(colour, day * .62, hem * .55) + lamp * .1;
  return mix(dry, colour, water);
}
`
