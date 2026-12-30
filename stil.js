// Stil: sieben Stimmungen mit streng begrenzten Farbrampen (dunkel → hell) und das Werkzeug dafür.
// Alles wird als Helligkeitswert gezeichnet und erst zum Schluss mit Filmkorn auf die Rampe gerastert.

export const MOODS = [
  { id: 'glut', name: 'Blutabend',
    sky: ['#120709', '#2a0e12', '#4b161a', '#7d2020', '#b22e25', '#dc4a2b', '#ef7038', '#f69a54', '#f9cd8c'],
    stein: ['#040606', '#091110', '#10211c', '#1b3c2d', '#2f6a42', '#5aa75c', '#a6e08c'],
    akzent: ['#060407', '#110b14', '#211726', '#38273c', '#5b4058', '#8d6673', '#cf9f92'],
    fels: ['#040606', '#081010', '#0e1d1a', '#17342a', '#28573b', '#488650', '#86c274'],
    nebel: ['#3a2430', '#6d4a52', '#b08a74', '#ecd7a2'], licht: ['#7d2a14', '#f08a2e', '#ffe08a'], herz: ['#5f1fae', '#b062ff', '#f0dcff'], wiese: ['#050706', '#10130b', '#22240f', '#403c18', '#6c5a25', '#a0813a', '#d6b964'], schnee: ['#1a1420', '#3c2c3a', '#75505a', '#b98a80', '#ecc9a8', '#fbeed2'], ui: '#ef7038' },
  { id: 'mond', name: 'Türkisnacht',
    sky: ['#05131a', '#08232b', '#0b3942', '#0f525b', '#187076', '#3a918f', '#77b3a4', '#b5cdb1', '#eae7c6'],
    stein: ['#0a161a', '#15292e', '#2a474b', '#4e706e', '#879f93', '#c1cbb4', '#f3efd6'],
    akzent: ['#1b0d0b', '#3a1810', '#6c2a15', '#a4431b', '#d66328', '#f08c47', '#fcca8e'],
    fels: ['#03090b', '#071518', '#0e272a', '#1b4040', '#335f58', '#618b74', '#a8b88d'],
    nebel: ['#0f3f47', '#2f7577', '#7bab9f', '#d3dfc3'], licht: ['#6c2a15', '#e8792f', '#ffd98c'], herz: ['#7a1230', '#ff4a6a', '#ffd3cc'], wiese: ['#03100f', '#08211d', '#103a31', '#1f5a48', '#418363', '#7fb083', '#c6d6a4'], schnee: ['#123039', '#27545c', '#5b8f90', '#a3c6bb', '#dfe9d4', '#f8f6e4'], ui: '#f08c47' },
  { id: 'nebula', name: 'Sternennebel',
    sky: ['#05040a', '#0c0914', '#180e27', '#321440', '#5e1a5a', '#98266f', '#cb3f78', '#e8738a', '#f6bba2'],
    stein: ['#060405', '#130e0d', '#261e1b', '#42342d', '#6a5645', '#9a8065', '#d6bc92'],
    akzent: ['#05060e', '#0e1323', '#1a2440', '#2d3e68', '#4d6698', '#839cc2', '#c8dae4'],
    fels: ['#040306', '#0c090f', '#19131a', '#2e2529', '#4e3f3b', '#7a6450', '#b49b75'],
    nebel: ['#161a3a', '#2c3767', '#54679c', '#9db1c8'], licht: ['#1c4a86', '#4fa8e0', '#d6f6ff'], herz: ['#8a4a08', '#ffae2b', '#fff0b8'], wiese: ['#08040b', '#160c17', '#2a1929', '#472e40', '#6f4e5f', '#a27e7e', '#d2b59e'], schnee: ['#141428', '#2b3052', '#525f8c', '#8c9fc2', '#c6d4e4', '#f0f4f4'], ui: '#e8738a' },
  { id: 'sturm', name: 'Gewitter',
    sky: ['#09070d', '#140e19', '#241a29', '#3a2a3f', '#57435c', '#7b6481', '#a38da8', '#c9bacb', '#f0e8ea'],
    stein: ['#070506', '#151010', '#29201d', '#45372a', '#6a5638', '#98814f', '#d3bd80'],
    akzent: ['#07080e', '#131622', '#252b3a', '#404a62', '#667289', '#98a4b2', '#dbe0dd'],
    fels: ['#050507', '#0f1015', '#1c1e28', '#323846', '#545c6e', '#858ea0', '#cdd4d9'],
    nebel: ['#241c2e', '#45384f', '#786884', '#b4a5b8'], licht: ['#7a4a16', '#e8b040', '#fff2b0'], herz: ['#0d6a5a', '#39e0b0', '#dcfff0'], wiese: ['#060706', '#11140f', '#21271a', '#3a432a', '#606a42', '#929666', '#c9c795'], schnee: ['#1d1a26', '#3a3746', '#686878', '#a0a3b0', '#d4d6da', '#f6f4f0'], ui: '#e8b040' },
  { id: 'morgen', name: 'Goldmorgen',
    sky: ['#1d1a24', '#3a3040', '#64505a', '#977468', '#c49a76', '#e4bf8c', '#f3d9a8', '#fbebc8', '#fff8e6'],
    stein: ['#0a0809', '#1a1514', '#332a26', '#594a3f', '#8c775f', '#c4ab83', '#f3e2b8'],
    akzent: ['#060810', '#101728', '#1e2b44', '#324868', '#55708f', '#8ea5b5', '#d0dcd8'],
    fels: ['#080707', '#171412', '#2c2620', '#4a3f33', '#75644d', '#a8926c', '#dfca9c'],
    wiese: ['#080b05', '#161d0c', '#2a3515', '#475220', '#747a32', '#a9a750', '#dcd586'], schnee: ['#3a3440', '#6c5f68', '#a99a98', '#d9cdbf', '#f4ebd9', '#fffaf0'],
    nebel: ['#5a4a52', '#94807c', '#cdb59c', '#f3e2c0'], licht: ['#8a2f12', '#f5922e', '#ffe9a0'], herz: ['#7a1238', '#ff3f6a', '#ffd6d0'], ui: '#e4a24e' },
  { id: 'asche', name: 'Aschenglut',
    sky: ['#08090b', '#141518', '#232427', '#3a3935', '#595144', '#83704c', '#b3904f', '#dcb866', '#f6e3a6'],
    stein: ['#070504', '#130d0a', '#231813', '#3a271d', '#573c2b', '#80593f', '#b98a66'],
    akzent: ['#0c0605', '#241009', '#46200f', '#74371a', '#a5572a', '#cf8647', '#efc28a'],
    fels: ['#040405', '#0b0b0d', '#171719', '#292829', '#433f3e', '#675f57', '#988b75'],
    nebel: ['#26241f', '#4b463b', '#7d7460', '#b8ab8a'], licht: ['#8a1c08', '#ff6a1a', '#ffd27a'], herz: ['#0e3f9a', '#2fb0ff', '#d4f4ff'], wiese: ['#060605', '#11100c', '#211e15', '#3a3423', '#5b5339', '#887e57', '#bdb081'], schnee: ['#1c1c1e', '#3a3a3b', '#64625e', '#97928a', '#c9c2b2', '#efe8d4'], ui: '#e0a83a' },
  { id: 'blau', name: 'Blaue Stunde',
    sky: ['#0a1230', '#152350', '#27407a', '#41659f', '#6b90bd', '#9db9d0', '#cbd9dc', '#ebeada', '#fbf6e2'],
    stein: ['#0d0f1c', '#1c2236', '#364056', '#616b7c', '#979c9f', '#cfcabb', '#f8f2dc'],
    eigen: ['#10050c', '#240a18', '#431226', '#6a1c38', '#8f2d4c', '#b9506a', '#de8f9a'],      // Neriths Weinrot
    akzent: ['#150a0c', '#311517', '#5c2723', '#8f4230', '#bf6742', '#e09963', '#f6d29a'],
    fels: ['#060915', '#101729', '#1f2a40', '#364559', '#586a74', '#8a9890', '#c5c9ac'],
    wiese: ['#051014', '#0b2124', '#153932', '#27573d', '#4b7f4a', '#86aa60', '#cdd58c'], schnee: ['#2a3a66', '#4f6a98', '#86a4c2', '#bdd0d8', '#e6ebe2', '#fdfaee'],
    nebel: ['#2d4a7a', '#5f84a8', '#a3bdc8', '#e3e6d6'], licht: ['#8f4230', '#ffa04a', '#ffeab0'], herz: ['#7a1230', '#ff4a6a', '#ffd3cc'], ui: '#e08a52' },
  { id: 'mittag', name: 'Heller Tag',
    sky: ['#2c58a0', '#3767ae', '#4577ba', '#588ac7', '#76a3d5', '#99bee2', '#bcd6ea', '#dbe8ee', '#f8f4e2'],
    stein: ['#1a1512', '#392f26', '#625343', '#8f7c64', '#b9a588', '#dccbac', '#f7edd2'],
    akzent: ['#150c0a', '#33190f', '#5f3018', '#8f5027', '#b9783f', '#d9a566', '#f3d9a2'],
    fels: ['#17140f', '#302c22', '#544e3e', '#80775f', '#a99f84', '#cdc4a8', '#eee7cd'],
    wiese: ['#0c1508', '#18290d', '#2a4413', '#44661c', '#668b2a', '#92b043', '#c8d676'], schnee: ['#4a5a7a', '#7a8ea8', '#a9bccb', '#d0dbdd', '#ecefe4', '#fffcf0'],
    nebel: ['#5a7ea8', '#8badc8', '#bcd2de', '#e8eee6'], licht: ['#8f4a16', '#f0a03a', '#fff0b4'], herz: ['#7a1238', '#ff3f6a', '#ffd6d0'], ui: '#f0a03a' },
  { id: 'firn', name: 'Sternfirn',
    sky: ['#0a0807', '#0f0d0c', '#131515', '#162322', '#1a3735', '#225450', '#2f7a74', '#5cb4aa', '#e2fbf3'],
    stein: ['#030303', '#070808', '#0d0f0f', '#161b1b', '#253130', '#46605d', '#9cc9c1'],
    akzent: ['#070505', '#120d0c', '#231a17', '#3b2d27', '#5b463c', '#8a6e5c', '#c7a98d'],
    fels: ['#040404', '#0a0a0a', '#141515', '#232828', '#3a4847', '#5f7f7b', '#a4ccc5'],
    wiese: ['#050706', '#0b1110', '#15201e', '#233633', '#3b5a55', '#648f87', '#a9d4ca'], schnee: ['#0e2524', '#1d4442', '#34706c', '#5fa39c', '#9dd2c8', '#e0f8ef'],
    nebel: ['#123331', '#28605c', '#5ba39b', '#c0e8de'], licht: ['#6c2a15', '#e8792f', '#ffd98c'], herz: ['#7a1230', '#ff4a6a', '#ffd3cc'], ui: '#6fd0c4' },
];
export const FEST = {                     // in jeder Stimmung gleich
  eisen: ['#06080a', '#11171b', '#212c32', '#3a4b52', '#61777c', '#97adac', '#dbe6df'],
  holz: ['#080405', '#170c0b', '#2c1712', '#4a281b', '#6d3f27', '#956038', '#c28d57'],
  robe: ['#100405', '#260709', '#470c0f', '#761717', '#a82a20', '#d2503a', '#f0906a'],
  bronze: ['#0b0705', '#241409', '#4a2c12', '#7d4f1f', '#b07c35', '#dcb163', '#fbe6a8'],
  ranke: ['#050c07', '#0d2113', '#1c4220', '#34702e', '#62a544', '#a4d86a', '#e4f7a4'],
  arkan: ['#06101a', '#0d2a3c', '#17566c', '#2f94a4', '#7bd6d2', '#e4fff4'],
  reich: ['#e8792f', '#5fb4e8', '#9fb0b4', '#7cc455', '#e6dcc0', '#dcb163'],   // Pulver, Arkan, Stein, Wildwuchs, Gebein, Uhrwerk
  eigen: ['#0b0a09', '#1e1a17', '#3a332c', '#5d5346', '#8a7d67', '#b5a786', '#e2d8bb'],      // Eigenfarbe des Magiers: Grumdals Stein, eine Stimmung kann sie ersetzen
  nacht: '#040406', knochen: '#e6dcc0',
};

export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const pack = h => { const [r, g, b] = hex(h); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };
export const hash = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// Kachelbares Wolkenrauschen, 256 × 256, Werte 0…1
const N = 256, field = new Float32Array(N * N);
{
  let amp = 1; const smooth = t => t * t * (3 - 2 * t);
  for (const cells of [4, 8, 16, 32, 64]) {
    const s = N / cells;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y);
      const h = (a, b) => hash(a % cells, b % cells, cells);
      field[y * N + x] += amp * ((h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v);
    }
    amp *= 0.52;
  }
  let lo = 9, hi = -9; for (const v of field) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - lo) / (hi - lo);
}
export const noise = (x, y) => field[((y | 0) & 255) * N + ((x | 0) & 255)];

// Filmkorn: Zufall ohne grobe Klumpen, −0,5…0,5
const GR = 128, grainTile = new Float32Array(GR * GR);
{
  const raw = Array.from({ length: GR * GR }, (_, i) => hash(i % GR, Math.floor(i / GR), 77));
  const hp = raw.map((v, i) => {
    const x = i % GR, y = Math.floor(i / GR); let s = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s += raw[((y + b + GR) % GR) * GR + (x + a + GR) % GR];
    return v - s / 4;
  });
  hp.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).forEach(([, i], rank) => { grainTile[i] = rank / (GR * GR) - 0.5; });
}
export const grain = (x, y) => grainTile[(y & 127) * GR + (x & 127)];

// Zeichenplatte: je Pixel Rampe + Helligkeit
export class Plate {
  constructor(w, h) { this.w = w; this.h = h; this.tone = new Float32Array(w * h); this.ramp = new Int8Array(w * h).fill(-1); this.x0 = 0; this.x1 = w; }
  wipe(x0, x1) { this.x0 = Math.max(0, x0); this.x1 = Math.min(this.w, x1); for (let y = 0; y < this.h; y++) this.ramp.fill(-1, y * this.w + this.x0, y * this.w + this.x1); }   // Streifen neu zeichnen
  put(x, y, ramp, tone) { if (x < this.x0 || y < 0 || x >= this.x1 || y >= this.h) return; const i = y * this.w + x; this.ramp[i] = ramp; this.tone[i] = tone; }
  add(x, y, d) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.tone[y * this.w + x] += d; }
  clear(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.ramp[y * this.w + x] = -1; }
  rect(x, y, w, h, ramp, tone) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(Math.round(x) + i, Math.round(y) + j, ramp, tone); }
  // Laubballen oder Kugel, von links oben beleuchtet
  ball(cx, cy, r, ramp, dark, light, rough = 0) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.sqrt(x * x + y * y) / r + (rough ? (hash(cx + x, cy + y, 3) - 0.5) * rough : 0);
      if (d > 1) continue;
      this.put(Math.round(cx + x), Math.round(cy + y), ramp, dark + (light - dark) * Math.max(0, Math.min(1, 0.45 - (x * 0.55 + y * 0.75) / r)));
    }
  }
  bake(ramps, canvas) {                   // nur der Streifen x0…x1 wird übertragen
    const c = canvas || document.createElement('canvas'); if (c.width !== this.w || c.height !== this.h) { c.width = this.w; c.height = this.h; }
    const w = this.x1 - this.x0; if (w <= 0) return c;
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, this.h), out = new Uint32Array(img.data.buffer), R = ramps.map(r => r.map(pack));
    for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) {
      const i = y * this.w + x + this.x0, r = this.ramp[i]; if (r < 0) continue;
      const k = R[r], v = Math.floor(this.tone[i] + 0.5 + grain(x + this.x0, y) * 0.95);
      out[y * w + x] = k[v < 0 ? 0 : v >= k.length ? k.length - 1 : v];
    }
    ctx.putImageData(img, this.x0, 0);
    return c;
  }
}
// 8 × 8-Zeichen aus 16 Hexziffern
export function glyph(ctx, code, x, y, q, c) {
  ctx.fillStyle = c;
  for (let j = 0; j < 8; j++) { const b = parseInt(code.substr(j * 2, 2), 16); for (let i = 0; i < 8; i++) if (b >> (7 - i) & 1) ctx.fillRect(x + i * q, y + j * q, q, q); }
}
