// Darstellung: 3D in grober Auflösung. Alles schreibt nur Helligkeit und Farbrampe in ein Zwischenbild,
// der letzte Durchgang rastert mit Filmkorn auf die Farben der Stimmung (stil.js) und malt Himmel, Dunst und Konturen.
import * as T from './lib/three.js';
import * as W from './welt.js';
import * as N from './natur.js';
import * as G from './balliste.js';
import { MOODS, FEST, hex, grain, noise } from './stil.js';

const { M, CH, NX, NY, NZ, X0, Y0, Z0, NF, FELD, RAND } = W, { sin, cos, max, min, floor, abs, hypot, PI } = Math;
const RAMPEN = ['sky', 'stein', 'akzent', 'fels', 'nebel', 'licht', 'herz', 'eisen', 'holz', 'robe', 'bronze', 'ranke', 'arkan', 'wiese', 'schnee'];
export const R = Object.fromEntries(RAMPEN.map((n, i) => [n, i]));
const RAMPE = { [M.stein]: 1, [M.hell]: 1, [M.dunkel]: 1, [M.schutt]: 1, [M.dach]: 2, [M.licht]: 5, [M.herz]: 6, [M.holz]: 8, [M.eisen]: 7, [M.quader]: 1, [M.pulver]: 8, [M.schluss]: 10, [M.platte]: 7, [M.glocke]: 10, [M.ranke]: 11, [M.fels]: 3, [M.prunk]: 2, [M.stoff]: 9, [M.gold]: 10, [M.laub]: 11, [M.feuer]: 5, [M.balliste]: 8, [M.waffe]: 5 };

export let BW = 1, BH = 1, PX = 1;
const gl = document.getElementById('bild'); let ren, ziel, schirm, schattenZiel, welt = null, stimmung = 0;
export const kamera = new T.PerspectiveCamera(40, 1, 1, 1400);
const szene = new T.Scene(), boeden = new T.Group(), burg = new T.Group(), stuecke = new T.Group(), lager = new T.Group();
const lichtKam = new T.OrthographicCamera(-150, 150, 120, -120, 10, 620);

// ---- Gemeinsame Werte aller Materialien -------------------------------------------
const U = { zeit: { value: 0 }, licht: { value: new T.Vector3(0.5, 0.6, 0.6) }, schatten: { value: null }, zuLicht: { value: new T.Matrix4() }, karte: { value: 0 }, felder: { value: null }, lagerort: { value: new T.Vector3(0, -99, 0) }, blitz: { value: 0 }, land: { value: new T.Vector4(60, 0.7, 0, -99) }, strom: { value: 0 }, lava: { value: 0 }, wehr: { value: new T.Vector3(5, 0, 0) }, wolken: { value: null }, neubau: { value: new T.Vector4(99, 0, 0, 1) }, neuart: { value: new T.Vector4(0, 1, 0, 0) } };      // neubau: Zeit, Fuß, 1/Höhe, Dauer; neuart: Kennung, Glühzeit, Flugweite, 0
const LICHT = `
uniform vec3 licht; uniform sampler2D schatten; uniform mat4 zuLicht; uniform float zeit, karte, blitz; uniform vec4 land;
float h1(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float imLicht(vec3 p, vec3 n){
  vec4 q = zuLicht * vec4(p + n * .9, 1.); vec3 s = q.xyz * .5 + .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.;
  float a = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i / 2) - .5, float(i - i / 2 * 2) - .5) / 1400.; a += step(s.z - .0016, texture2D(schatten, s.xy + o).r); } return a * .25;
}
float hell(vec3 p, vec3 n){ float d = max(dot(n, licht), 0.), s = d > 0. ? imLicht(p, n) : 0.; return .3 + n.y * .07 + max(dot(n, normalize(vec3(-licht.x, .15, -licht.z))), 0.) * .16 + d * s * .58 + blitz * .3; }
`;
const mat = (vs, fs, uni = {}, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...uni }, vertexShader: vs, fragmentShader: LICHT + fs, blending: T.NoBlending, ...o });

const ECK = [[[1, 0, 1], [1, 0, 0], [1, 1, 1], [1, 1, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]], [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]]];
// Neu gesetzte Steine tragen im Netz eine Kennung (d.x / 8). Solange gebaut wird, fliegt jeder einzeln an seinen Platz und glüht dann aus.
const NEUBAU = `uniform vec4 neubau, neuart; const vec3 EC[24] = vec3[24](${ECK.flat().map(e => `vec3(${e.map(v => v + '.').join(',')})`).join(',')});
float nh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 setze(vec3 p, float dx, out float seit){      // seit: Sekunden nach dem Einsetzen, unter 0 noch im Flug, unter -1 noch nicht da
  seit = 99.; float g = floor(dx / 8.); if (g < .5 || abs(g - neuart.x) > .5 || neubau.x > neubau.w + neuart.y + 2.) return p;
  int f = int(mod(dx, 8.)); vec3 v = floor(p - EC[f * 4 + (gl_VertexID & 3)] + .5); float r = nh(v), h = clamp((v.y - neubau.y) * neubau.z, 0., 1.), q = (neubau.x - (h * .72 + r * .28) * neubau.w) / .8;
  if (q <= 0.) { seit = -2.; return p; } seit = (q - 1.) * .8; if (q >= 1.) return p; float a = (1. - q) * (1. - q), w = nh(v + 7.) * 6.28;
  vec3 weg = vec3(normalize(v.xz + .01) + vec2(cos(w), sin(w)) * .7, 0.).xzy * neuart.z; weg.y = -.55 * neuart.z + sin(q * 3.14) * neuart.z * .5; return v + .5 + (p - v - .5) * (.4 + .6 * q) + weg * a;
}`;
const steinMat = mat(NEUBAU + `
attribute vec4 d; varying vec3 lok, nor, wo, eig; varying float ao, neu; flat varying float art; flat varying vec3 off;
void main(){
  int f = int(mod(d.x, 8.)); vec3 n = f == 0 ? vec3(1,0,0) : f == 1 ? vec3(-1,0,0) : f == 2 ? vec3(0,1,0) : f == 3 ? vec3(0,-1,0) : f == 4 ? vec3(0,0,1) : vec3(0,0,-1);
  eig = n; off = vec3(mod(d.w, 4.), mod(floor(d.w / 4.), 4.), floor(d.w / 16.)); lok = position - n * .01; nor = mat3(modelMatrix) * n; vec4 w = modelMatrix * vec4(setze(position, d.x, neu), 1.); wo = w.xyz; ao = d.y / 3.; art = d.z; gl_Position = neu < -1. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * w;
}`, `
uniform vec3 wehr; uniform vec4 neuart; varying vec3 lok, nor, wo, eig; varying float ao, neu; flat varying float art; flat varying vec3 off;
void main(){
  vec3 b = floor(lok), n = normalize(nor); float r = h1(b), t = hell(wo, n) * (.5 + .5 * ao), ramp = 1., glut = 0.;
  float nah = 1. - smoothstep(.12, .5, max(length(dFdx(lok)), length(dFdy(lok))));
  vec3 a = abs(eig); vec2 uv = a.y > .6 ? lok.xz : a.x > a.z ? lok.zy : lok.xy;
  int k = int(art + .5);
  if (k == ${M.licht} || k == ${M.herz}) {
    ramp = k == ${M.licht} ? 5. : 6.; glut = 1.; vec2 q = fract(uv); float z = floor(uv.y / 8.);
    t = (k == ${M.herz} ? .72 + .28 * sin(zeit * 3.) : .5 + .3 * h1(vec3(floor(lok.xz / 5.), z)) + .1 * sin(zeit * (2. + r) + r * 40.)) - nah * .45 * step(.84, max(q.x, q.y)); 
    if (a.y > .6) { ramp = 1.; glut = 0.; t = hell(wo, n); }
  } else if (k == ${M.dunkel}) t = .02 + .1 * t;
  else if (k == ${M.dach}) { ramp = 2.; t = t * .92 + (r - .5) * .09 - .09 * step(.6, fract(lok.y)) * (1. - a.y) ; }
  else if (k == ${M.eisen}) { ramp = 7.; t = t * 1.1; }
  else if (k == ${M.quader} || k == ${M.pulver} || k == ${M.schluss} || k == ${M.platte}) {      // Sonderbausteine: Muster über den ganzen großen Stein
    float S = k == ${M.platte} ? 3. : 2.; vec3 g = (lok - b + off) / S; vec2 q = a.y > .6 ? g.xz : a.x > a.z ? g.zy : g.xy, m = abs(q - .5); float rand = max(m.x, m.y), licht1 = step(.4, q.y - .5) - step(.4, .5 - q.y);
    if (k == ${M.quader}) t += .07 + licht1 * .06 - step(.46, rand) * .16 + (h1(b - off) - .5) * .1;
    else if (k == ${M.pulver}) { ramp = 8.; t += .06 - step(.8, fract(q.x * 5.)) * .1; if (m.y > .27 && m.y < .39) { ramp = 7.; t = t * .8 + .12; } if (length(q - .5) < .2) { ramp = 9.; glut = 1.; t = .7 + .25 * sin(zeit * 6. + wo.x); } t -= step(.46, rand) * .15; }
    else if (k == ${M.schluss}) { ramp = 10.; t += .1 + licht1 * .1 - step(.45, rand) * .2; if (m.x + m.y < .27) { ramp = 5.; glut = 1.; t = .75 + .2 * sin(zeit * 3.); } }
    else if (k == ${M.platte}) { ramp = 7.; t = t * .85 + .15 + licht1 * .1 - step(.47, rand) * .24 - step(abs(m.x - m.y), .035) * .1; if (length(m - .38) < .06) t += .3; }
    else { ramp = 12.; glut = 1.; t = .42 + .2 * sin(zeit * 2. + q.y * 7. + q.x * 3.) + step(.44, rand) * .3 + step(abs(m.x - m.y), .05) * .2; }
  }
  else if (k == ${M.balliste}) { ramp = mod(b.x + b.y + b.z, 3.) < 1. ? 10. : 8.; t = t * .9 + .2 - step(.78, max(fract(uv.x), fract(uv.y))) * .14; }
  else if (k == ${M.waffe}) { ramp = wehr.x; glut = 1.; vec2 q = abs(fract(uv) - .5); t = .2 + .62 * wehr.y + (.08 + .2 * wehr.y) * sin(zeit * (1.5 + 9. * wehr.y) + (lok.x + lok.y + lok.z) * 1.3) + step(.4, max(q.x, q.y)) * .12 + wehr.z * .4; }
  else if (k == ${M.stoff}) { ramp = 9.; t = t * .8 + .16 - step(.7, fract(uv.x * .5 + .15)) * .12; }
  else if (k == ${M.gold}) { ramp = 10.; t += .16; }
  else if (k == ${M.laub}) { ramp = 11.; t = t * .85 + (h1(floor(lok * 1.5)) - .4) * .35; }
  else if (k == ${M.feuer}) { ramp = 5.; glut = 1.; t = .62 + .3 * sin(zeit * (7. + r * 4.) + r * 40. + uv.y * 3.); }
  else if (k == ${M.glocke}) { ramp = 10.; t += .12 - step(.8, fract(lok.y * .5)) * .12; }
  else if (k == ${M.ranke}) { ramp = 11.; t = t * .8 + (h1(floor(lok * 2.)) - .4) * .3; }
  else if (k == ${M.fels}) { ramp = 3.; float lage = wo.y * .42 + h1(floor(vec3(wo.xz / 7., 2.))) * .8; t += (h1(vec3(floor(lage), 7., 3.)) - .5) * .13 - step(.76, fract(lage)) * .09 * (1. - a.y) * nah + (h1(floor(lok / 2.)) - .5) * .12; if (a.y > .6 && h1(floor(vec3(wo.xz / 3., 9.))) < land.y * .7) ramp = 13.; }
  else if (k == ${M.holz}) { ramp = 8.; t += .06 - .12 * step(.75, fract(uv.x)); }
  else {
    if (k == ${M.prunk}) ramp = 2.; if (k == ${M.hell}) t += .13; if (k == ${M.schutt}) t = t * .85 + (r - .5) * .16;
    float reihe = floor(uv.y * 1.), fuge = max(step(.86, fract(uv.y)), step(.88, fract(uv.x * .5 + .5 * mod(reihe, 2.))));
    t += (r - .5) * .1 - fuge * nah * .13 + (h1(floor(lok / 4.)) - .5) * .06;
  }
  if (neu < neuart.y) {      // frisch gemauert: glüht, dann kühlt der Stein aus
    float k = neu < 0. ? 1. : 1. - neu / neuart.y; vec2 q = abs(fract(uv) - .5); if (k > .1) { ramp = 5.; glut = 1.; t = t * .45 + k * (.42 + .1 * sin(zeit * 5. + r * 6.)) + step(.4, max(q.x, q.y)) * nah * .25 * k; } }
  gl_FragColor = vec4(clamp(t, 0., 1.), ramp / 15., glut, 1.);
}`);

const BODENVS = `varying vec3 wo; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wo = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, FELDUV = `(wo.xz + ${RAND.toFixed(1)}) / ${(FELD * NF).toFixed(1)} + ${(0.5 / NF).toFixed(6)}`;
// Gelände: Schichtfels mit Rissen an steilen Stellen, Geröll, Wiese, Äcker, Uferstreifen und Schnee je nach Neigung und Höhe
const bodenMat = mat(BODENVS, `
uniform sampler2D felder, wolken; varying vec3 wo; float rn(vec2 p){ return texture2D(wolken, p).r; }
void main(){
  vec3 n = normalize(cross(dFdx(wo), dFdy(wo))); if (n.y < 0.) n = -n; vec4 f = max(abs(wo.x), abs(wo.z)) < ${RAND.toFixed(1)} ? texture2D(felder, ${FELDUV}) : vec4(0., 0., 0., 1.);
  float r = h1(floor(wo * 1.4)), gr = rn(wo.xz * .0061), fe = rn(wo.xz * .031 + .3), t = hell(wo, n), ramp = 3., nah = 1. - smoothstep(.25, .9, fwidth(wo.y * .42));
  vec2 wand = abs(n.x) > abs(n.z) ? wo.zy : wo.xy; float lage = wo.y * .42 + gr * 5. + wand.x * .03, steil = smoothstep(.86, .6, n.y);
  float riss = 1. - smoothstep(.004, .02, abs(rn(vec2(wand.x * .021, wand.y * .005 + .2)) - .5)), feinR = 1. - smoothstep(.0, .016, abs(rn(vec2(wand.x * .055 + .4, wand.y * .017)) - .46));
  t = t * .9 + (h1(vec3(floor(lage), 7., 3.)) - .5) * .14 * steil + (fe - .5) * .2; t -= steil * nah * (step(.8, fract(lage)) * .09 + riss * .16 + feinR * .09); t += (1. - steil) * (h1(floor(wo * .8)) - .5) * .13;
  float saum = n.y + (fe - .5) * .22 + (r - .5) * .06; bool wiese = saum > .8 && gr + (r - .5) * .06 > (1. - land.y) * .85;
  if (wiese) { ramp = 13.; t = t * .92 + (h1(floor(vec3(wo.xz * 1.3, 1.))) - .5) * .13 + (fe - .5) * .16; }
  if (land.z > .5 && wiese && n.y > .945 && wo.y < 27.) {      // Äcker und Raine
    vec2 q = mat2(.94, .34, -.34, .94) * wo.xz / vec2(27., 20.); q.x += .37 * mod(floor(q.y), 3.); vec2 c = floor(q), e = abs(fract(q) - .5); float k = h1(vec3(c, 5.));
    if (max(e.x, e.y) > .475) t -= .14; else if (k < .3) { t += .13 - step(.62, fract(q.y * 9.)) * .1; } else if (k < .5) { ramp = 8.; t = t * .8 + .1 - step(.55, fract(q.x * 13.)) * .12; } else if (k < .68) t += -.07 + step(.5, fract(q.y * 7.)) * .07;
  }
  float schnee = wo.y + (gr - .5) * 30. + (fe - .5) * 18.; if (schnee > land.x && saum > .62 + .22 * smoothstep(land.x + 30., land.x, schnee)) { ramp = 14.; t = t * .8 + .2; }
  float nass = wo.y - land.w; if (nass < 1.4 + fe) { ramp = nass < .5 ? 3. : 8.; t = t * .62 + .05 + fe * .12; }
  if (f.r > .45) { ramp = 8.; t = t * .85 + .12 + (r - .5) * .12 - step(.5, r) * .03; }
  if (f.a < .9) { if (f.a > .7) { ramp = r > .93 ? 5. : 7.; t = ramp > 6. ? t * .35 : .5; } else if (f.a > .5) { ramp = 11.; t = t * .7 - .02; } else if (f.a > .3) { ramp = 12.; t = t * .5 + .1 + riss * .3; } else { ramp = 3.; t = t * .85 + (r - .5) * .25; } }
  if (karte > .5) { t += .07 - step(.9, fract(wo.y / 8.)) * .09; if (f.g > .3) { float s = f.g > .8 ? 1. : .5; vec2 q = fract(wo.xz / 3.); if (s > .9 ? (q.x < .8 && q.y < .8) : (q.x < .3 && q.y < .3)) { ramp = 10.; t = max(t, .42) + .16 * s; } } }
  if (karte > .5) { float d = length(wo.xz); if (d > 183.) discard; if (!gl_FrontFacing) { ramp = 3.; t = .03; } else if (d > 181. && n.y > .5) t = .9; }
  gl_FragColor = vec4(clamp(t, 0., 1.), ramp / 15., 0., 1.);
}`, {}, { side: T.DoubleSide });
// Wasser spiegelt den Himmel, am Ufer läuft heller Schaum
const wasserMat = mat(BODENVS, `
uniform sampler2D felder, wolken; uniform float strom, lava; varying vec3 wo; float rn(vec2 p){ return texture2D(wolken, p).r; }
void main(){
  float d = length(wo.xz); if (karte > .5 && d > 183.) discard; vec3 v = normalize(wo - cameraPosition); vec2 z = vec2(-zeit * .01 * strom, 0.); float a = rn(wo.xz * vec2(.012, .03) + z + zeit * .002), b = rn(wo.xz * vec2(.034, .08) + z * 2.4 - zeit * .003), nahe = 1. - smoothstep(90., 420., distance(wo, cameraPosition));
  vec3 n = normalize(vec3((a - .5) * .5 * nahe, 1., (b - .5) * .7 * nahe)), s = reflect(v, n); float t = .8 - pow(max(s.y, 0.), .55) * .85, spiegel = .3 + .7 * pow(1. - max(-v.y, 0.), 1.6);
  t = t * spiegel * (.62 + .38 * imLicht(wo, vec3(0., 1., 0.))) + step(.6, a * .5 + b * .5) * .1 * nahe + pow(max(dot(s, licht), 0.), 24.) * .35 + blitz * .2; float ramp = 0.;
  if (max(abs(wo.x), abs(wo.z)) < ${(RAND - 2).toFixed(1)}) { float tief = (texture2D(felder, ${FELDUV}).b * 255. - 100.) / 12.; if (karte > .5 && tief < -.4) discard; if (tief < .55 + .5 * sin(zeit * 1.3 + a * 18.) * b) { ramp = 14.; t = .62 + b * .3; } else if (tief < 2.2 && fract(tief * 1.1 - zeit * .16 + a) > .86) { ramp = 14.; t = .5; } }
  if (lava > .5) { float k = abs(rn(wo.xz * .021 + zeit * .0012) - rn(wo.zx * .017 - zeit * .0009)), g = smoothstep(.2, .02, k) + smoothstep(.62, .78, b) * .5; ramp = g > .3 ? 5. : 3.; t = g > .3 ? .3 + g * .5 + .08 * sin(zeit * 1.5 + a * 30.) : .1 + b * .25; gl_FragColor = vec4(clamp(t, 0., 1.), ramp / 15., g > .3 ? .8 : 0., 1.); return; }      // schwarze Kruste mit glühenden Rissen
  gl_FragColor = vec4(clamp(t, 0., 1.), ramp / 15., 0., 1.);
}`);
// Bewuchs, Häuser und Kleinkram: Rampe und Grundhelligkeit je Ecke, Streuung je Instanz
const naturMat = mat(`
attribute vec2 farbe; uniform vec3 lagerort; uniform float karte; varying vec3 wo; varying vec3 rm;
void main(){ mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.); vec3 o = m[3].xyz; if (distance(o.xz, lagerort.xz) < 15. || karte > .5 && length(o.xz) > 180.) w.xyz = o - vec3(0., 40., 0.); wo = w.xyz; rm = vec3(farbe, fract(sin(dot(o.xz, vec2(12.99, 78.23))) * 43758.5)); gl_Position = projectionMatrix * viewMatrix * w; }`, `
varying vec3 wo, rm;
void main(){ vec3 n = normalize(cross(dFdx(wo), dFdy(wo))); float ramp = floor(rm.x + .5), t = hell(wo, n) * .88 + rm.y + (rm.z - .5) * .14 + (h1(floor(wo * 1.6)) - .5) * .13, glut = 0.; if (ramp == 5.) { glut = 1.; t = rm.y + .12 * sin(zeit * 3. + rm.z * 40.); } else if (wo.y > land.x - 4. + rm.z * 12. && n.y > .3) { ramp = 14.; t = t * .7 + .28; }
  gl_FragColor = vec4(clamp(t, 0., 1.), ramp / 15., glut, 1.); }`);

// Geschütze: Rampe und Helligkeit je Ecke, dazu ein heller Rand, damit sie sich von der Mauer lösen
const geraetMat = mat(`attribute vec2 farbe; varying vec3 wo; varying vec2 rm; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wo = w.xyz; rm = farbe; gl_Position = projectionMatrix * viewMatrix * w; }`, `
varying vec3 wo; varying vec2 rm; void main(){ vec3 n = normalize(cross(dFdx(wo), dFdy(wo))), v = normalize(cameraPosition - wo); float glut = step(4.5, rm.x) * step(rm.x, 5.5), t = glut > .5 ? rm.y : hell(wo, n) * .85 + rm.y + .16 * pow(1. - abs(dot(n, v)), 2.); gl_FragColor = vec4(clamp(t, 0., 1.), rm.x / 15., glut, 1.); }`, {}, { side: T.DoubleSide });
// Dinge: Bäume, Trümmer, Kanone, Zelte. Rampe und Grundhelligkeit je Instanz oder Objekt.
const dingVs = `
attribute vec2 rampe; uniform vec3 lagerort; uniform float weich, karte; varying vec3 wo, nor; varying vec2 rm; uniform vec2 fest;
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix; rm = rampe;
  #else
  rm = fest;
  #endif
  vec4 w = m * vec4(position, 1.); if (weich > .5) { vec3 o = m[3].xyz; float a = distance(o.xz, lagerort.xz); if (a < 22. || karte > .5 && length(o.xz) > 181.) w.xyz = o - vec3(0., 30., 0.); }
  wo = w.xyz; nor = normalize(mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * w;
}`, dingFs = `varying vec3 wo, nor; varying vec2 rm; uniform float weich;
void main(){ vec3 n = normalize(nor); float t = hell(wo, n) * (weich > .5 ? .8 : 1.) + rm.y; if (weich > .5) t += (h1(floor(wo * 1.6)) - .5) * .16; float glut = rm.x > 4.5 && rm.x < 6.5 ? 1. : 0.; if (glut > .5) t = rm.y; gl_FragColor = vec4(clamp(t, 0., 1.), rm.x / 15., glut, 1.); }`;
const ding = (rampe = 0, plus = 0, weich = 0) => mat(dingVs, dingFs, { fest: { value: new T.Vector2(rampe, plus) }, weich: { value: weich } });

// Rauch: gerasterte Kugeln statt Durchsichtigkeit
const rauchMat = mat(`attribute vec4 q; varying vec2 uv2; varying vec4 z; void main(){ z = q; uv2 = position.xy; vec4 w = viewMatrix * modelMatrix * vec4(instanceMatrix[3].xyz, 1.); w.xy += position.xy * q.x; gl_Position = projectionMatrix * w; }`, `
varying vec2 uv2; varying vec4 z;
void main(){ float l = length(uv2); vec2 p = floor(gl_FragCoord.xy); float b = fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); float d = (1. - l * l) * z.y * 1.5 + (h1(vec3(floor(uv2 * 5.), z.x)) - .5) * .5; if (l > 1. || d < b) discard;
  gl_FragColor = vec4(clamp(z.z + uv2.y * .22 + uv2.x * licht.x * .1, 0., 1.), z.w / 15., z.w > 4.5 && z.w < 6.5 ? 1. : 0., 1.); }`);
const nebelMat = mat(`varying vec3 wo; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wo = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `
varying vec3 wo; uniform sampler2D wolken; uniform float dichte;
void main(){ vec2 p = floor(gl_FragCoord.xy); float b = fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))), n = texture2D(wolken, wo.xz * .0045 + vec2(zeit * .0022, zeit * .0013)).r * .65 + texture2D(wolken, wo.zx * .011 - zeit * .003).r * .35;
  float d = smoothstep(.42, .75, n) * dichte * (1. - karte * .75) * (1. - smoothstep(420., 740., length(wo.xz))) * smoothstep(20., 130., distance(wo, cameraPosition)); if (d < b) discard; if (karte > .5 && length(wo.xz) > 140.) discard; gl_FragColor = vec4(.18 + n * .5, 4. / 15., 0., 1.); }`, { wolken: { value: null }, dichte: { value: 0.5 } });
const fahnenMat = mat(`attribute vec3 wind; uniform float zeit; varying float s; varying vec3 wo;
void main(){ vec3 o = instanceMatrix[3].xyz; float k = length(wind.xz), l = position.x * (2.5 + 7. * k), haengt = 1. - smoothstep(0., .55, k); vec2 r = wind.xz / max(k, .001); float w = sin(position.x * 7. - zeit * (5. + 9. * k) + o.x) * position.x;
  vec3 p = o + vec3(r.x * l * (1. - haengt * .7), position.y - haengt * l * .8 * position.x + w * .3, r.y * l * (1. - haengt * .7)) + vec3(-r.y, 0., r.x) * w * .9; s = w; vec4 v = modelMatrix * vec4(p, 1.); wo = v.xyz; gl_Position = projectionMatrix * viewMatrix * v; }`,
`varying float s; varying vec3 wo; void main(){ gl_FragColor = vec4(clamp(.62 + s * .28, 0., 1.), 9. / 15., 0., 1.); }`, {}, { side: T.DoubleSide });
const schattenMat = new T.ShaderMaterial({ uniforms: { neubau: U.neubau, neuart: U.neuart }, vertexShader: NEUBAU + `attribute vec4 d; void main(){ float neu; vec4 w = vec4(setze(position, d.x, neu), 1.); if (neu < -1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
#ifdef USE_INSTANCING
 w = instanceMatrix * w;
#endif
 gl_Position = projectionMatrix * modelViewMatrix * w; }`, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', side: T.DoubleSide });

// ---- Letzter Durchgang -----------------------------------------------------------------
const FINAL = `
uniform sampler2D bild, tiefe, palette, korn, wolken; uniform vec2 gr; uniform float laenge[15]; uniform mat4 zurueck; uniform vec3 auge, licht, blick, mond; uniform float zeit, nah, fern, karte, dunst, blitz, schuss, hatSterne; varying vec2 bu;
float lin(float d){ float z = d * 2. - 1.; return 2. * nah * fern / (fern + nah - z * (fern - nah)); }
vec3 farbe(float ramp, float t, float k){ float n = laenge[int(ramp + .5)]; float i = clamp(floor(t * (n - .02) + k), 0., n - 1.); return texture2D(palette, vec2((i + .5) / 16., (ramp + .5) / 16.)).rgb; }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float himmel(vec3 d, float k, out float hart){
  hart = 0.; float h = max(d.y, 0.), w = atan(d.x, d.z), nahL = dot(d, mond);
  float t = .8 - pow(h, .55) * .95 + pow(max(nahL, 0.), 6.) * .2; vec2 c = vec2(w * .75, h * 2.6 + .1);
  float n = texture2D(wolken, c * vec2(.6, 1.7) + vec2(zeit * .0018, 0.)).r * .65 + texture2D(wolken, c * vec2(1.7, 4.6) - vec2(zeit * .003, 0.)).r * .35; t += (n - .52) * .42 * smoothstep(.0, .16, h);
  if (hatSterne > .5 && h > .12) { vec2 z = floor(vec2(w * 150., d.y * 190.)); float s = h2(z); if (s > .9925 && t < .4) { t = .65 + .35 * sin(zeit * 2. + s * 900.); hart = 1.; } }
  float m = acos(clamp(nahL, -1., 1.)); if (m < .115) { t = .9 - .16 * step(.6, texture2D(wolken, d.xy * 3.).r) + .1 * step(m, .1); hart = 1.; } else if (m < .16) t += .08;
  return t + blitz * .3;
}
void main(){
  vec2 p = floor(bu * gr); float k = texture2D(korn, (p + .5) / 128.).r - .5, by = fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; k = mix(k, by, .3);
  vec4 b = texture2D(bild, bu); float z = texture2D(tiefe, bu).r, d = lin(z); vec4 f = zurueck * vec4(bu * 2. - 1., 1., 1.); vec3 st = normalize(f.xyz / f.w - auge); float strecke = d / max(dot(st, blick), .05), hart; vec3 c;
  if (z > .99999) { float t = karte > .5 ? .12 : himmel(st, k, hart); c = farbe(0., t, hart > .5 ? 0. : k * .95); }
  else {
    float ramp = floor(b.g * 15. + .5), t = b.r; vec2 e = 1. / gr; float l = lin(texture2D(tiefe, bu + vec2(e.x, 0.)).r), o = lin(texture2D(tiefe, bu + vec2(0., e.y)).r), l2 = lin(texture2D(tiefe, bu - vec2(e.x, 0.)).r), o2 = lin(texture2D(tiefe, bu - vec2(0., e.y)).r);
    if (b.b < .5) { float spr = max(max(l, o), max(l2, o2)) - d, vor = d - min(min(l, o), min(l2, o2)); float s = 1.4 + d * .018; if (vor > s) t -= .16; else if (spr > s * 1.6) t += .05; }
    c = farbe(ramp, t, k * .85);
    float y = auge.y + st.y * strecke, w = 1. - exp(-max(strecke - 45., 0.) * dunst * (1. + 1.6 * smoothstep(70., 0., y))); w *= (1. - karte) * (b.b > .5 ? .45 : 1.); w = clamp(floor(w * 7. + k + .5) / 7., 0., .82);
    float ht = himmel(normalize(vec3(st.x, .05, st.z)), k, hart); c = mix(c, farbe(0., min(ht, .72), k * .7), w);
  }
  vec2 v = bu - .5; float vig = dot(v, v); if (vig * 1.25 + k * .16 > .52) c *= .6; c = mix(c, vec3(1., .96, .86), clamp(schuss, 0., 1.) * .6);
  gl_FragColor = vec4(c, 1.);
}`;
const schirmU = { bild: { value: null }, tiefe: { value: null }, palette: { value: null }, korn: { value: null }, wolken: { value: null }, gr: { value: new T.Vector2() }, laenge: { value: new Array(15).fill(7) }, zurueck: { value: new T.Matrix4() }, auge: { value: new T.Vector3() }, blick: { value: new T.Vector3() }, licht: U.licht, mond: { value: new T.Vector3() }, zeit: U.zeit, nah: { value: 1 }, fern: { value: 1400 }, karte: U.karte, dunst: { value: 0.0022 }, blitz: U.blitz, schuss: { value: 0 }, hatSterne: { value: 1 } };
const schirmSz = new T.Scene(), schirmKam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const tex = (data, w, h, f = T.RedFormat, art = T.UnsignedByteType, filter = T.NearestFilter, wrap = true) => { const t = new T.DataTexture(data, w, h, f, art); t.magFilter = t.minFilter = filter; if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
let palTex = null; const felder = new Uint8Array(NF * NF * 4), felderTex = tex(felder, NF, NF, T.RGBAFormat, T.UnsignedByteType, T.NearestFilter, false); U.felder.value = felderTex; const sparsam = matchMedia('(pointer: coarse)').matches ? 0.6 : 1;

const schleier = [], wasser = new T.Mesh(new T.PlaneGeometry(2600, 2600), wasserMat); let stand = 0; wasser.rotation.x = -PI / 2; wasser.userData.ohneSchatten = true;
export function start() {
  ren = new T.WebGLRenderer({ canvas: gl, antialias: false, powerPreference: 'high-performance', stencil: false }); ren.outputColorSpace = T.LinearSRGBColorSpace; ren.autoClear = false;
  schirm = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: schirmU, vertexShader: 'varying vec2 bu; void main(){ bu = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FINAL, depthTest: false, depthWrite: false })); schirm.frustumCulled = false; schirmSz.add(schirm);
  schattenZiel = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); U.schatten.value = schattenZiel.depthTexture;
  const k = new Uint8Array(128 * 128); for (let i = 0; i < k.length; i++) k[i] = (grain(i & 127, i >> 7) + 0.5) * 255; schirmU.korn.value = tex(k, 128, 128);
  const w = new Uint8Array(256 * 256); for (let i = 0; i < w.length; i++) w[i] = noise(i & 255, i >> 8) * 255; const wt = tex(w, 256, 256, T.RedFormat, T.UnsignedByteType, T.LinearFilter); schirmU.wolken.value = wt; U.wolken.value = wt; nebelMat.uniforms.wolken.value = wt;
  szene.add(boeden, burg, stuecke, lager); for (const [y, dichte] of [[13, 0.75], [19, 0.5], [27, 0.28]]) { const m = nebelMat.clone(); m.uniforms = { ...nebelMat.uniforms, ...U, dichte: { value: dichte } }; const p = new T.Mesh(new T.PlaneGeometry(1500, 1500), m); p.userData.dichte = dichte; schleier.push(p); p.rotation.x = -PI / 2; p.position.y = y; p.userData.ohneSchatten = true; szene.add(p); }
  baueLager(); szene.add(truemmer, rauch, wasser);
}
export function groesse(cw, ch, feinheit = 1) {
  const dpr = min(3, window.devicePixelRatio || 1), pw = cw * dpr, ph = ch * dpr; PX = max(1, Math.round(Math.sqrt(pw * ph / (300000 * feinheit)))); BW = Math.ceil(pw / PX); BH = Math.ceil(ph / PX);
  ren.setPixelRatio(1); ren.setSize(BW, BH, false); gl.style.width = BW * PX / dpr + 'px'; gl.style.height = BH * PX / dpr + 'px'; ziel?.dispose();
  ziel = new T.WebGLRenderTarget(BW, BH, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(BW, BH, T.UnsignedIntType) }); schirmU.bild.value = ziel.texture; schirmU.tiefe.value = ziel.depthTexture; schirmU.gr.value.set(BW, BH); return PX / dpr;
}
const SONNE = [[1.05, 0.5, 2.55], [-1, 0.62, -2.6], [0.95, 0.6, 2.75], [-1.1, 0.6, -2.5], [0.85, 0.62, 2.75], [1, 0.55, 2.6], [-0.75, 0.6, 2.8]];      // Azimut und Höhe des Lichts, Azimut des Monds (0 = Süden)
export function setzeStimmung(i) {
  stimmung = i; const m = MOODS[i], d = new Uint8Array(16 * 16 * 4);
  RAMPEN.forEach((n, y) => { const r = m[n] || FEST[n]; schirmU.laenge.value[y] = r.length; r.forEach((h, x) => d.set([...hex(h), 255], (y * 16 + x) * 4)); });
  palTex?.dispose(); palTex = tex(d, 16, 16, T.RGBAFormat); schirmU.palette.value = palTex; const [a, h, mo] = SONNE[i]; schirmU.mond.value.set(sin(mo) * 0.93, 0.36, cos(mo) * 0.93).normalize(); U.licht.value.set(sin(a) * cos(h), sin(h), cos(a) * cos(h)); schirmU.hatSterne.value = i === 1 || i === 2 ? 1 : 0; schirmU.dunst.value = [0.0013, 0.0012, 0.0012, 0.0019, 0.0013, 0.0015, 0.0012][i]; schattenAlt = true;
}

// ---- Blöcke zu Netzen ---------------------------------------------------------------------
const NORM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
let quadIdx = null; const quads = n => { if (!quadIdx || quadIdx.count < n * 6) { const m = max(n, 30000), a = new Uint32Array(m * 6); for (let i = 0; i < m; i++) a.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); quadIdx = new T.BufferAttribute(a, 1); } return quadIdx; };
function flaechen(P, D, x, y, z, k, da, off = 0, neu = 0) {
  for (let f = 0; f < 6; f++) {
    const [a, b, c] = NORM[f]; if (da(x + a, y + b, z + c)) continue;
    for (const [u, v, w] of ECK[f]) {      // Ecken dunkler, wo Nachbarn stehen
      const ax = a || (u ? 1 : -1), ay = b || (v ? 1 : -1), az = c || (w ? 1 : -1);
      const s1 = a ? da(x + a, y + ay, z) : b ? da(x + ax, y + b, z) : da(x + ax, y, z + c), s2 = a ? da(x + a, y, z + az) : b ? da(x, y + b, z + az) : da(x, y + ay, z + c), e = da(x + ax, y + ay, z + az);
      P.push(x + u, y + v, z + w); D.push(f + neu, s1 && s2 ? 0 : 3 - s1 - s2 - e, k, off);
    }
  }
}
function netz(P, D) { const g = new T.BufferGeometry(), n = P.length / 12; g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('d', new T.BufferAttribute(new Uint8Array(D), 4)); g.setIndex(quads(n)); g.setDrawRange(0, n * 6); g.computeBoundingSphere(); return g; }
let grund = null; const stein = (x, y, z) => { let i = x - X0; const j = y - Y0, k = z - Z0; return i >= 0 && j >= 0 && k >= 0 && i < NX && j < NY && k < NZ && (i = welt.m[(j * NZ + k) * NX + i]) > 0 && i !== M.balliste ? 1 : 0; };
// Neubau: neuM merkt sich, welche Steine gerade gesetzt werden; kennung unterscheidet sie von früheren im selben Netz
let neuM = null, kennung = 0, bauAlt = 9, landung = []; const steinAlt = (x, y, z) => { const i = ((y - Y0) * NZ + z - Z0) * NX + x - X0; return stein(x, y, z) && !neuM[i] ? 1 : 0; };
function baueNeu(i, dauer, glut, weit) {      // i: Liste der neuen Steine
  let a = 999, b = -999; for (const j of i) { const y = floor(j / (NX * NZ)) + Y0; a = min(a, y); b = max(b, y); } kennung = kennung % 30 + 1; U.neubau.value.set(0, a, 1 / max(1, b - a), dauer); U.neuart.value.set(kennung, glut, weit, 0);
  landung = []; for (let n = 0; n < min(i.length, 260); n++) { const j = i[i.length <= 260 ? n : floor(Math.random() * i.length)], y = floor(j / (NX * NZ)) + Y0; landung.push([j % NX + X0 + 0.5, y + 0.5, floor(j / NX) % NZ + Z0 + 0.5, ((y - a) / max(1, b - a) * 0.72 + Math.random() * 0.28) * dauer + 0.8]); } landung.sort((p, q) => p[3] - q[3]);
}
export const baut = () => !!neuM && U.neubau.value.x < U.neubau.value.w + 0.8;
// Mitte der dichtesten Stelle, damit die Kamera hinsieht
export function haeufung(l) { const o = l.map(i => [i % NX + X0 + 0.5, floor(i / (NX * NZ)) + Y0 + 0.5, floor(i / NX) % NZ + Z0 + 0.5]), n = o.map(a => o.filter(b => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 9)); return n.sort((a, b) => b.length - a.length)[0].reduce((s, b, _, q) => s.map((v, k) => v + b[k] / q.length), [0, 0, 0]); }
const bloecke = new Map();
function baueBlock(id) {
  const cy = id >> 12, cz = id >> 6 & 63, cx = id & 63, P = [], D = [], x0 = cx * CH + X0, y0 = cy * CH + Y0, z0 = cz * CH + Z0;
  for (let y = y0; y < min(y0 + CH, Y0 + NY); y++) for (let z = z0; z < min(z0 + CH, Z0 + NZ); z++) for (let x = x0; x < min(x0 + CH, X0 + NX); x++) { const k = welt.m[((y - Y0) * NZ + z - Z0) * NX + x - X0]; if (k && k !== M.balliste && y + 1 > grund[(z - Z0) * NX + x - X0]) { const i = ((y - Y0) * NZ + z - Z0) * NX + x - X0, neu = neuM && neuM[i]; flaechen(P, D, x, y, z, k, neuM && !neu ? steinAlt : stein, welt.s[i] ? W.versatz(welt, i) : 0, neu ? kennung * 8 : 0); } }
  let m = bloecke.get(id); if (!P.length) { if (m) { m.geometry.dispose(); burg.remove(m); bloecke.delete(id); } return; }
  if (!m) { m = new T.Mesh(undefined, steinMat); m.matrixAutoUpdate = false; burg.add(m); bloecke.set(id, m); } else m.geometry.dispose(); m.geometry = netz(P, D);
}
let schattenAlt = true, dreiecke = 0;
export function auffrischen(neu) {
  if (neu?.length) { neuM = new Uint8Array(welt.m.length); for (const i of neu) neuM[i] = 1; baueNeu(neu, 1.6, 9, 9); }
  if (!welt.schmutz.size) return; for (const id of welt.schmutz) baueBlock(id); welt.schmutz.clear(); schattenAlt = true; }

// ---- Welt aufbauen ---------------------------------------------------------------------------
let fahnen = null;
// ruine: Blöcke der vorigen Burg. Was dort fehlt, fliegt neu herbei. Gibt zurück, wie viele Sekunden der Aufbau dauert.
export function zeige(w, ruine = null, ruhig = false) {
  neuM = null; U.neubau.value.x = 999; let bauzeit = 0;
  welt = w; for (const m of bloecke.values()) { m.geometry.dispose(); burg.remove(m); } bloecke.clear(); stuecke.clear(); boeden.clear(); koerper.clear(); tr.length = 0; ra.length = 0;
  grund = new Float32Array(NX * NZ); for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) grund[z * NX + x] = min(W.boden(w, x + X0, z + Z0), W.boden(w, x + X0 + 1, z + Z0), W.boden(w, x + X0, z + Z0 + 1), W.boden(w, x + X0 + 1, z + Z0 + 1));
  const g = new T.BufferGeometry(), P = new Float32Array(NF * NF * 3), I = new Uint32Array((NF - 1) ** 2 * 6); let q = 0;
  // Diagonale jedes Feldes folgt dem kleineren Höhensprung, so laufen Grate und Kanten sauber durch
  for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) { const k = j * NF + i, rand = !i || !j || i === NF - 1 || j === NF - 1; P.set([i * FELD - RAND, w.h[k] - (rand ? 12 : 0), j * FELD - RAND], k * 3); if (i < NF - 1 && j < NF - 1) { if (abs(w.h[k + 1] - w.h[k + NF]) < abs(w.h[k] - w.h[k + NF + 1])) I.set([k, k + NF, k + 1, k + 1, k + NF, k + NF + 1], q); else I.set([k, k + NF, k + NF + 1, k, k + NF + 1, k + 1], q); q += 6; } }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); boeden.add(new T.Mesh(g, bodenMat), ferne(w));
  const l = w.land; U.land.value.set(l.schnee, l.wiese, l.felder || 0, w.wasser); U.strom.value = l.stroemung || 0.25; U.lava.value = l.lava || 0; stand = w.wasser; wasser.position.y = stand; wasser.visible = w.wasser > 0; for (const p of schleier) p.material.uniforms.dichte.value = max(0, p.userData.dichte + l.nebel);
  boeden.add(...N.streue(w, naturMat, sparsam)); G.stelleAuf(w, boeden, geraetMat);
  // Fahnen auf den Turmspitzen
  const fg = new T.PlaneGeometry(1, 1.9, 6, 1); fg.translate(0.5, -1, 0); fahnen = new T.InstancedMesh(fg, fahnenMat, w.fahnen.length + 1); fg.setAttribute('wind', new T.InstancedBufferAttribute(new Float32Array((w.fahnen.length + 1) * 3), 3)); fahnen.frustumCulled = false; fahnen.userData.ohneSchatten = true; boeden.add(fahnen);
  if (ruine && !ruhig) { const l = []; for (let i = 0; i < w.m.length; i++) if (w.m[i] && w.m[i] !== M.balliste && (!ruine[i] || ruine[i] === M.schutt)) l.push(i); if (l.length > 60) { neuM = new Uint8Array(w.m.length); for (const i of l) neuM[i] = 1; bauzeit = 1.6 + 1.8 * min(1, l.length / 9000); baueNeu(l, bauzeit, 1.1, 20); } }
  for (let i = 0; i < w.m.length; i++) if (w.m[i]) { const x = i % NX, z = floor(i / NX) % NZ, y = floor(i / (NX * NZ)); w.schmutz.add((y >> 4) << 12 | (z >> 4) << 6 | x >> 4); }
  setzeFahnen(); auffrischen(); return bauzeit;
}
function ferne(w) {                        // Fernes Gelände bis zum Horizont, nach außen immer gröber
  const a = []; for (let v = -RAND + 6; v < RAND - 1; v += 12) a.push(v); let s = 13, v = a.at(-1); while (v < 1250) { v += s; s *= 1.13; a.push(v); a.unshift(-v); } const n = a.length, P = new Float32Array(n * n * 3), I = [], g = new T.BufferGeometry(), in_ = v => abs(v) < RAND - 5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, m = max(abs(a[i]), abs(a[j])), y = m < RAND - 20 ? 0 : w.roh(a[i], a[j]); P.set([a[i], y - (m < RAND + 2 ? 1.5 : 0), a[j]], k * 3); if (i < n - 1 && j < n - 1 && !(in_(a[i]) && in_(a[i + 1]) && in_(a[j]) && in_(a[j + 1]))) I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); const m = new T.Mesh(g, bodenMat); m.userData.ohneSchatten = true; m.frustumCulled = false; return m;
}
const NARBE = { brand: 200, dornen: 150, glas: 100, fels: 50 };
export function setzeNarben() { for (const m of boeden.children.filter(m => m.userData.narbe)) { boeden.remove(m); m.geometry.dispose(); } for (const z of welt.narben) boeden.add(N.haufen(welt, naturMat, z, z.art)); schattenAlt = true; }
export function setzeFahnen() {
  const m = new T.Matrix4(), a = fahnen.geometry.attributes.wind;
  welt.fahnen.forEach((f, i) => { const da = W.fest(welt, f.x, f.y - 3, f.z), w = W.windBei(welt, f.y); m.makeTranslation(f.x, da ? f.y : -200, f.z); fahnen.setMatrixAt(i, m); a.setXYZ(i, w.x, 0, w.z); });
  const o = lager.position, w = W.windBei(welt, o.y + 9), n = welt.fahnen.length; m.makeTranslation(o.x + fuss.x, o.y + 10.2, o.z + fuss.z); fahnen.setMatrixAt(n, m); a.setXYZ(n, w.x, 0, w.z); fahnen.instanceMatrix.needsUpdate = a.needsUpdate = true;
}
export function setzeFelder(kosten, weit, frei = () => true) {
  for (let k = 0; k < NF * NF; k++) { const da = kosten && kosten[k] < 1e9 && welt.weg[k] === 2 && frei(k); felder[k * 4] = welt.pfad[k] * 255; felder[k * 4 + 1] = da ? (kosten[k] <= weit ? 255 : 110) : 0; felder[k * 4 + 2] = max(0, min(255, 100 + (welt.wasser - welt.h[k]) * 12)); felder[k * 4 + 3] = 255; }
  for (const z of welt.narben) for (let k = 0; k < NF * NF; k++) { const [x, y] = W.punkt(k % NF, floor(k / NF)); if (hypot(x - z.x, y - z.z) < z.R * (0.82 + 0.3 * noise(x * 3, y * 3))) felder[k * 4 + 3] = NARBE[z.art]; } felderTex.needsUpdate = true;
}

// ---- Lager: Kanone, Schanzkörbe, Zelt, Fahne ---------------------------------------------------
export const rohr = new T.Group(), lafette = new T.Group(), geist = new T.Group(); const fuss = { x: 0, z: 0 };
const teil = (g, r, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(g, ding(r, p)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
function baueRohr() {
  const g = new T.Group(), q = [[0, -2.9], [0.5, -2.8], [0.55, -2.4], [0.3, -2.2], [1.15, -1.9], [1.22, -1.2], [1.12, -1.1], [1.02, 1.2], [0.94, 1.3], [0.82, 4.2], [1.02, 4.5], [1.05, 4.9], [0.6, 5], [0.55, 4]].map(([a, b]) => new T.Vector2(a, b));
  g.add(teil(new T.LatheGeometry(q, 14), R.eisen, 0.05, 0, 0, 0, -PI / 2)); for (const [z, r] of [[1.5, 1.2], [-1.3, 1.12], [-3.4, 0.95], [-4.6, 1.08]]) g.add(teil(new T.TorusGeometry(r, 0.13, 6, 14), R.bronze, 0.12, 0, 0, z)); g.add(teil(new T.CylinderGeometry(0.4, 0.4, 3.4, 8), R.eisen, 0, 0, 0, 0, 0, 0, PI / 2)); return g;
}
function baueLafette() {
  const g = new T.Group(); for (const s of [-1, 1]) { g.add(teil(new T.BoxGeometry(0.5, 1.4, 6), R.holz, 0.05, s * 1.35, 1.35, 1.2, -0.12)); const rad = new T.Group(); rad.position.set(s * 2.05, 1.7, 0); rad.add(teil(new T.TorusGeometry(1.5, 0.24, 6, 16), R.holz, 0.1, 0, 0, 0, 0, PI / 2)); for (let i = 0; i < 4; i++) rad.add(teil(new T.BoxGeometry(0.2, 3, 0.24), R.holz, 0.02, 0, 0, 0, i * PI / 4)); rad.add(teil(new T.CylinderGeometry(0.4, 0.4, 0.7, 8), R.bronze, 0.1, 0, 0, 0, 0, 0, PI / 2)); g.add(rad); } return g;
}
function baueLager() {
  rohr.add(baueRohr()); rohr.position.y = W.ACHSE; lafette.add(baueLafette(), rohr); lager.add(lafette);
  geist.add(baueLafette()); const r = baueRohr(); r.position.y = W.ACHSE; r.rotation.x = 0.4; geist.add(r); geist.scale.setScalar(2.6); geist.visible = false; geist.userData.ohneSchatten = true; szene.add(geist);
}
const deko = new T.Group();
export const KISTENRAMPE = { bombe: 9, lanze: 12, kette: 7, ranke: 11, kraehe: 4, bohrer: 10 };
export const kistenOrt = (yaw, i) => { const f = sin(yaw), c = -cos(yaw), v = -3.2 - (i % 3) * 2.3, r = i < 3 ? 6.6 : 9; return [f * v - c * r, c * v + f * r]; };
export function setzeLager(s, yaw, kisten = {}) {       // Zelt und Körbe hinter der Kanone, Blick zur Burg bleibt frei
  lager.position.set(s.x, s.y, s.z); U.lagerort.value.set(s.x, s.y, s.z); lager.remove(deko); deko.clear(); const f = sin(yaw), c = -cos(yaw), rx = -c, rz = f, ort = (v, r) => { const x = f * v + rx * r, z = c * v + rz * r; return [x, W.boden(welt, s.x + x, s.z + z) - s.y, z]; };
  for (const [v, r] of [[4, -5], [4.5, -7.4], [4, 5], [4.5, 7.4]]) { const [x, y, z] = ort(v, r); deko.add(teil(new T.CylinderGeometry(1.15, 1, 2.4, 8), R.holz, 0.02, x, y + 1.1, z), teil(new T.CylinderGeometry(0.95, 0.95, 0.4, 8), R.fels, 0.05, x, y + 2.3, z)); }
  for (const [v, r] of [[-1.5, 4.4], [-2.6, 5.2], [-1, 5.6]]) { const [x, y, z] = ort(v, r); deko.add(teil(new T.CylinderGeometry(0.7, 0.7, 1.7, 8), R.holz, 0.08, x, y + 0.8, z)); }
  for (const [v, r] of [[-1.5, -4], [-1.5, -5], [-0.6, -4.5]]) { const [x, y, z] = ort(v, r); deko.add(teil(new T.TorusGeometry(0.3, 0.3, 5, 8), R.eisen, 0.05, x, y + 0.4, z)); }
  Object.entries(kisten).forEach(([art, n], i) => {      // je Geschossart ein Stapel, so hoch wie der Vorrat, leer steht nur die offene Kiste da
    const [x, z] = kistenOrt(yaw, i), y = W.boden(welt, s.x + x, s.z + z) - s.y, r = KISTENRAMPE[art]; if (!n) return void deko.add(teil(new T.BoxGeometry(2.1, 0.7, 2.1), R.holz, -0.05, x, y + 0.3, z, 0, yaw + i, 0.1));
    for (let e = 0; e < Math.ceil(min(n, 6) / 2); e++) { const w = -yaw + (e + i) * 0.35; deko.add(teil(new T.BoxGeometry(1.9, 1.25, 1.9), R.holz, 0.1, x, y + 0.65 + e * 1.32, z, 0, w), teil(new T.BoxGeometry(1.98, 0.4, 1.98), r, 0.2, x, y + 0.65 + e * 1.32, z, 0, w)); } });
  { const [x, y, z] = ort(-10, -8); deko.add(teil(new T.ConeGeometry(4.2, 5.4, 6), R.robe, 0.08, x, y + 2.6, z)); } { const [x, y, z] = ort(9, -10); fuss.x = x; fuss.z = z; deko.add(teil(new T.CylinderGeometry(0.13, 0.16, 10.6 - y, 5), R.holz, 0.1, x, (10.6 + y) / 2, z)); }
  lager.add(deko); setzeFahnen(); schattenAlt = true;
}

// ---- Fallende Türme, Trümmer, Rauch ---------------------------------------------------------------
const koerper = new Map(), achse = new T.Vector3();
export function neuerKoerper(k) {
  const s = new Set(), key = (x, y, z) => (y + 200) * 1048576 + (z + 400) * 1024 + x + 400; for (const v of k.vox) if (v[3] !== M.balliste) s.add(key(v[0], v[1], v[2])); const da = (x, y, z) => (s.has(key(x, y, z)) ? 1 : 0), P = [], D = []; for (const v of k.vox) if (v[3] !== M.balliste) flaechen(P, D, v[0], v[1], v[2], v[3], da, v[4]);
  const g = netz(P, D); g.translate(-k.px, -k.py, -k.pz); const m = new T.Mesh(g, steinMat); m.frustumCulled = false; stuecke.add(m); koerper.set(k.id, { m, k, o: [k.px, k.py, k.pz] }); lageKoerper();
}
export function wegKoerper(k) { const q = koerper.get(k.id); if (q) { stuecke.remove(q.m); q.m.geometry.dispose(); koerper.delete(k.id); } }
function lageKoerper() { for (const { m, k, o } of koerper.values()) { m.position.set(...W.lage(k, ...o)); m.quaternion.setFromAxisAngle(achse.set(k.dz, 0, -k.dx), k.th); } }
const TRN = 1500, RAN = 420, tr = [], ra = [], wuerfel = new T.BoxGeometry(1, 1, 1); wuerfel.setAttribute('rampe', new T.InstancedBufferAttribute(new Float32Array(TRN * 2), 2));
const truemmer = new T.InstancedMesh(wuerfel, ding(), TRN); truemmer.frustumCulled = false; truemmer.count = 0; truemmer.userData.ohneSchatten = true;
const scheibe = new T.PlaneGeometry(2, 2); scheibe.setAttribute('q', new T.InstancedBufferAttribute(new Float32Array(RAN * 4), 4)); const rauch = new T.InstancedMesh(scheibe, rauchMat, RAN); rauch.frustumCulled = false; rauch.count = 0; rauch.userData.ohneSchatten = true;
const zuf = (a, b) => a + Math.random() * (b - a);
export function stueck(x, y, z, vx, vy, vz, k, g = 1, leben = 5) { if (tr.length >= TRN) tr.splice(floor(Math.random() * 300), 1); tr.push({ x, y, z, vx, vy, vz, r: RAMPE[k] ?? k, p: k === M.licht || k === M.herz ? 0.8 : zuf(-0.05, 0.12), g, l: zuf(0.5, 1) * leben, a: zuf(0, 6), w: zuf(-7, 7), ax: zuf(-1, 1), az: zuf(-1, 1) }); }
// Nebelschwaden des Herzens auf einem Weg [Richtung, Länge] durch ein Loch nach draußen
export function nebelAus(h, [a, b, c, , aus = 6], wucht = 1) { const t = aus + zuf(0, 2.5), v = zuf(5, 9) * wucht; qualm(h.x + a * t, h.y + b * t + 0.8, h.z + c * t, zuf(0.6, 1.2), zuf(3.4, 5.4), zuf(0.6, 0.95), R.herz, a * v + zuf(-0.7, 0.7), b * v + zuf(4.5, 7.5), c * v + zuf(-0.7, 0.7), 1.9, zuf(0.32, 0.5)); }
export function qualm(x, y, z, r, leben, ton = 0.5, ramp = R.nebel, vx = 0, vy = 2, vz = 0, wachs = 1.2, dicht = 1) { if (ra.length >= RAN) ra.shift(); ra.push({ x, y, z, r, l: leben, L: leben, ton, ramp, vx, vy, vz, wachs, dicht }); }
const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
export function teilchen(dt) {
  for (let i = tr.length - 1; i >= 0; i--) { const p = tr[i]; p.l -= dt; p.vy -= 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; const g = W.boden(welt, p.x, p.z) + p.g * 0.4; if (p.y < g) { p.y = g; if (p.vy < -6) { p.vy *= -0.28; p.vx *= 0.55; p.vz *= 0.55; p.w *= 0.5; } else { p.vx = p.vz = p.vy = p.w = 0; } } if (p.l < 0) { tr[i] = tr.at(-1); tr.pop(); } }
  const a = wuerfel.attributes.rampe; tr.forEach((p, i) => { _q.setFromAxisAngle(_p.set(p.ax, 0.5, p.az).normalize(), p.a); _m.compose(_p.set(p.x, p.y, p.z), _q, _s.setScalar(p.g * min(1, p.l * 2.5))); truemmer.setMatrixAt(i, _m); a.setXY(i, p.r, p.p); }); truemmer.count = tr.length; truemmer.instanceMatrix.needsUpdate = a.needsUpdate = true;
  for (let i = ra.length - 1; i >= 0; i--) { const p = ra[i], w = W.windBei(welt, p.y); p.l -= dt; const f = p.ramp === R.herz ? 2 : 9; p.x += (p.vx + w.x * f) * dt; p.y += p.vy * dt; p.z += (p.vz + w.z * f) * dt; p.vx *= 1 - dt * 1.6; p.vz *= 1 - dt * 1.6; p.vy *= 1 - dt * 0.9; if (p.l < 0) ra.splice(i, 1); }
  const q = scheibe.attributes.q; ra.forEach((p, i) => { const t = 1 - p.l / p.L; _m.makeTranslation(p.x, p.y, p.z); rauch.setMatrixAt(i, _m); q.setXYZW(i, p.r * (0.5 + p.wachs * Math.sqrt(t)), min(1, (1 - t) * 1.6) * p.dicht, p.ton * (1 - t * 0.35), p.ramp); }); rauch.count = ra.length; rauch.instanceMatrix.needsUpdate = q.needsUpdate = true;
}
// Herzen: schweben pochend in ihrer Kammer. Zu sehen sind sie erst, wenn die Mauer offen ist.
const herzNetze = []; let wege = [], wegeAlt = -1, schwall = 0;
function baueHerz() { const g = new T.Group(), u = 0.44, bau = (r, h, s, d) => { const m = new T.Mesh(new T.BoxGeometry(s * u, u, d), ding(R.herz, 0.5)); m.material.uniforms.fest.value.y = h; m.position.set(r[0] * u, r[1] * u, 0); g.add(m); };
  for (const [x, y, n, h] of [[-1.5, 2, 2, 0.95], [1.5, 2, 2, 0.7], [0, 1, 7, 0.78], [0, 0, 7, 0.7], [0, -1, 5, 0.6], [0, -2, 3, 0.5], [0, -3, 1, 0.4]]) bau([x, y], h, n, 1.1); bau([-2, 1], 1, 1, 1.24); g.userData.ohneSchatten = true; return g; }
export function setzeHerzen(zeit, dt = 0.016) {
  // Farbiger Nebel quillt im Herzschlag durch die Löcher der offenen Kammer, sinkt ab und zieht mit dem Wind davon. Die Steine behalten ihre Farbe.
  const h0 = welt.herzen[0], lebt = h0 && h0.hp > 0 && !h0.k; if (!lebt || !h0.entdeckt) { wege = []; wegeAlt = -1; } else if (abs(zeit - wegeAlt) > 0.25) { wegeAlt = zeit; wege = W.lichtwege(welt, h0); }
  if (wege.length) for (schwall = min(5, schwall + dt * (7 + 9 * max(0, sin(zeit * 5.2)))); schwall > 1; schwall--) nebelAus(h0, wege[floor(Math.random() * wege.length)]);
  else if (lebt && h0.nah && Math.random() < dt * 2) qualm(h0.nah[0], h0.nah[1], h0.nah[2], zuf(0.6, 1.2), zuf(1.4, 2.4), 0.55, R.herz, zuf(-1.5, 1.5), zuf(0, 1.6), zuf(-1.5, 1.5), 1.6, 0.35);
  while (herzNetze.length < 3) { const g = baueHerz(); szene.add(g); herzNetze.push(g); }
  herzNetze.forEach((g, i) => {
    const h = welt.herzen[i], k = h?.k && welt.koerper.find(k => k.id === h.k), an = h && h.hp > 0 && (!h.k || k); g.visible = !!an; if (!an) return; const [x, y, z] = k ? W.lage(k, h.x, h.y, h.z) : [h.x, h.y, h.z], p = 1 + 0.14 * Math.max(0, sin(zeit * 5.2)) ** 3;
    g.position.set(x, y + sin(zeit * 1.7 + i) * 0.25, z); g.rotation.y = Math.atan2(kamera.position.x - x, kamera.position.z - z) + sin(zeit * 0.9 + i) * 0.4; g.scale.setScalar(p * (0.8 + 0.07 * h.hp));
  });
}
export const kugel = new T.Group(); const formen = {};
export function kugelAn() {
  if (kugel.parent) return; szene.add(kugel); kugel.visible = false; const rund = (r, n = 10) => new T.LatheGeometry(Array.from({ length: 7 }, (_, i) => new T.Vector2(sin(i / 6 * PI) * r, -cos(i / 6 * PI) * r)), n), form = (n, ...m) => { const g = formen[n] = new T.Group(); g.add(...m); g.visible = false; kugel.add(g); };
  form('kugel', teil(rund(0.8), R.eisen, 0.12)); form('bombe', teil(rund(1.35), R.eisen, 0.04), teil(new T.CylinderGeometry(0.3, 0.3, 0.9, 6), R.licht, 0.8, 0, 1.4, 0)); form('ranke', teil(rund(0.9, 6), R.ranke, 0.1), teil(new T.TorusGeometry(0.95, 0.16, 5, 9), R.ranke, 0.3, 0, 0, 0, 0.5));
  form('kette', teil(rund(0.75), R.eisen, 0.15, -2, 0, 0), teil(rund(0.75), R.eisen, 0.15, 2, 0, 0), teil(new T.BoxGeometry(4, 0.22, 0.22), R.bronze, 0.2)); form('bohrer', teil(new T.ConeGeometry(0.9, 3, 7), R.bronze, 0.15, 0, 0, -1, -PI / 2), teil(new T.CylinderGeometry(0.9, 0.9, 1.2, 7), R.eisen, 0.1, 0, 0, 1.1, PI / 2)); form('lanze', teil(new T.ConeGeometry(0.5, 16, 5), R.licht, 0.9, 0, 0, 0, -PI / 2));
  const fl = s => { const g = new T.Group(); g.add(teil(new T.BoxGeometry(3, 0.16, 1.5), R.robe, 0.15, s * 1.6, 0, 0)); g.name = s < 0 ? 'l' : 'r'; return g; }; form('kraehe', teil(rund(0.8, 6), R.nebel, 0.5), teil(new T.ConeGeometry(0.4, 1.4, 5), R.bronze, 0.2, 0, 0, -1.2, -PI / 2), fl(-1), fl(1));
}
// Das geladene Geschoss ragt aus der Mündung, zwei Reifen am Rohr tragen seine Farbe
const geladen = new T.Group(); let reifen = null, geladenArt = '';
export function setzeLadung(art, da, zeit) {
  if (!reifen) { reifen = [2.6, 4.7].map(z => { const m = teil(new T.TorusGeometry(z > 4 ? 1.12 : 1, 0.2, 6, 14), R.bronze, 0.3, 0, 0, -z); rohr.add(m); return m; }); rohr.add(geladen); }
  if (art !== geladenArt) { geladenArt = art; geladen.clear(); const f = formen[art].clone(true); f.visible = true; f.scale.setScalar({ kugel: 1.25, bombe: 1.05, kette: 0.75, ranke: 1.2, kraehe: 1, bohrer: 1.1, lanze: 0.45 }[art]); f.position.y = { kette: 0.7, ranke: 0.85, bohrer: 0.9, lanze: 0.6, kugel: 0.5 }[art] || 0.35; geladen.add(f); const [r, h] = { kugel: [R.bronze, 0.12], bombe: [R.robe, 0.35], lanze: [R.arkan, 0.45], kette: [R.eisen, 0.55], ranke: [R.ranke, 0.35], kraehe: [R.nebel, 0.5], bohrer: [R.bronze, 0.5] }[art]; for (const m of reifen) m.material.uniforms.fest.value.set(r, h); }
  geladen.visible = da; geladen.position.set(0, 0, art === 'lanze' ? -6.6 : -5.5); geladen.rotation.z = art === 'bohrer' ? zeit * 2 : 0;
}
export function setzeKugel(b, zeit) {      // Form und Flugrichtung des Geschosses
  for (const n in formen) formen[n].visible = n === b.art; kugel.position.set(b.x, b.y, b.z); kugel.rotation.set(0, 0, 0); kugel.rotation.order = 'YXZ'; kugel.rotation.y = Math.atan2(-b.vx, -b.vz); kugel.rotation.x = Math.atan2(b.vy, hypot(b.vx, b.vz)); if (b.art === 'kette') kugel.rotation.set(0, zeit * 11, 0); if (b.art === 'bohrer') kugel.rotation.z = zeit * 25;
  if (b.art === 'kraehe') for (const f of formen.kraehe.children) if (f.name) f.rotation.z = sin(zeit * 13) * 0.7 * (f.name === 'l' ? -1 : 1);
}

// ---- Urgewalten: Steinkugel, Meteorit und das Kolosskatapult hinter dem Lager ------------------------------
const gewalt = new T.Group(), wurfwerk = new T.Group(), wurfarm = new T.Group(), ARM = 15.2; let steinkugel = null, komet = null;
function gewaltAn() {
  if (steinkugel) return; const rund = (r, n, k = 7) => new T.LatheGeometry(Array.from({ length: k }, (_, i) => new T.Vector2(sin(i / (k - 1) * PI) * r, -cos(i / (k - 1) * PI) * r)), n);
  steinkugel = new T.Group(); steinkugel.add(teil(rund(6.5, 12, 9), R.stein, 0.34)); for (const [rx, ry] of [[0, 0], [PI / 2, 0], [0, PI / 2]]) steinkugel.add(teil(new T.TorusGeometry(6.45, 0.55, 5, 18), R.eisen, 0.12, 0, 0, 0, rx, ry));
  komet = new T.Group(); komet.add(teil(rund(4.6, 7, 6), R.fels, 0.06)); for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 8, r = Math.sqrt(1 - y * y), a = i * 2.4; komet.add(teil(new T.BoxGeometry(2.2, 2.2, 2.2), i % 3 ? R.licht : R.akzent, i % 3 ? 0.75 : 0.6, cos(a) * r * 3.7, y * 3.7, sin(a) * r * 3.7, a, a * 2)); }
  gewalt.add(steinkugel, komet); gewalt.visible = false; szene.add(gewalt);
  const balken = (l, d, x, y, z, rx = 0, ry = 0, p = 0.1) => teil(new T.BoxGeometry(d, d, l), R.holz, p, x, y, z, rx, ry); for (const s of [-1, 1]) { wurfwerk.add(balken(30, 1.8, s * 8, 1, 0), balken(24, 1.5, s * 8, 10.5, 5.6, 1.08, 0, 0.18), balken(24, 1.5, s * 8, 10.5, -5.6, -1.08, 0, 0.05), balken(14, 1, s * 8, 8, 0, 0, 0, 0.14)); for (const z of [-13, 13]) wurfwerk.add(teil(new T.CylinderGeometry(2.6, 2.6, 1.4, 10), R.holz, 0.2, s * 9.8, 2.4, z, 0, 0, PI / 2), teil(new T.CylinderGeometry(0.8, 0.8, 1.8, 7), R.bronze, 0.3, s * 9.9, 2.4, z, 0, 0, PI / 2)); }
  for (const z of [-13, 0, 13]) wurfwerk.add(balken(18, 1.6, 0, 1, z, 0, PI / 2)); wurfwerk.add(teil(new T.CylinderGeometry(0.9, 0.9, 19, 8), R.eisen, 0.2, 0, 20, 0, 0, 0, PI / 2));
  wurfarm.position.y = 20; wurfarm.add(balken(ARM + 9, 1.7, 0, 0, ARM / 2 - 4.5, 0, 0, 0.22), teil(new T.BoxGeometry(8, 8, 7), R.eisen, 0.08, 0, -3.5, -9), teil(new T.BoxGeometry(8.6, 1.2, 7.6), R.bronze, 0.3, 0, -1, -9)); for (const z of [3, 8, 13]) wurfarm.add(teil(new T.BoxGeometry(2.2, 2.2, 0.8), R.bronze, 0.25, 0, 0, z)); wurfwerk.add(wurfarm); wurfwerk.visible = false; szene.add(wurfwerk);
}
// t = Sekunden seit dem Lösen der Sperre, dauer = bis die Kugel fliegt. Gibt die Spitze des Arms zurück, dort liegt sie so lange.
export function setzeKoloss(o, t = 0, dauer = 1) {
  if (!o) { wurfwerk.visible = false; return null; } gewaltAn(); const k = min(1, t / dauer), los = 1.166, a = k < 1 ? -0.9 + (los + 0.9) * k * k * k : los + 0.75 * (1 - Math.exp(-(t - dauer) * 5) * cos((t - dauer) * 4));
  wurfwerk.visible = true; wurfwerk.position.set(o.x, o.y, o.z); wurfwerk.rotation.y = -o.yaw; wurfarm.rotation.x = -a; const h = cos(a) * ARM; return [o.x - sin(o.yaw) * h, o.y + 20 + sin(a) * ARM, o.z + cos(o.yaw) * h];
}
export function setzeGewalt(b, zeit) { if (!b || b.art === 'beben') { gewalt.visible = false; return; } gewaltAn(); gewalt.visible = true; steinkugel.visible = b.art === 'koloss'; komet.visible = b.art === 'meteor'; gewalt.position.set(b.x, b.y, b.z); gewalt.rotation.set(zeit * (b.art === 'koloss' ? 1.6 : 5), zeit * 0.7, 0); }

// ---- Gegenwehr: Bolzen, Blitz, Strahl, steigendes Wasser -----------------------------------------------
const bolzen = new T.Group(), brocken = new T.Group(), strahler = new T.Group(); const LADUNG = { drache: 5, dornen: 11, sturm: 12, flut: 0, spiegel: 5, schmiede: 5, riese: 5 };
// Besatzung bewegen; fällt ein Posten, fliegen Bretter und Beschläge davon
export function setzeBesatzung(ort, dt, zeit, wartet, scharf) {
  if (G.bewege(welt, ort, dt, zeit, wartet, scharf, a => { const [x, y, z] = a.b.q.fuss; for (let i = 0; i < 18; i++) stueck(x + zuf(-2, 2), y + zuf(2, 5), z + zuf(-2, 2), zuf(-11, 11), zuf(3, 15), zuf(-11, 11), i % 4 ? M.holz : M.stoff, zuf(0.35, 0.9), 6); for (let i = 0; i < 4; i++) qualm(x, y + 3, z, zuf(1, 2), zuf(0.8, 1.6), 0.5, R.nebel, zuf(-6, 6), zuf(1, 5), zuf(-6, 6)); })) schattenAlt = true;
}
export const postenSchiesst = G.schuss;
// ---- Magier über der Burg (nur Stufe V): aufrechte Pixelfigur, dreht sich zur Kamera ------------------------------
const magierMat = mat(`varying vec2 bu; void main(){ bu = uv; vec4 w = modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`, `
varying vec2 bu; uniform sampler2D figur; uniform float schwund;
void main(){ vec4 c = texture2D(figur, bu); if (c.a < .5 || h1(vec3(floor(bu * vec2(24., 35.)), 3.)) < schwund) discard; gl_FragColor = vec4(clamp(c.r + (c.b > .5 ? sin(zeit * 6.) * .12 : 0.) + blitz * .3, 0., 1.), c.g * 255. / 15., c.b, 1.); }`, { figur: { value: null }, schwund: { value: 0 } }, { side: T.DoubleSide });
const magierFigur = new T.Mesh(new T.PlaneGeometry(24, 35), magierMat); magierFigur.visible = false; magierFigur.frustumCulled = false; magierFigur.userData.ohneSchatten = true; const gestalten = {};
export function magierAn(kopf, leib, arme) { for (const k in arme) { const d = new Uint8Array(24 * 35 * 4), Z = { 1: [R.akzent, 0.2], 2: [R.akzent, 0.42], 3: [R.akzent, 0.68], f: [R.akzent, 0.03], h: [R.bronze, 0.55], H: [R.bronze, 0.8], e: [R.herz, 0.9, 1], m: [R.eisen, 0.5], M: [R.eisen, 0.8], g: [R.bronze, 0.55], G: [R.bronze, 0.9], b: [R.eisen, 0.55], B: [R.eisen, 0.95] }, male = (z, x0, y0) => z.forEach((s, j) => [...s].forEach((c, i) => { const q = Z[c]; if (q) for (const x of [x0 + i, 23 - x0 - i]) { const n = ((34 - y0 - j) * 24 + x) * 4; d[n] = q[1] * 255; d[n + 1] = q[0]; d[n + 2] = q[2] ? 255 : 0; d[n + 3] = 255; } })); male(leib, 0, 16); male(arme[k].z, 0, arme[k].y); male(kopf, 4, 0); gestalten[k]?.dispose(); gestalten[k] = tex(d, 24, 35, T.RGBAFormat, T.UnsignedByteType, T.NearestFilter, false); } }
export function setzeMagier(p, zeit = 0, wirkt = false, schwund = 0) { if (!p) { magierFigur.visible = false; return; } if (!magierFigur.parent) szene.add(magierFigur); magierFigur.visible = schwund < 1; magierMat.uniforms.figur.value = gestalten[wirkt ? 'wirkt' : 'ruht']; magierMat.uniforms.schwund.value = schwund; const k = 0.8; magierFigur.scale.setScalar(k); magierFigur.position.set(p[0], p[1] + 14 + sin(zeit * 1.1) * 1.6, p[2]); magierFigur.rotation.y = Math.atan2(kamera.position.x - p[0], kamera.position.z - p[2]); }
export function setzeWehr(art, ladung, warnt) { U.wehr.value.set(LADUNG[art] ?? 5, ladung, warnt ? 1 : 0); }
export function setzeBolzen(p, d, typ) {      // Bolzen, Pfeil oder brennender Stein
  if (!bolzen.parent) { brocken.add(teil(new T.BoxGeometry(1.9, 1.9, 1.9), R.licht, 0.75), teil(new T.BoxGeometry(2.3, 1.3, 1.3), 1, 0.2), teil(new T.BoxGeometry(1.3, 1.3, 2.3), 1, 0.3)); szene.add(brocken); bolzen.add(teil(new T.CylinderGeometry(0.22, 0.22, 7, 6), R.holz, 0.25, 0, 0, 0, PI / 2), teil(new T.ConeGeometry(0.7, 2, 5), R.eisen, 0.3, 0, 0, -4.2, -PI / 2), teil(new T.BoxGeometry(1.8, 0.14, 1.6), R.robe, 0.3, 0, 0, 3), teil(new T.BoxGeometry(0.14, 1.8, 1.6), R.robe, 0.3, 0, 0, 3)); szene.add(bolzen); }
  const wurf = typ === 'katapult'; bolzen.visible = !!p && !wurf; brocken.visible = !!p && wurf; if (!p) return; if (wurf) { brocken.position.set(...p); brocken.rotation.set(p[0] * 0.11, p[2] * 0.09, 0); return; } bolzen.scale.setScalar(typ === 'schuetze' ? 0.4 : 0.65); bolzen.position.set(...p); bolzen.rotation.order = 'YXZ'; bolzen.rotation.set(Math.atan2(d[1], hypot(d[0], d[2])), Math.atan2(-d[0], -d[2]), 0);
}
export function setzeStrahl(von, bis, dick, ramp, zacken = 0) {      // gerader Strahl oder gezackter Blitz aus Stäben
  while (strahler.children.length < 12) strahler.add(teil(new T.CylinderGeometry(1, 1, 1, 5), ramp, 0.9)); if (!strahler.parent) { strahler.userData.ohneSchatten = true; szene.add(strahler); } strahler.visible = !!von; if (!von) return; const n = zacken ? 12 : 1, p = i => von.map((v, k) => v + (bis[k] - v) * i / n + (i && i < n ? (Math.random() - 0.5) * zacken : 0)), hoch = new T.Vector3(0, 1, 0); let a = p(0);
  strahler.children.forEach((m, i) => { m.visible = i < n; if (i >= n) return; const b = p(i + 1), d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(hoch, d.normalize()); m.scale.set(dick, l, dick); m.material.uniforms.fest.value.set(ramp, 0.9); a = b; });
}

// ---- Zeichnen ----------------------------------------------------------------------------------------
const _v = new T.Vector3(); let schattenT = 0;
export const auf2D = (x, y, z) => { _v.set(x, y, z).project(kamera); return { x: (_v.x * 0.5 + 0.5) * BW, y: (0.5 - _v.y * 0.5) * BH, vorn: _v.z < 1 }; };
export const strahl = (nx, ny) => { _v.set(nx, ny, 0.5).unproject(kamera).sub(kamera.position).normalize(); return [_v.x, _v.y, _v.z]; };
export function setze({ zeit, karte, blitz = 0, hell = 0 }) { U.zeit.value = zeit; U.karte.value = karte; U.blitz.value = blitz; schirmU.schuss.value = hell; }
export function zeichne(dt) {
  if (neuM) {      // Aufbau läuft: Staub, wo ein Stein landet, Schatten wächst mit
    const v = U.neubau.value; v.x += dt; while (landung.length && landung[0][3] < v.x) { const [x, y, z] = landung.shift(); qualm(x, y, z, zuf(0.7, 1.5), zuf(0.4, 1), zuf(0.35, 0.7), R.nebel, zuf(-3, 3), zuf(0, 3), zuf(-3, 3)); }
    if ((bauAlt += dt) > 0.12) { bauAlt = 0; schattenAlt = true; } if (fahnen) fahnen.visible = !baut() || U.neuart.value.y > 5; if (v.x > v.w + U.neuart.value.y + 2) { neuM = null; schattenAlt = true; fahnen.visible = true; }
  }
  lageKoerper(); schattenT -= dt; if (abs(stand - welt.wasser) > 0.01) { stand += max(-1, min(1, welt.wasser - stand)) * min(1, dt * 4); wasser.position.y = stand; U.land.value.w = stand; }
  if (schattenAlt || (koerper.size && schattenT < 0)) {
    schattenAlt = false; schattenT = 0.05; const l = U.licht.value; lichtKam.position.set(l.x * 300, 40 + l.y * 300, l.z * 300); lichtKam.lookAt(0, 40, 0); lichtKam.updateMatrixWorld(); lichtKam.updateProjectionMatrix(); U.zuLicht.value.multiplyMatrices(lichtKam.projectionMatrix, lichtKam.matrixWorldInverse);
    const aus = szene.children.concat(boeden.children).filter(o => o.userData.ohneSchatten && o.visible); aus.forEach(o => { o.visible = false; }); U.schatten.value = null; szene.overrideMaterial = schattenMat; ren.setRenderTarget(schattenZiel); ren.clear(); ren.render(szene, lichtKam); szene.overrideMaterial = null; U.schatten.value = schattenZiel.depthTexture; aus.forEach(o => { o.visible = true; });
  }
  kamera.updateMatrixWorld(); schirmU.auge.value.copy(kamera.position); kamera.getWorldDirection(schirmU.blick.value); schirmU.zurueck.value.multiplyMatrices(kamera.matrixWorld, kamera.projectionMatrixInverse); schirmU.nah.value = kamera.near; schirmU.fern.value = kamera.far;
  ren.setRenderTarget(ziel); ren.clear(); ren.render(szene, kamera); dreiecke = ren.info.render.triangles; ren.setRenderTarget(null); ren.render(schirmSz, schirmKam);
}
export const info = () => ({ dreiecke, bloecke: bloecke.size, teile: tr.length, rauch: ra.length });
