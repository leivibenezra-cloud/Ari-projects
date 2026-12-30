import{Mo as e,_i as t,it as n}from"./meshopt_decoder.module-B-SE3s9C.js";import{n as r}from"./surface-VKQWPwcr.js";var i={uNight:{value:0},uShopGlow:{value:1}},a=`
float ps_h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ps_n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(ps_h(i), ps_h(i + vec2(1, 0)), u.x), mix(ps_h(i + vec2(0, 1)), ps_h(i + vec2(1, 1)), u.x), u.y); }
float ps_f(vec2 p){ return 0.5 * ps_n(p) + 0.3 * ps_n(p * 2.07 + 13.1) + 0.2 * ps_n(p * 4.31 + 7.7); }
`;function o(e){e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vPsW;
varying float vPsUp;`).replace(`#include <worldpos_vertex>`,`#include <worldpos_vertex>
      { vec4 pw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pw = instanceMatrix * pw;
        #endif
        vPsW = (modelMatrix * pw).xyz;
        vPsUp = abs(normalize(mat3(modelMatrix) * objectNormal).y); }`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vPsW;
varying float vPsUp;
`+a)}function s(e,t,n=1,i){let a=`ps_${t}_${n}`,s=t===`road`||t===`ground`||t===`prom`;s&&(e.defines={...e.defines,PS_GROUND:``}),e.customProgramCacheKey=()=>a,e.onBeforeCompile=e=>{o(e),e.uniforms.uWear={value:n},s&&Object.assign(e.uniforms,r),i?.crack&&(e.uniforms.uCrack={value:i.crack});let a=`uniform float uWear;
`;i?.crack&&(a+=`uniform sampler2D uCrack;
`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
`+a);let c=``;t===`wall`?c=`
      {
        float big = ps_f(vPsW.xz * 0.011 + vPsW.y * 0.004);
        float mid = ps_n(vPsW.xz * 0.21 + vec2(vPsW.y * 0.17));
        // tone drift across a facade (sun-faded vs shaded plaster)
        diffuseColor.rgb *= mix(0.88, 1.07, big) * mix(0.95, 1.03, mid);
        // rain streaks: thin vertical runs, stronger right under ledges (every floor)
        float col = ps_n(vec2((vPsW.x + vPsW.z) * 2.6, 0.5));
        float run = ps_n(vec2((vPsW.x + vPsW.z) * 2.6, vPsW.y * 0.35));
        float ledge = 1.0 - smoothstep(0.0, 1.6, mod(vPsW.y - 4.15, 3.1));
        float streak = smoothstep(0.62, 0.95, col) * (0.45 + 0.55 * run) * (0.35 + 0.65 * ledge);
        // grime and splash at the foot of the wall (base at street level y~0.15)
        float foot = 1.0 - smoothstep(0.1, 0.9 + 0.9 * mid, vPsW.y - 0.15);
        foot *= step(-0.5, vPsW.y) * step(vPsW.y, 3.0);
        // occasional damp / repaired patches
        float patchN = smoothstep(0.72, 0.8, ps_f(vPsW.xz * 0.35 + vPsW.y * 0.31));
        float dirt = uWear * (0.22 * streak + 0.32 * foot + 0.07 * patchN) * (1.0 - smoothstep(0.5, 0.9, vPsUp));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.74, 0.68), clamp(dirt * 1.6, 0.0, 0.75));
      }`:(t===`ground`||t===`road`||t===`sand`||t===`sand0`||t===`prom`)&&(c=`
      {
        #ifdef USE_MAP
          // anti-tiling: a second, rotated and scaled fetch blended by world noise
          float bl = smoothstep(0.35, 0.65, ps_f(vPsW.xz * 0.045));
          vec2 ruv = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.63 + 0.37;
          vec4 t2 = texture2D(map, ruv);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb / max(sampledDiffuseColor.rgb, vec3(0.04)) * t2.rgb, bl * 0.6);
        #endif
        float big = ps_f(vPsW.xz * 0.018);
        diffuseColor.rgb *= mix(0.86, 1.08, big) * mix(0.96, 1.03, ps_n(vPsW.xz * 0.5));
      }`),t===`road`&&(c=`
      { // the asphalt photo has its own painted lines, which tiled into stray stripes: paint them over
        float pl = smoothstep(0.11, 0.2, dot(sampledDiffuseColor.rgb, vec3(0.3, 0.6, 0.1)));
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(0.05) * (0.75 + 0.5 * ps_n(vPsW.xz * 40.0)), pl);
        diffuseColor.rgb = diffuse * sampledDiffuseColor.rgb;
      }`+c.replace(`vec4 t2 = texture2D(map, ruv);`,`vec4 t2 = texture2D(map, ruv);
          t2.rgb = mix(t2.rgb, vec3(0.05), smoothstep(0.11, 0.2, dot(t2.rgb, vec3(0.3, 0.6, 0.1))));`)+`
      {
        // tyre tracks: two darker bands in each driving lane (lane centres z=-6.3 and z=2.3)
        float zz = vPsW.z;
        float tr = 0.0;
        for (int i = 0; i < 2; i++) {
          float c = i == 0 ? -6.3 : 2.3;
          tr += 1.0 - smoothstep(0.12, 0.42, abs(abs(zz - c) - 0.8));
        }
        tr *= step(vPsW.x, 900.0) * (0.6 + 0.4 * ps_n(vPsW.xz * vec2(0.08, 1.0)));
        diffuseColor.rgb *= 1.0 - 0.13 * tr * uWear;
        // oil spots in parking bays
        float bay = (1.0 - smoothstep(0.6, 1.6, abs(zz + 9.8))) + (1.0 - smoothstep(0.6, 1.6, abs(zz - 5.8)));
        float oil = smoothstep(0.7, 0.85, ps_n(vPsW.xz * vec2(0.9, 1.3) + 3.0)) * bay;
        diffuseColor.rgb *= 1.0 - 0.28 * oil * uWear;
        // rectangular repair patches (darker, newer asphalt) on a 9 x 3.5 m grid
        vec2 cell = floor(vPsW.xz / vec2(9.0, 3.5));
        float pick = ps_h(cell + 17.0);
        vec2 f = fract(vPsW.xz / vec2(9.0, 3.5));
        vec2 lo = vec2(0.15 + 0.2 * ps_h(cell + 3.0), 0.12 + 0.2 * ps_h(cell + 5.0));
        vec2 hi = lo + vec2(0.3 + 0.3 * ps_h(cell + 7.0), 0.4 + 0.3 * ps_h(cell + 9.0));
        float inPatch = step(0.86, pick) * step(lo.x, f.x) * step(f.x, hi.x) * step(lo.y, f.y) * step(f.y, hi.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.73, 0.76), inPatch * 0.9);
        float edge = inPatch * (1.0 - smoothstep(0.0, 0.012, min(min(f.x - lo.x, hi.x - f.x) * 9.0, min(f.y - lo.y, hi.y - f.y) * 3.5)));
        diffuseColor.rgb *= 1.0 - 0.35 * edge;
        ${i?.crack?`
        // real cracks from a cracked-asphalt photo, only where the noise says the road is old
        float old = smoothstep(0.55, 0.75, ps_f(vPsW.xz * 0.03 + 11.0));
        float ck = texture2D(uCrack, vPsW.xz / 7.0).r;
        float crack = (1.0 - smoothstep(0.1, 0.3, ck)) * old;
        diffuseColor.rgb *= 1.0 - 0.55 * crack * uWear;`:``}
      }`),t===`sand`&&(c+=`
      {
        // the photo is damp river sand: lift it to dry, pale beach sand, wet and dark by the water
        float sl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
        vec3 dry = mix(vec3(sl), diffuseColor.rgb, 0.45) * vec3(1.08, 1.0, 0.86) * 2.7;
        dry = dry / (1.0 + dry * 0.28);
        dry = mix(vec3(0.80, 0.64, 0.44) * (0.75 + 0.7 * sl), dry, 0.4); // calm the mottling, golden tone
        float wet = smoothstep(60.0, 67.0, vPsW.z + 2.5 * ps_n(vPsW.xz * 0.12));
        diffuseColor.rgb = mix(dry, dry * vec3(0.5, 0.47, 0.44), wet);
        // trampled hollows
        float hol = ps_n(vPsW.xz * 2.6) * ps_n(vPsW.xz * 0.9 + 5.0);
        diffuseColor.rgb *= 1.0 - 0.13 * smoothstep(0.3, 0.6, hol) * (1.0 - wet);
        // wind ripples and footprints-scale lumps on dry sand
        float rip = sin(vPsW.x * 2.1 + vPsW.z * 0.7 + ps_n(vPsW.xz * 0.4) * 6.0) * 0.5 + 0.5;
        diffuseColor.rgb *= mix(0.97, 1.03, rip) * mix(0.93, 1.05, ps_n(vPsW.xz * 1.7));
      }`),t===`prom`&&(c+=`
      {
        // Portuguese pavement: small limestone and basalt cubes laid in long waves, framed by
        // straight borders. Pattern in world metres, edges filtered by the pixel footprint.
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
        vec3 lime = vec3(0.62, 0.575, 0.50) * clamp(lum * 4.6, 0.35, 1.25);
        vec3 basalt = vec3(0.15, 0.155, 0.17) * clamp(lum * 5.0, 0.4, 1.5);
        float zz = vPsW.z;
        float wv = (zz - 14.0 + 0.62 * sin(vPsW.x * 0.785)) / 2.4;
        float aa = fwidth(wv) + 0.004;
        float tri = abs(fract(wv) - 0.5) * 2.0;
        float dark = smoothstep(0.56 - aa * 2.0, 0.56 + aa * 2.0, tri);
        dark = mix(dark, 0.44, smoothstep(0.25, 0.9, aa));
        float inField = step(10.6, zz) * step(zz, 18.2);
        dark *= inField;
        float bw = fwidth(zz) + 0.01;
        float brd = 1.0 - smoothstep(0.14, 0.14 + bw, min(abs(zz - 10.4), abs(zz - 18.4)));
        dark = max(dark, brd);
        diffuseColor.rgb = mix(lime, basalt, dark);
        diffuseColor.rgb *= mix(0.88, 1.05, ps_f(vPsW.xz * 0.12));
      }`),t===`roof`&&(c=`
      {
        float big = ps_f(vPsW.xz * 0.05);
        diffuseColor.rgb *= mix(0.82, 1.08, big);
        float soot = smoothstep(0.6, 0.85, ps_f(vPsW.xz * 0.4));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.72, 0.66), soot * 0.5 * uWear);
      }`),t===`wood`&&(c=`
      { diffuseColor.rgb *= mix(0.78, 1.08, ps_f(vPsW.xz * vec2(0.6, 0.15))); }`),e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
`+c),t===`sand0`&&(e.fragmentShader=e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
        roughnessFactor = max(roughnessFactor, 0.93);`)),(t===`wall`||t===`road`)&&(e.fragmentShader=e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * mix(0.85, 1.1, ps_n(vPsW.xz * 0.3)), 0.05, 1.0);`))},e.needsUpdate=!0}function c(e){e.customProgramCacheKey=()=>`ps_car`,e.onBeforeCompile=e=>{o(e),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vPsL;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        { mat3 lm = mat3(modelMatrix); // the car's own space, in metres: the pattern travels with it
          #ifdef USE_INSTANCING
            lm = lm * mat3(instanceMatrix);
          #endif
          vPsL = position * vec3(length(lm[0]), length(lm[1]), length(lm[2])); }`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vPsL;
float psDirt = 0.0;`).replace(`#include <map_fragment>`,`#include <map_fragment>
        { vec2 q = vec2(vPsL.x + vPsL.z, vPsL.y);
          psDirt = (1.0 - smoothstep(0.18, 0.8, vPsW.y)) * (0.25 + 0.75 * ps_f(q * 2.3)) + 0.12 * smoothstep(0.55, 0.8, ps_f(q * 0.9 + 4.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.165, 0.125), psDirt * 0.5);
          float scr = smoothstep(0.93, 0.99, ps_n(vec2(q.x * 1.1, q.y * 85.0 + q.x * 6.0))) * smoothstep(0.62, 0.8, ps_n(q * 1.7 + 9.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42), scr * 0.28); }`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + psDirt * 0.5, 0.05, 1.0);`)}}function l(e){e.defines={...e.defines,PS_GROUND:``},e.customProgramCacheKey=()=>`ps_mark`,e.onBeforeCompile=e=>{o(e),Object.assign(e.uniforms,r),e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
      { // tyres and sun wear the paint: dull it and let the asphalt through in flakes
        float wear = ps_f(vPsW.xz * 0.35), chip = ps_n(vPsW.xz * 9.0) * 0.6 + ps_n(vPsW.xz * 23.0) * 0.4;
        diffuseColor.rgb *= mix(0.62, 0.95, wear);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055), smoothstep(0.60, 0.70, chip + (0.5 - wear) * 0.45) * 0.55);
      }`)}}function u(e){e.customProgramCacheKey=()=>`ps_glass`,e.onBeforeCompile=e=>{o(e),e.uniforms.uNight=i.uNight,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec2 vPsId;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vPsId = uv;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec2 vPsId; uniform float uNight;`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
        // dust and finger marks: glass is never evenly clean
        roughnessFactor = clamp(roughnessFactor + 0.22 * smoothstep(0.5, 0.85, ps_f(vPsW.xy * 1.3 + vPsW.z * 1.3)), 0.04, 0.5);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
        if (uNight > 0.003 && vPsId.x >= 1.0) {
          float id = floor(vPsId.x), wd = floor(vPsId.y); vec2 q = vec2(fract(vPsId.x), fract(vPsId.y));
          float room = wd > 3.5 ? floor(q.x * floor(wd / 2.6)) : 0.0; // wide strips are several rooms
          float r1 = ps_h(vec2(id * 1.37, room * 3.1 + 1.0)), r2 = ps_h(vec2(id * 2.11, room + 5.0)), r3 = ps_h(vec2(id, room + 9.0));
          float on = step(1.0 - 0.58 * smoothstep(0.0, 0.9, uNight), r1);
          vec3 tone = r2 < 0.62 ? vec3(1.0, 0.68, 0.36) : r2 < 0.86 ? vec3(1.0, 0.83, 0.60) : r2 < 0.95 ? vec3(0.82, 0.92, 1.0) : vec3(0.36, 0.52, 0.95);
          float curtain = mix(1.0, 0.45 + 0.4 * ps_n(vec2(q.x * 22.0, id)), step(0.45, r3));
          float side = r3 > 0.7 ? smoothstep(0.18, 0.24, abs(q.x - 0.5)) * 0.65 + 0.35 : 1.0;
          float fall = mix(0.45, 1.15, q.y) * (0.75 + 0.35 * exp(-pow((q.x - 0.3 - 0.4 * r2) * 3.0, 2.0)));
          totalEmissiveRadiance += tone * on * uNight * mix(0.45, 1.7, r3 * r3) * curtain * side * fall;
        }`)}}function d(e){e.customProgramCacheKey=()=>`ps_curtain`,e.onBeforeCompile=e=>{o(e),e.uniforms.uNight=i.uNight,e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uNight;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
        if (uNight > 0.003) {
          vec2 c = floor(vec2((vPsW.x + vPsW.z) / 3.0, vPsW.y / 3.0));
          float on = step(0.62, ps_h(c + 3.0)) + 0.5 * step(0.8, ps_h(vec2(c.y, 7.0)));
          float gl = smoothstep(0.02, 0.12, dot(diffuseColor.rgb, vec3(0.33)));
          totalEmissiveRadiance += mix(vec3(1.0, 0.86, 0.66), vec3(0.8, 0.92, 1.0), ps_h(c + 11.0)) * min(on, 1.0) * uNight * 0.7 * (1.0 - 0.7 * gl);
        }`)}}function f(){let e=new t({color:0xffffff,vertexColors:!0,roughness:.06,metalness:0,envMapIntensity:1});return e.name=`shop`,e.customProgramCacheKey=()=>`ps_shop`,e.onBeforeCompile=e=>{e.uniforms.uShopGlow=i.uShopGlow,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec2 vSh; varying vec3 vShW; varying vec3 vShN;`).replace(`#include <worldpos_vertex>`,`#include <worldpos_vertex>
        vSh = uv; vShW = (modelMatrix * vec4(transformed, 1.0)).xyz; vShN = mat3(modelMatrix) * objectNormal;`),e.fragmentShader=e.fragmentShader.replace(`#include <color_pars_fragment>`,`#include <color_pars_fragment>
        varying vec2 vSh; varying vec3 vShW; varying vec3 vShN; uniform float uShopGlow;
        ${a}
        vec3 shGoods(float s) { // muted cover / packaging tones, never neon
          vec3 k = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.62) + s));
          float g = dot(k, vec3(0.33)); return mix(vec3(g), k, 0.42) * mix(0.35, 0.95, fract(s * 7.31)) * vec3(1.05, 0.98, 0.86); }
        // a wall of shelves: p in metres
        vec3 shShelf(vec2 p, float seed, vec3 wall) {
          float row = floor(p.y / 0.48), fy = fract(p.y / 0.48);
          vec2 c = vec2(floor(p.x / 0.17), row + seed * 7.0);
          float fx = fract(p.x / 0.17), h = 0.35 + 0.5 * ps_h(c + 4.0);
          float item = step(0.1, fx) * step(fx, 0.92) * step(0.08, fy) * step(fy, h) * step(0.14, ps_h(c + 9.0));
          item *= step(0.25, p.y) * step(p.y, 2.4);
          vec3 col = wall * mix(0.75, 1.0, fy);
          col = mix(col, vec3(0.22, 0.13, 0.07), step(fy, 0.08) * step(0.2, p.y) * step(p.y, 2.45));
          return mix(col, shGoods(ps_h(c) * 0.6 + seed) * mix(0.55, 1.0, fx), item);
        }
        vec3 shopRoom(out float lit) {
          float id = floor(vSh.x / 100.0), W = vColor.r * 10.0;
          vec2 p = vec2(vSh.x - id * 100.0, vSh.y);
          float s1 = ps_h(vec2(id, 1.0)), s2 = ps_h(vec2(id, 2.0)), D = 3.4;
          vec3 N = normalize(vShN), T = normalize(vec3(N.z, 0.0, -N.x));
          vec3 V = normalize(vShW - cameraPosition);
          vec3 d = vec3(dot(V, T), V.y, max(0.02, -dot(V, N)));
          vec3 wall = mix(vec3(0.72, 0.58, 0.42), vec3(0.62, 0.68, 0.70), s2);
          float tb = D / d.z;
          float ts = (d.x > 0.0 ? W - p.x : -p.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x);
          float tv = (d.y > 0.0 ? 2.9 - p.y : -p.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y);
          float t = min(tb, min(ts, tv));
          vec3 q = vec3(p, 0.0) + d * t;
          vec3 col;
          bool lobby = id > 97.5; // hotel: panelled wall with lamps instead of shelves
          if (lobby && (t == tb || t == ts)) {
            float a = t == tb ? q.x : q.z, pn = abs(fract(a / 1.1) - 0.5);
            col = vec3(0.42, 0.27, 0.16) * mix(0.75, 1.0, smoothstep(0.44, 0.47, 1.0 - pn));
            vec2 lp = vec2((fract(a / 2.2) - 0.5) * 2.2, q.y - 1.85);
            col += vec3(1.5, 0.95, 0.5) * exp(-dot(lp, lp) * 5.0);
          }
          else if (t == tb) col = shShelf(q.xy, s1, wall);
          else if (t == ts) col = shShelf(vec2(q.z + 3.0, q.y), s1 + 0.3, wall) * 0.8;
          else if (d.y > 0.0) {
            vec2 l = abs(fract(vec2(q.x / 1.5, q.z / 1.1)) - 0.5);
            col = vec3(0.7, 0.66, 0.6) + vec3(2.6, 2.1, 1.5) * step(l.x, 0.24) * step(l.y, 0.12);
          } else {
            vec2 k = floor(q.xz / vec2(0.9, 0.14));
            col = mix(vec3(0.33, 0.2, 0.11), vec3(0.45, 0.29, 0.17), ps_h(k));
          }
          // display stand close to the glass: plinth, then goods on it
          float t2 = 0.55 / d.z; vec2 g = p + d.xy * t2;
          if (!lobby && t2 < t && g.x > 0.25 && g.x < W - 0.25) {
            float c = floor(g.x / 0.55), fx = fract(g.x / 0.55) - 0.5, r = ps_h(vec2(c, id));
            float top = 0.5 + 0.3 * step(0.5, r);
            if (g.y < top) col = mix(vec3(0.75, 0.70, 0.62), wall, 0.4) * (0.55 + 0.45 * g.y / top);
            else {
              float hh = 0.22 + 0.32 * ps_h(vec2(c, id + 3.0)), y = (g.y - top) / hh;
              float wd = 0.2 * (r < 0.35 ? 1.0 : r < 0.7 ? sqrt(max(0.0, 1.0 - y * y)) : 0.35 + 0.65 * abs(cos(y * 2.6)));
              if (y < 1.0 && abs(fx) < wd) col = shGoods(r * 0.8 + s1) * (0.65 + 1.2 * (wd - abs(fx)));
            }
          }
          lit = 1.0;
          return col * mix(1.0, 0.45, clamp(q.z / D, 0.0, 1.0)) * mix(vec3(1.0, 0.86, 0.66), vec3(1.0), s2 * 0.5);
        }`).replace(`#include <color_fragment>`,`diffuseColor.rgb = vec3(0.012);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
        { float lit; totalEmissiveRadiance += shopRoom(lit) * 0.62 * uShopGlow; }`)},e}function p(t,r,i,a=!1,o=!0){let s=document.createElement(`canvas`);s.width=t,s.height=r,i(s.getContext(`2d`));let c=new n(s);return c.flipY=o,c.colorSpace=a?e:``,c}function m(){return p(4,64,e=>{let t=e.createLinearGradient(0,64,0,0);t.addColorStop(0,`#fff`),t.addColorStop(.35,`#888`),t.addColorStop(1,`#000`),e.fillStyle=t,e.fillRect(0,0,4,64)})}function h(){return p(64,64,e=>{let t=e.createRadialGradient(32,32,2,32,32,31);t.addColorStop(0,`#fff`),t.addColorStop(.5,`#999`),t.addColorStop(1,`#000`),e.fillStyle=t,e.fillRect(0,0,64,64)})}function g(e,t){let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)}function _(e,t,n=1e9){let r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i,s=a*a*(3-2*a),c=o*o*(3-2*o),l=(e,t)=>g((e%n+n)%n,t),u=l(r,i),d=l(r+1,i),f=l(r,i+1),p=l(r+1,i+1);return u+(d-u)*s+(f-u)*c+(u-d-f+p)*s*c}function v(){return p(256,64,e=>{let t=e.createImageData(256,64);for(let e=0;e<64;e++)for(let n=0;n<256;n++){let r=e/64,i=.55*_(n/16,e/6,16)+.3*_(n/6,e/3,256/6)+.15*_(n/3,e/1.5,256/3),a=Math.exp(-(((r-.22)/.07)**2)),o=Math.max(0,i-.48)*3.2*Math.max(0,1-Math.abs(r-.45)/.45),s=Math.min(1,a*(.55+i*.6)+o),c=(e*256+n)*4;t.data[c]=t.data[c+1]=t.data[c+2]=255,t.data[c+3]=Math.round(s*255*(r<.04?r/.04:1))}e.putImageData(t,0,0)},!0,!1)}function y(){let e=1024;return p(e,256,t=>{let n=t.createImageData(e,256);for(let t=0;t<256;t++)for(let r=0;r<e;r++){let i=1-t/256,a=0,o=.5,s=1;for(let n=0;n<5;n++)a+=o*_(r/64*s,t/22*s,e/64*s),o*=.5,s*=2;let c=Math.exp(-(((i-.12)/.12)**2))*.9+.25*Math.exp(-(((i-.4)/.2)**2)),l=Math.max(0,a-.5)*2.6*c,u=Math.min(.9,l),d=(t*e+r)*4,f=236+19*Math.min(1,l);n.data[d]=f,n.data[d+1]=f,n.data[d+2]=Math.min(255,f+6),n.data[d+3]=Math.round(u*255*Math.min(1,i/.03))}t.putImageData(n,0,0)},!0)}function b(e){e.customProgramCacheKey=()=>`ps_signs`,e.onBeforeCompile=e=>{o(e),e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
      totalEmissiveRadiance *= step(3.05, vPsW.y) * mix(0.35, 1.0, ps_h(vec2(floor(vPsW.x / 4.0), 3.0)));`)}}export{v as a,u as c,s as d,l as f,y as i,b as l,h as n,m as o,c as r,d as s,i as t,f as u};