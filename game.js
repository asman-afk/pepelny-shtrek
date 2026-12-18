/* Пепельный штрек · generated from js/ by node build.mjs */
(function () {
"use strict";
const modules = Object.create(null);
modules.world = (() => {
// One logical pixel per cell. Rendering uses lazily rebuilt 48-cell chunks;
// the material update is separate from rendering and only visits the active view.

const TILE = 1;
const MAT = Object.freeze({
  AIR: 0, DIRT: 1, ROCK: 2, BEDROCK: 3, SAND: 4, WATER: 5, LAVA: 6,
  FIRE: 7, STEAM: 8, COPPER: 9, SILVER: 10, EMBER: 11, RELIC: 12,
  OBSIDIAN: 13, TIMBER: 14, COAL: 15, BASALT: 16, ASH: 17,
});

const {
  AIR, DIRT, ROCK, BEDROCK, SAND, WATER, LAVA, FIRE, STEAM, COPPER,
  SILVER, EMBER, RELIC, OBSIDIAN, TIMBER, COAL, BASALT, ASH,
} = MAT;

const HARDNESS = Object.freeze([
  Infinity, 1, 1, Infinity, 1, Infinity, Infinity, Infinity, Infinity,
  1, 2, 3, 3, 2, 1, 1, 2, 1,
]);
const MATERIAL_NAME = Object.freeze([
  'Воздух', 'Грунт', 'Сланец', 'Коренная порода', 'Песок', 'Вода', 'Лава',
  'Огонь', 'Пар', 'Медь', 'Серебро', 'Жар-руда', 'Реликт', 'Обсидиан',
  'Дерево', 'Уголь', 'Базальт', 'Пепел',
]);

const RESOURCE = { [COPPER]: 'copper', [SILVER]: 'silver', [EMBER]: 'ember', [RELIC]: 'relic' };
const SOLID = new Uint8Array([0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
const MOBILE = new Uint8Array([0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
const OPEN = new Uint8Array([1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const FUEL = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0]);

const CHUNK = 48;
const MAX_SAVED_EDITS = 32768;
const LIFE = { [FIRE]: 29, [STEAM]: 109 };
const PALETTE = [
  ['00000000'],                                                    // AIR
  ['483940','554047','5b4447','654b49','5b4748','79574c','87634f','976e51'],
  ['30303c','36343d','3b3a45','403d46','42404a','494551','54515d','635866'],
  ['171922','1c1e27','20212b','252632','272737','2d2d38','303042','373749'],
  ['8b6149','9a684c','a36e4d','a57451','b17d57','bd865c','c58a61','d29b6c'],
  ['124461de','18546fe7','1b647ef0','20718df0','1e7997ec','2d88a2ed','46a9c4ec','7cded2f0'],
  ['aa253b','b72d3d','c83a40','de4b40','eb5a40','f47148','ff9c55','ffcf70'],
  ['fc7038a0','ff7633bb','ff8940c9','ff9e3cde','ffb546e6','ffd15af2','ffe273f7','fff6c1ff'],
  ['8099aa4a','7f9ab757','87aac66c','a4bbc879','b7c2c282','bbd0d291','cad8dba5','cfe0e1bd'],
  ['6d4246','8d5146','aa5c47','c06d4d','ce7951','dd9060','efaf72','ffd290'],
  ['51616d','5d707f','6e8596','859eac','9bb3c1','b2cad5','ccdce1','edf2e8'],
  ['722a44','8a3247','a0394f','bd424e','d24f4d','ee6151','fc8459','ffc171'],
  ['97c3a9','bed591','e6ecac','fff8cd','ffd591','a2e2c2','dfffe4','ffffed'],
  ['382c43','41324c','483654','53415f','65506a','786486','9c81ae','bca2c7'],
  ['4b323b','67423e','794d46','8a5446','9a654f','a97052','c3865d','d59f6c'],
  ['211e29','28242e','2b262e','2c2733','302a35','37303b','413947','4b4352'],
  ['2f2533','352a36','3b2d3c','3f3242','443343','4d394a','564353','685168'],
  ['504551','655461','6a5865','78616e','816975','8a737a','9e8490','b5959e'],
];
const RGBA = PALETTE.map(colors => colors.map(hex => {
  const n = Number.parseInt(hex + (hex.length === 6 ? 'ff' : ''), 16) >>> 0;
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}));
const CSS = RGBA.map(colors => colors.map(([r, g, b, a]) => 'rgba(' + r + ',' + g + ',' + b + ',' + a / 255 + ')'));

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
const dimension = (n, fallback) => clamp(Math.floor(finite(n, fallback)), 64, 1536);
function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
function seedBits(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return mix(seed | 0);
  let n = 2166136261;
  for (const char of String(seed ?? 'ash-shaft')) n = Math.imul(n ^ char.codePointAt(0), 16777619);
  return mix(n);
}
function newChunkCanvas() {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(CHUNK, CHUNK);
  if (typeof document !== 'undefined' && document.createElement) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = CHUNK;
    return canvas;
  }
  return null;
}

class World {
  constructor(seed, options = {}) {
    this.seed = seed ?? 'ash-shaft';
    this.width = dimension(options.width, 768);
    this.height = dimension(options.height, 560);
    this.level = clamp(Math.floor(finite(options.level, 0)), 0, 999);
    this.surfaceY = Math.min(52, Math.max(20, Math.floor(this.height * 0.22)));
    this._seed = seedBits(this.seed);
    this._rng = this._seed;
    const count = this.width * this.height;
    this._cells = new Uint8Array(count);
    this._style = new Uint8Array(count);
    this._life = new Uint8Array(count);
    this._seen = new Uint32Array(count);
    this._activeRows = new Uint16Array(this.height);
    this._floor = new Int16Array(this.width).fill(-1);
    this._chunkW = Math.ceil(this.width / CHUNK);
    this._chunks = Array(this._chunkW * Math.ceil(this.height / CHUNK));
    this._dirty = new Uint8Array(this._chunks.length).fill(1);
    this._tick = 0;
    this._mined = new Set();
    this.rooms = [];

    this.spawn = {
      x: Math.max(6, Math.round(28 * Math.min(1, this.width / 768))),
      y: this.surfaceY - 12,
    };
    this.shop = { x: Math.max(this.spawn.x + 18, Math.round(53 * Math.min(1, this.width / 768))), y: this.surfaceY - 6 };
    this._generate();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const i = y * this.width + x;
        const m = this._cells[i];
        if (MOBILE[m]) {
          this._activeRows[y]++;
          if (LIFE[m]) this._life[i] = LIFE[m];
        }
      }
    }
  }

  _next() {
    this._rng = (this._rng + 0x9e3779b9) >>> 0;
    return mix(this._rng) / 4294967296;
  }
  _int(a, b) { return a + Math.floor(this._next() * (b - a + 1)); }
  _in(x, y) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  _interior(x, y) { return x >= 3 && x < this.width - 3 && y >= 0 && y < this.height - 4; }

  get(x, y) {
    x = Math.floor(x); y = Math.floor(y);
    return this._in(x, y) ? this._cells[y * this.width + x] : BEDROCK;
  }
  isSolid(x, y) { return !!SOLID[this.get(x, y)]; }

  // For gameplay effects and test chambers; never change the outer shell.
  set(x, y, material) {
    x = Math.floor(x); y = Math.floor(y);
    if (!this._interior(x, y) || !Number.isInteger(material) || material < 0 || material > ASH) return false;
    this._replace(y * this.width + x, material);
    return true;
  }

  mine(x, y, power = 1) {
    x = Math.floor(x); y = Math.floor(y);
    if (!this._interior(x, y)) return null;
    const i = y * this.width + x;
    const material = this._cells[i];
    const hardness = HARDNESS[material];
    if (!Number.isFinite(hardness) || !(power >= hardness)) return null;
    this._replace(i, AIR);
    if (this._mined.size < MAX_SAVED_EDITS) this._mined.add(i);
    return RESOURCE[material] ? { material, resource: RESOURCE[material] } : { material };
  }

  serializeMined() { return Array.from(this._mined).sort((a, b) => a - b); }
  restoreMined(edits) {
    if (!Array.isArray(edits)) return 0;
    let n = 0;
    for (let k = 0; k < Math.min(edits.length, MAX_SAVED_EDITS * 2) && this._mined.size < MAX_SAVED_EDITS; k++) {
      const i = edits[k];
      if (!Number.isSafeInteger(i) || i < 0 || i >= this._cells.length || this._mined.has(i)) continue;
      const y = Math.floor(i / this.width);
      const m = this._cells[i];
      if (!this._interior(i % this.width, y) || (m !== AIR && !Number.isFinite(HARDNESS[m]))) continue;
      this._replace(i, AIR);
      this._mined.add(i);
      n++;
    }
    return n;
  }

  _base(x, y, m) {
    if (this._interior(x, y)) this._cells[y * this.width + x] = m;
  }

  _ellipse(cx, cy, rx, ry, callback) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.height - 5, Math.ceil(cy + ry)); y++) {
      const yy = ((y - cy) / ry) ** 2;
      for (let x = Math.max(3, Math.floor(cx - rx)); x <= Math.min(this.width - 4, Math.ceil(cx + rx)); x++) {
        const d = ((x - cx) / rx) ** 2 + yy;
        if (d <= 1) callback(x, y, d);
      }
    }
  }

  _grotto(cx, cy, rx, ry) {
    this._ellipse(cx, cy, rx, ry, (x, y, d) => {
      const jagged = (mix(this._seed ^ (x * 123093) ^ (y * 719)) & 255) / 2600;
      if (d < 0.94 + jagged) this._base(x, y, AIR);
    });
  }

  _vein(cx, cy, rx, ry, material, density = 0.9) {
    this._ellipse(cx, cy, rx, ry, (x, y, d) => {
      const i = y * this.width + x;
      const m = this._cells[i];
      const coin = this._next();
      if ((m === DIRT || m === ROCK || m === COAL || m === BASALT || m === OBSIDIAN) && coin < density - d * 0.21) this._base(x, y, material);
    });
  }

  _reservoir(cx, cy, rx, ry, liquid, casing = ROCK) {
    if (cx - rx < 4 || cx + rx >= this.width - 4 || cy - ry <= this.surfaceY + 4 || cy + ry >= this.height - 5) return false;
    // Don't let a small custom-sized world squeeze a tank into the runway.
    for (let x = cx - rx; x <= cx + rx; x++) {
      const floor = this._floor[x];
      if (floor < 0) continue;
      const room = this.rooms.find(r => x >= r.x && x < r.x + r.w);
      if (cy - ry <= floor + 3 && cy + ry >= floor - Math.max(25, room ? room.h + 1 : 0)) return false;
    }
    const poolline = cy - Math.round(ry * (liquid === LAVA ? 0.12 : 0.27));
    this._ellipse(cx, cy, rx, ry, (x, y, d) => {
      if (d > 0.66) this._base(x, y, casing);
      else this._base(x, y, y >= poolline ? liquid : AIR);
    });
    return true;
  }

  _generate() {
    const w = this.width, h = this.height, sy = this.surfaceY;
    const phase = (this._seed % 1024) * 0.03125;
    const levelHot = Math.min(this.level, 10);
    const terrain = new Int16Array(w);
    const stratumByX = new Int8Array(w);
    const seamByX = new Float32Array(w);
    const xScale = w / 768;
    const dScale = Math.min(1.42, xScale, (h - sy - 12) / 496);
    const compact = w < 384 || h < 254;
    const fullEntry = Math.round(86 * Math.min(1.5, xScale));
    const entry = clamp(Math.max(this.shop.x + 11, fullEntry), 30, w - 26);
    const end = Math.max(entry + 11, Math.round(741 * w / 768));
    const mapX = ref => Math.max(entry, Math.min(w - 6, entry + Math.round((end - entry) * (ref - 86) / 655)));
    const depth = n => sy + Math.max(0, Math.round((n - 52) * dScale));
    for (let x = 0; x < w; x++) {
      const undulation = 4 * Math.sin(x * 0.047 + phase) + 2 * Math.sin(x * 0.12 - phase);
      terrain[x] = x <= entry + 2 ? sy : sy + Math.round(undulation);
      stratumByX[x] = Math.floor(5 * Math.sin(x * 0.036 + phase));
      seamByX[x] = 6 * Math.sin(x * 0.027 - phase);
    }
    for (let y = 0; y < h; y++) {
      const geological = 7 * Math.sin(y * 0.055 + phase);
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const hash = mix(this._seed ^ Math.imul(i + 1, 0x9e3779b9));
        const strata = (y + stratumByX[x] + 23) % 23;
        this._style[i] = hash % 23 < 2 ? 5 + ((hash >>> 7) % 3) : Math.min(6, ((hash >>> 11) & 3) + (strata < 3 ? 2 : 0));
        if (x < 3 || x >= w - 3 || y >= h - 4) { this._cells[i] = BEDROCK; continue; }
        const d = y - terrain[x];
        if (d < 0) continue;
        const band = geological + seamByX[x];
        if (d < 13 + band * 0.4) this._cells[i] = DIRT;
        else if (d > (214 - levelHot * 3) * dScale && (strata < 15 || d > 302 * dScale)) this._cells[i] = BASALT;
        else this._cells[i] = strata < 2 && d > 32 && (hash % 19) < 14 ? COAL : ROCK;
      }
    }

    // Organic off-route chambers, visible in the cutaway or reachable by drilling.
    const grottoCount = compact ? 4 : 19 + Math.min(levelHot, 5);
    for (let i = 0; i < grottoCount; i++) {
      const rx = Math.max(7, Math.round(this._int(12, 31) * Math.min(1.3, xScale)));
      const ry = Math.max(5, Math.round(this._int(7, 18) * Math.min(1.3, Math.max(0.5, dScale))));
      const x = this._int(rx + 9, Math.max(rx + 9, w - rx - 10));
      const minY = Math.min(h - 15, sy + ry + 20);
      const y = this._int(minY, Math.max(minY, h - ry - 12));
      this._grotto(x, y, rx, ry);
    }

    // Preserve a continuous runway: at most one cell of height per column in
    // the default-size routes. The slab beneath it is ordinary mineable rock.
    const specs = compact
      ? [{ id: 'coal-gallery', name: 'Угольная галерея', biome: 'coal', a: 310, b: 580, d: 173, roof: 27 }]
      : [
        { id: 'coal-gallery', name: 'Угольная галерея', biome: 'coal', a: 165, b: 211, d: 106, roof: 34 },
        { id: 'glass-cistern', name: 'Стеклянная цистерна', biome: 'water', a: 312, b: 365, d: 181, roof: 39 },
        { id: 'ember-vault', name: 'Огненный свод', biome: 'lava', a: 462, b: 521, d: 252, roof: 44 },
        { id: 'relic-foundry', name: 'Забытая литейная', biome: 'relic', a: 631, b: 704, d: 331, roof: 47 },
      ];

    const anchors = [[entry, sy]];
    for (const spec of specs) {
      const jitterX = compact ? 0 : Math.round(this._int(-5, 5) * Math.min(1.3, xScale));
      const jitterY = compact ? 0 : Math.round(this._int(-3, 3) * Math.min(1.3, dScale));
      const a = mapX(spec.a) + jitterX;
      const b = mapX(spec.b) + jitterX;
      const previous = anchors[anchors.length - 1];
      const floorY = clamp(depth(spec.d) + jitterY, previous[1], Math.min(h - 15, previous[1] + Math.max(0, a - previous[0] - 3)));
      const tall = clamp(Math.round(spec.roof * Math.min(1.13, Math.max(0.72, dScale))), 22, floorY - 1);
      const middle = Math.floor((a + b) * 0.5);
      const spawnX = clamp(middle + this._int(-3, 3) - 4, a, Math.max(a, b - 9));
      const room = { id: spec.id, name: spec.name, biome: spec.biome, x: a, y: floorY - tall, w: Math.max(1, b - a + 1),
        h: tall, floorY, spawnX, spawnY: floorY - 12 };
      this.rooms.push(room);
      anchors.push([a, floorY], [b, floorY]);
    }
    const last = anchors[anchors.length - 1];
    anchors.push([mapX(741), clamp(depth(354), last[1], Math.min(h - 10, last[1] + Math.max(0, mapX(741) - last[0] - 2)))]);

    for (let j = 0; j + 1 < anchors.length; j++) {
      const [a, f0] = anchors[j];
      const [b, f1] = anchors[j + 1];
      for (let x = a; x <= b; x++) this._floor[x] = Math.round(f0 + (f1 - f0) * ((x - a) / Math.max(1, b - a)));
    }
    // Clean surface apron and the first few cells of the tunnel.
    for (let x = 4; x < entry; x++) {
      for (let dy = 0; dy < 3; dy++) this._base(x, sy + dy, DIRT);
    }
    for (let x = entry, j = 0; x <= anchors[anchors.length - 1][0]; x++) {
      const floor = this._floor[x];
      if (floor < 0) continue;
      while (j < this.rooms.length && x >= this.rooms[j].x + this.rooms[j].w) j++;
      const room = this.rooms[j];
      const bumps = Math.max(0, Math.round(2 * Math.sin(x * 0.37 + phase) + 1.5 * Math.sin(x * 0.11 - phase)));
      let ceiling = floor - 21 - bumps;
      if (room && x >= room.x) {
        const t = (x - room.x) / Math.max(1, room.w - 1);
        const arc = Math.sin(Math.PI * t) ** 0.48;
        ceiling = Math.min(ceiling, Math.round(floor - 21 - (room.h - 21) * arc + (bumps > 0 ? 0 : 1)));
      }
      for (let y = Math.max(0, ceiling); y < floor; y++) this._base(x, y, AIR);
      for (let dy = 0; dy < 4; dy++) {
        // No high hardness material is ever required to traverse any runway.
        this._base(x, floor + dy, floor - sy < 21 ? DIRT : ROCK);
      }
    }

    // Isolated tanks expose their contents in the cutaway. Drilling a wall
    // releases the cells into the actual tunnel; nothing is an effect-only sprite.
    if (!compact) {
      const [coal, cistern, kiln, foundry] = this.rooms;
      const near = (room, offset) => room.x + Math.floor(room.w / 2) + Math.round(offset * Math.min(1.4, xScale));
      this._reservoir(near(coal, 7), coal.floorY + 17, 15, 10, SAND);
      this._reservoir(near(cistern, -3), cistern.y - 16, 17, 10, WATER);
      this._reservoir(near(cistern, 15), cistern.floorY + 16, 16, 10, WATER);
      this._reservoir(near(kiln, 7), kiln.floorY + 22, 22, 13, LAVA, BASALT);
      const ovenX = near(kiln, 4), ovenY = kiln.y - 16;
      if (this._reservoir(ovenX, ovenY, 14, 10, LAVA, BASALT)) {
        // A timber frame on the molten ledge actually burns as the camera
        // approaches. The sealed headroom keeps the first visit survivable.
        for (let x = ovenX - 3; x <= ovenX + 3; x++) this._base(x, ovenY - 2, TIMBER);
        this._base(ovenX + 4, ovenY - 2, FIRE);
      }
      this._reservoir(near(foundry, 7), foundry.floorY + 20, 20, 12, LAVA, OBSIDIAN);
      this._reservoir(near(foundry, -17), foundry.y - 16, 13, 10, ASH, ROCK);

      for (let n = 0; n < 6 + levelHot; n++) {
        const x = this._int(24, w - 26);
        const pad = this._floor[x] >= 0 ? this._floor[x] : sy;
        const y0 = Math.max(pad + 36, depth(206));
        if (y0 >= h - 24) continue;
        const y = this._int(y0, h - 24);
        const fluid = y > depth(265) - levelHot * 3 && this._next() < 0.58 + levelHot * 0.025 ? LAVA : this._next() < 0.56 ? WATER : ASH;
        // Check all columns, so a seeded tank off a ramp cannot block that ramp.
        let clear = true;
        for (let c = x - 14; c <= x + 14; c++) if (this._floor[c] >= 0 && y - 11 <= this._floor[c] + 8) clear = false;
        if (clear) this._reservoir(x, y, this._int(9, 14), this._int(7, 11), fluid, fluid === LAVA ? BASALT : ROCK);
      }

      // Timber braces live high in the arches, above the running clearance.
      for (const room of [coal, cistern, foundry]) {
        const cy = room.floorY - Math.max(24, Math.round(room.h * 0.7));
        const cx = room.x + Math.floor(room.w / 2);
        for (let x = cx - 8; x <= cx + 8; x++) {
          if (this.get(x, cy) === AIR) this._base(x, cy, TIMBER);
        }
        for (const x of [cx - 8, cx + 8]) {
          for (let y = cy + 1; y <= Math.min(cy + 4, room.floorY - 20); y++) {
            if (this.get(x, y) === AIR) this._base(x, y, TIMBER);
          }
        }
      }

      // No room requires digging for its first visible seam. Ore remains a row
      // or two beneath the path, so drilling it is a choice and not a blocker.
      this._vein(near(coal, -8), coal.floorY + 3, 12, 3, COPPER);
      this._vein(near(coal, 12), coal.floorY + 5, 10, 3, COPPER);
      this._vein(near(cistern, -10), cistern.floorY + 3, 12, 3, SILVER);
      this._vein(near(cistern, 13), cistern.floorY + 4, 8, 3, SILVER);
      this._vein(near(kiln, -12), kiln.floorY + 3, 11, 3, EMBER);
      this._vein(near(kiln, 12), kiln.floorY + 6, 8, 3, EMBER);
      this._base(near(foundry, 9), foundry.floorY + 1, RELIC);
      this._vein(near(foundry, -10), foundry.floorY + 4, 10, 4, EMBER);
    }

    const surfaceStreak = Math.min(entry - 6, this.shop.x + Math.round(14 * Math.min(1, xScale)));
    this._vein(surfaceStreak, sy + 2, Math.max(3, Math.min(13, Math.floor((entry - this.shop.x) * 0.43))), 2, COPPER, 0.96);
    if (!compact) {
      for (const ref of [113, 135, 243, 280, 400, 430, 562, 587, 734]) {
        const x = mapX(ref);
        const floor = this._floor[x];
        const material = ref < 250 ? COPPER : ref < 465 ? SILVER : EMBER;
        this._vein(x, floor + this._int(3, 7), this._int(8, 12), this._int(2, 4), material, 0.78);
      }
    }

    const veins = compact ? 22 : 76 + levelHot * 2;
    for (let n = 0; n < veins; n++) {
      const x = this._int(12, w - 13);
      const y0 = Math.min(h - 10, sy + 16);
      const y = this._int(y0, h - 10);
      const roll = this._next();
      const material = y < depth(170) || roll < 0.16 ? COPPER
        : y < depth(252) || roll < 0.48 ? SILVER : EMBER;
      this._vein(x, y, this._int(3, 11), this._int(2, 5), material, 0.62);
    }
    if (!compact) this._base(this._int(100, w - 35), h - 29 - this._int(0, 21), RELIC);
  }

  _replace(i, m, life = LIFE[m] || 0) {
    const was = this._cells[i];
    this._life[i] = life;
    if (was === m) return;
    const w = this.width;
    const y = Math.floor(i / w), x = i % w;
    this._cells[i] = m;
    this._activeRows[y] += MOBILE[m] - MOBILE[was];
    const cx = Math.floor(x / CHUNK), cy = Math.floor(y / CHUNK);
    const c = cy * this._chunkW + cx;
    this._dirty[c] = 1;
    // The renderer shades the cell underneath an exposed edge.
    if (y % CHUNK === CHUNK - 1 && c + this._chunkW < this._dirty.length) this._dirty[c + this._chunkW] = 1;
  }

  _swap(i, j, tick) {
    const a = this._cells[i], b = this._cells[j];
    const ageA = this._life[i], ageB = this._life[j];
    this._replace(i, b, ageB);
    this._replace(j, a, ageA);
    this._seen[i] = this._seen[j] = tick;
  }

  _change(i, m, tick, life = LIFE[m] || 0) {
    this._replace(i, m, life);
    this._seen[i] = tick;
  }

  step(area = {}) {
    const W = this.width, H = this.height;
    const left = finite(area.x, 0), top = finite(area.y, 0);
    const x0 = Math.max(3, Math.floor(left)), y0 = Math.max(0, Math.floor(top));
    const x1 = Math.min(W - 4, Math.ceil(left + finite(area.w, W)) - 1);
    const y1 = Math.min(H - 5, Math.ceil(top + finite(area.h, H)) - 1);
    if (x1 < x0 || y1 < y0) return;
    let tick = (this._tick + 1) >>> 0;
    if (!tick) { this._seen.fill(0); tick = 1; }
    this._tick = tick;
    const cells = this._cells, seen = this._seen;

    for (let y = y1; y >= y0; y--) {
      if (!this._activeRows[y]) continue;
      const flip = ((tick + y) & 1) === 0;
      for (let x = flip ? x0 : x1; flip ? x <= x1 : x >= x0; x += flip ? 1 : -1) {
        const i = y * W + x;
        const m = cells[i];
        if (!MOBILE[m] || seen[i] === tick) continue;
        const coin = mix(this._seed ^ Math.imul(i + 1, 0x846ca68b) ^ Math.imul(tick, 0x7feb352d));
        const sign = coin & 1 ? 1 : -1;
        const sideA = x + sign >= x0 && x + sign <= x1 ? i + sign : -1;
        const sideB = x - sign >= x0 && x - sign <= x1 ? i - sign : -1;
        const below = y < y1 ? i + W : -1;
        const above = y > y0 ? i - W : -1;
        const waterish = m === WATER || m === LAVA;
        if (waterish) {
          const other = m === WATER ? LAVA : WATER;
          let partner = -1;
          if (cells[below] === other) partner = below;
          else if (cells[above] === other) partner = above;
          else if (cells[sideA] === other) partner = sideA;
          else if (cells[sideB] === other) partner = sideB;
          if (partner !== -1) {
            this._change(m === LAVA ? i : partner, OBSIDIAN, tick);
            this._change(m === WATER ? i : partner, STEAM, tick, 115);
            continue;
          }
          if (m === LAVA) {
            const dry = FUEL[cells[above]] ? above : FUEL[cells[sideA]] ? sideA : FUEL[cells[sideB]] ? sideB : FUEL[cells[below]] ? below : -1;
            if (dry !== -1 && ((coin >>> 6) & 7) < 4) this._change(dry, FIRE, tick, 34);
            if ((coin >>> 10) % 3 !== 0) continue;
          }
          if (OPEN[cells[below]]) { this._liquidMove(i, below, m, tick); continue; }
          let target = -1;
          if (below >= 0 && sideA >= 0 && !SOLID[cells[sideA]] && OPEN[cells[below + sign]]) target = below + sign;
          else if (below >= 0 && sideB >= 0 && !SOLID[cells[sideB]] && OPEN[cells[below - sign]]) target = below - sign;
          if (target !== -1) { this._liquidMove(i, target, m, tick); continue; }
          const span = m === WATER ? 4 : 2;
          for (let d = 1; d <= span && x + d * sign >= x0 && x + d * sign <= x1 && OPEN[cells[i + d * sign]]; d++) target = i + d * sign;
          if (target === -1) {
            for (let d = 1; d <= span && x - d * sign >= x0 && x - d * sign <= x1 && OPEN[cells[i - d * sign]]; d++) target = i - d * sign;
          }
          if (target !== -1) this._liquidMove(i, target, m, tick);
          continue;
        }

        if (m === SAND || m === ASH) {
          if (OPEN[cells[below]] || cells[below] === WATER) { this._swap(i, below, tick); continue; }
          if (m === SAND && cells[below] === LAVA) {
            this._change(i, OBSIDIAN, tick);
            continue;
          }
          if (below >= 0 && sideA >= 0 && !SOLID[cells[sideA]] && (OPEN[cells[below + sign]] || cells[below + sign] === WATER)) {
            this._swap(i, below + sign, tick);
          } else if (below >= 0 && sideB >= 0 && !SOLID[cells[sideB]] && (OPEN[cells[below - sign]] || cells[below - sign] === WATER)) {
            this._swap(i, below - sign, tick);
          }
          continue;
        }

        // Buoyant gases wake once per step, even if they rise across the scan.
        if (m === FIRE) {
          if (cells[above] === WATER || cells[below] === WATER || cells[sideA] === WATER || cells[sideB] === WATER) {
            this._change(i, STEAM, tick, 48);
            continue;
          }
          if ((coin >>> 7) % 4 === 0) {
            const fuel = FUEL[cells[above]] ? above : FUEL[cells[sideA]] ? sideA : FUEL[cells[sideB]] ? sideB : FUEL[cells[below]] ? below : -1;
            if (fuel !== -1) this._change(fuel, FIRE, tick, 28 + ((coin >>> 9) & 7));
          }
        }
        if (this._life[i] <= 1) {
          const canCondense = m === STEAM && y > this.surfaceY + 4 && above >= 0 && SOLID[cells[above]] && (coin >>> 4) % 7 === 0;
          this._change(i, canCondense ? WATER : AIR, tick);
          continue;
        }
        this._life[i]--;
        if (m === FIRE && (coin >>> 5) % 3 !== 0) continue;
        if (cells[above] === AIR) this._swap(i, above, tick);
        else if (above >= 0 && sideA >= 0 && !SOLID[cells[sideA]] && cells[above + sign] === AIR) this._swap(i, above + sign, tick);
        else if (above >= 0 && sideB >= 0 && !SOLID[cells[sideB]] && cells[above - sign] === AIR) this._swap(i, above - sign, tick);
        else if (cells[sideA] === AIR) this._swap(i, sideA, tick);
        else if (cells[sideB] === AIR) this._swap(i, sideB, tick);
      }
    }
  }

  _liquidMove(i, j, m, tick) {
    if (m === WATER && this._cells[j] === FIRE) {
      this._change(i, STEAM, tick, 53);
      this._change(j, WATER, tick);
    } else this._swap(i, j, tick);
  }

  _shade(x, y, i, m) {
    const base = this._style[i];
    if (m === WATER && y > 0 && this._cells[i - this.width] !== WATER) return Math.min(7, base + 3);
    if (m === LAVA && y > 0 && this._cells[i - this.width] !== LAVA) return Math.min(7, base + 2);
    if (SOLID[m] && m !== BEDROCK && y > 0 && !SOLID[this._cells[i - this.width]]) return Math.min(7, base + (y <= this.surfaceY + 3 ? 3 : 1));
    if (m === RELIC) return (base + x + y) & 7;
    return base;
  }

  _refreshChunk(cx, cy, index) {
    let entry = this._chunks[index];
    if (!entry) {
      const canvas = newChunkCanvas();
      const painter = canvas?.getContext('2d', { alpha: true });
      if (!painter) return null;
      entry = { canvas, painter, bitmap: painter.createImageData(CHUNK, CHUNK) };
      this._chunks[index] = entry;
    }
    const pixels = entry.bitmap.data;
    for (let dy = 0; dy < CHUNK; dy++) {
      const y = cy * CHUNK + dy;
      for (let dx = 0; dx < CHUNK; dx++) {
        const x = cx * CHUNK + dx;
        const p = (dy * CHUNK + dx) * 4;
        const i = y * this.width + x;
        const m = y < this.height && x < this.width ? this._cells[i] : AIR;
        if (m === AIR) { pixels[p] = pixels[p + 1] = pixels[p + 2] = pixels[p + 3] = 0; continue; }
        const colors = RGBA[m];
        const shade = this._shade(x, y, i, m);
        const color = colors[Math.min(colors.length - 1, shade)];
        pixels[p] = color[0]; pixels[p + 1] = color[1]; pixels[p + 2] = color[2]; pixels[p + 3] = color[3];
      }
    }
    entry.painter.putImageData(entry.bitmap, 0, 0);
    this._dirty[index] = 0;
    return entry;
  }

  draw(ctx, view = {}) {
    const vx = Math.floor(finite(view.x, 0)), vy = Math.floor(finite(view.y, 0));
    const x0 = Math.max(0, vx), y0 = Math.max(0, vy);
    const x1 = Math.min(this.width, vx + Math.ceil(finite(view.w, ctx.canvas?.width ?? this.width)));
    const y1 = Math.min(this.height, vy + Math.ceil(finite(view.h, ctx.canvas?.height ?? this.height)));
    if (x1 <= x0 || y1 <= y0) return;
    const direct = typeof ctx.drawImage !== 'function' || (typeof OffscreenCanvas !== 'function' && typeof document === 'undefined');
    if (direct) {
      ctx.save?.();
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * this.width + x, m = this._cells[i];
          if (!m) continue;
          const colors = CSS[m];
          ctx.fillStyle = colors[Math.min(colors.length - 1, this._shade(x, y, i, m))];
          ctx.fillRect(x - vx, y - vy, 1, 1);
        }
      }
      ctx.restore?.();
      return;
    }
    for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor((y1 - 1) / CHUNK); cy++) {
      for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor((x1 - 1) / CHUNK); cx++) {
        const index = cy * this._chunkW + cx;
        const entry = this._dirty[index] ? this._refreshChunk(cx, cy, index) : this._chunks[index];
        if (!entry) continue;
        const bx = cx * CHUNK, by = cy * CHUNK;
        const left = Math.max(x0, bx), top = Math.max(y0, by);
        const w = Math.min(x1, bx + CHUNK) - left, h = Math.min(y1, by + CHUNK) - top;
        ctx.drawImage(entry.canvas, left - bx, top - by, w, h, left - vx, top - vy, w, h);
      }
    }
  }
}

return { TILE, MAT, HARDNESS, MATERIAL_NAME, World };
})();
modules.engine = (() => {
const { MAT } = modules.world;

const W = 8, H = 12;
const EPS = 0.001;
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const toward = (x, target, delta) => x + clamp(target - x, -delta, delta);
const finite = (x, fallback) => Number.isFinite(x) ? x : fallback;
const overlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const ore = (m) =>
  m === MAT.COPPER || m === MAT.SILVER || m === MAT.EMBER || m === MAT.RELIC;

const ENEMIES = {
  crawler: { w: 10, h: 6, hp: 3, speed: 33, hit: 12, color: "#d5a361" },
  wisp: { w: 8, h: 8, hp: 3, speed: 38, hit: 12, color: "#87e8df" },
  brute: { w: 13, h: 12, hp: 8, speed: 22, hit: 17, color: "#ed8b57" },
};
const ROOM_ROSTERS = {
  coal: ["crawler", "crawler"],
  water: ["wisp", "crawler", "wisp"],
  lava: ["brute", "wisp", "crawler"],
  relic: ["brute", "wisp", "brute", "crawler"],
};
const ROOM_BIOME = {
  "coal-gallery": "coal",
  "glass-cistern": "water",
  "ember-vault": "lava",
  "relic-foundry": "relic",
};
const CHIP_COLORS = new Map([
  [MAT.COPPER, "#f3a55c"], [MAT.SILVER, "#caeff7"], [MAT.EMBER, "#ffa45a"],
  [MAT.RELIC, "#dfadff"], [MAT.DIRT, "#bb8962"], [MAT.ROCK, "#a2a0ab"],
  [MAT.SAND, "#d7b770"], [MAT.OBSIDIAN, "#bd79c3"], [MAT.COAL, "#736b7f"],
  [MAT.TIMBER, "#c59369"], [MAT.BASALT, "#a48c85"], [MAT.ASH, "#b9a4aa"],
]);

class Engine {
  constructor(world) {
    this.world = world;
    this.player = { kind: "player", w: W, h: H };
    this.enemies = [];
    this.particles = [];
    this.roomsSeen = new Set();
    this.tick = 0;
    this.time = 0;
    this.fxSeed = 0x3bc2bded;
    this.shake = 0;
    this.pulseDuration = 0;
    this.pulseRemaining = 0;
    this.pulse = null;
    this.drillTarget = null;
    this.drillClock = 0;
    this.respawn();
    this._populateRooms();
  }

  // Player and camera coordinates are logical pixels. Each terrain cell is 1×1.
  _collides(body, x = body.x, y = body.y) {
    const left = Math.floor(x + EPS), right = Math.floor(x + body.w - EPS);
    const top = Math.floor(y + EPS), bottom = Math.floor(y + body.h - EPS);
    for (let cy = top; cy <= bottom; cy++) {
      for (let cx = left; cx <= right; cx++) {
        if (this.world.isSolid(cx, cy)) return true;
      }
    }
    return false;
  }

  _grounded(body) {
    return this._collides(body, body.x, body.y + 0.26);
  }

  _axis(body, amount, axis, canStep = false) {
    // Sweep in at most one-cell increments to prevent tunneling through pixel walls.
    const direction = Math.sign(amount);
    let remain = Math.abs(amount);
    const horizontal = axis === "x";
    const collide = (v) => horizontal
      ? this._collides(body, v, body.y) : this._collides(body, body.x, v);
    while (remain > EPS) {
      const slice = Math.min(1, remain);
      const target = body[axis] + direction * slice;
      if (!collide(target)) {
        body[axis] = target;
        remain -= slice;
        continue;
      }
      if (horizontal && canStep) {
        let stepped = false;
        for (let rise = 1; rise <= 2; rise++) {
          if (this._collides(body, body.x, body.y - rise)) break;
          if (this._collides(body, target, body.y - rise)) continue;
          body.x = target;
          body.y -= rise;
          remain -= slice;
          stepped = true;
          break;
        }
        if (stepped) continue;
      }
      // Finish close to the actual boundary rather than leaving an air gap.
      let lo = 0, hi = slice;
      for (let i = 0; i < 8; i++) {
        const middle = (lo + hi) / 2;
        if (collide(body[axis] + direction * middle)) hi = middle;
        else lo = middle;
      }
      body[axis] += direction * lo;
      return true;
    }
    return false;
  }

  _move(body, dt, canStep = body.grounded) {
    const wall = this._axis(body, body.vx * dt, "x", canStep);
    if (wall) body.vx = 0;
    const fall = body.vy;
    const ceilingOrFloor = this._axis(body, fall * dt, "y");
    body.grounded = fall >= 0 && (ceilingOrFloor || this._grounded(body));
    if (ceilingOrFloor) body.vy = 0;
    return { wall, fall };
  }

  _liquids(body) {
    let water = 0, lava = 0, fire = 0, steam = 0;
    for (const fy of [0.18, 0.53, 0.94]) {
      for (const fx of [0.22, 0.5, 0.78]) {
        const m = this.world.get(Math.floor(body.x + body.w * fx), Math.floor(body.y + body.h * fy));
        if (m === MAT.WATER) water++;
        else if (m === MAT.LAVA) lava++;
        else if (m === MAT.FIRE) fire++;
        else if (m === MAT.STEAM) steam++;
      }
    }
    return { water, lava, fire, steam };
  }

  _spawnPoint() {
    const p = this.player;
    const { x, y } = this.world.spawn;
    for (let radius = 0; radius <= 24; radius++) {
      for (const [dx, dy] of radius
        ? [[0, -radius], [-radius, 0], [radius, 0], [-radius, -radius], [radius, -radius]]
        : [[0, 0]]) {
        if (this._collides(p, x + dx, y + dy)) continue;
        const zone = this._liquids({ x: x + dx, y: y + dy, w: W, h: H });
        if (zone.fire || zone.lava) continue;
        return { x: x + dx, y: y + dy };
      }
    }
    return { x, y };
  }

  _positionAtStation() {
    const p = this.player;
    Object.assign(p, this._spawnPoint(), {
      vx: 0, vy: 0, facing: 1, drilling: false, inWater: false, inLava: false,
      coyote: 0, jumpBuffer: 0, swimTimer: 0,
    });
    p.grounded = this._grounded(p);
    this.drillClock = 0;
    this.drillTarget = null;
    this.drillX = 1;
    this.drillY = 0;
    this.pulse = null;
    this.particles.length = 0;
    this.shake = 0;
  }

  respawn(stats = {}) {
    const p = this.player;
    this._positionAtStation();
    p.maxHp = Math.max(1, finite(stats.maxHp, finite(p.maxHp, 100)));
    p.hp = p.maxHp;
    p.invulnerable = 0.6;
    p.hurtFlash = 0;
    p.dead = false;
    this.pulseRemaining = 0;
    this.pulseDuration = 0;
    return p;
  }

  recall() {
    const p = this.player;
    if (p.dead) return false;
    this._positionAtStation();
    p.hurtFlash = 0;
    p.invulnerable = Math.max(p.invulnerable, 0.35);
    this._burst(p.x + p.w / 2, p.y + p.h / 2, "#c1f8f2", 15, 30, 4);
    return true;
  }

  _populateRooms() {
    // Later shafts get tougher, but never turn enemies into damage sponges.
    const difficulty = Math.log2(1 + clamp(finite(this.world.level, 0), 0, 999));
    for (const [roomIndex, room] of (this.world.rooms || []).entries()) {
      const biome = room.biome || ROOM_BIOME[room.id];
      const roster = ROOM_ROSTERS[biome] || ["crawler", "wisp"];
      for (const [i, kind] of roster.entries()) {
        const spec = ENEMIES[kind];
        const phase = (1 + i * 1.37 + roomIndex * 0.73) % TAU;
        const preferences = [0, 20, -21, 35];
        const midX = finite(room.spawnX, room.x + room.w * 0.55);
        const floorY = finite(room.spawnY, room.y + room.h * 0.65) + H;
        const startX = Math.round(clamp(midX + preferences[i], room.x + 1, room.x + room.w - spec.w - 1));
        const startY = Math.round(clamp(floorY - spec.h - (kind === "wisp" ? 8 : 0), room.y + 1, room.y + room.h - spec.h - 1));
        const heavy = kind === "brute";
        const extraHp = Math.min(heavy ? 7 : 4, Math.ceil(difficulty * (heavy ? 1.3 : 0.75)));
        const extraHit = Math.min(9, Math.ceil(difficulty * 2));
        const body = { kind, ...spec, hp: spec.hp + extraHp, hit: spec.hit + extraHit };
        let found = false;
        const searchX = Math.ceil(Math.min(room.w, 96));
        const searchY = Math.ceil(Math.min(room.h, 50));
        for (let dx = 0; dx <= searchX && !found; dx += 2) {
          for (const x of dx === 0 ? [startX] : [startX + dx, startX - dx]) {
            if (x < room.x || x + spec.w > room.x + room.w) continue;
            for (let dy = 0; dy <= searchY && !found; dy++) {
              for (const y of dy === 0 ? [startY] : [startY - dy, startY + dy]) {
                if (y < room.y || y + spec.h > room.y + room.h) continue;
                if (this._collides(body, x, y)) continue;
                if (kind !== "wisp" && !this.world.isSolid(x + spec.w * 0.5, y + spec.h)) continue;
                Object.assign(body, { x, y });
                if (this.enemies.some((other) => overlap(body, other))) continue;
                const fluid = this._liquids(body);
                if (fluid.lava || fluid.fire) continue;
                found = true;
                break;
              }
            }
            if (found) break;
          }
        }
        if (!found) continue;
        this.enemies.push({
          ...body, homeX: body.x, homeY: body.y, vx: 0, vy: 0, room: room.id,
          facing: i % 2 === 0 ? -1 : 1, grounded: false,
          phase, state: "roam", timer: 0, ready: 0.6 + i * 0.32, windup: 0,
          maxHp: body.hp, stun: 0, flash: 0, bar: 0, knockX: 0, dead: false,
        });
      }
    }
  }

  _rand() {
    let x = this.fxSeed;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.fxSeed = x;
    return (x >>> 0) / 4294967296;
  }

  _burst(x, y, color, n, speed, lift = 18) {
    for (let i = 0; i < n && this.particles.length < 132; i++) {
      const angle = this._rand() * TAU;
      const mag = speed * (0.38 + this._rand() * 0.62);
      const life = 0.17 + this._rand() * 0.25;
      this.particles.push({
        x, y, color, life, maxLife: life, size: this._rand() < 0.18 ? 2 : 1,
        vx: Math.cos(angle) * mag, vy: Math.sin(angle) * mag - lift,
      });
    }
  }

  _advanceEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 116 * dt;
    }
    if (this.pulse) {
      this.pulse.age += dt;
      if (this.pulse.age >= 0.36) this.pulse = null;
    }
    this.shake = Math.max(0, this.shake - 10 * dt);
  }

  _aim(input) {
    const p = this.player;
    let x = p.facing, y = 0;
    if (input.aimDown) {
      x = 0; y = 1;
    } else if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
      const dx = input.aimX - p.x - p.w / 2, dy = input.aimY - p.y - p.h / 2;
      const m = Math.hypot(dx, dy);
      if (m > 1.5) {
        x = dx / m; y = dy / m;
        if (Math.abs(y) < 0.12) { x = Math.sign(x); y = 0; }
        else if (Math.abs(x) < 0.12) { y = Math.sign(y); x = 0; }
      }
    }
    this.drillX = x;
    this.drillY = y;
    if (input.drill && Math.abs(x) > 0.2) p.facing = Math.sign(x);
  }

  _unbury(body) {
    if (!this._collides(body)) return;
    for (let r = 1; r <= 4; r++) {
      for (const [dx, dy] of [[0, -r], [-r, 0], [r, 0], [0, r], [-r, -r], [r, -r]]) {
        if (this._collides(body, body.x + dx, body.y + dy)) continue;
        body.x += dx; body.y += dy;
        return;
      }
    }
  }

  _stepPlayer(dt, input, move, fluid) {
    const p = this.player;
    const wasGrounded = p.grounded;
    p.inWater = fluid.water > 2;
    p.inLava = fluid.lava > 2;
    const swimming = p.inWater || p.inLava;
    const speed = swimming ? (p.inLava ? 38 : 52) : p.drilling ? 68 : 86;
    const accel = swimming ? 410 : move ? (p.grounded ? 950 : 575) : (p.grounded ? 1020 : 375);
    p.vx = toward(p.vx, move * speed, accel * dt * (p.hurtFlash > 0.10 ? 0.34 : 1));
    p.coyote = p.grounded ? 0.10 : Math.max(0, p.coyote - dt);
    p.jumpBuffer = input.jumpPressed ? 0.13 : Math.max(0, p.jumpBuffer - dt);
    p.swimTimer = Math.max(0, p.swimTimer - dt);
    if (swimming && (input.jump || input.jumpPressed) && p.swimTimer <= 0) {
      p.vy = Math.min(p.vy, -95);
      p.swimTimer = 0.22;
      p.jumpBuffer = 0;
      p.coyote = 0;
      p.grounded = false;
      this._burst(p.x + p.w / 2, p.y + p.h - 1, p.inLava ? "#ffad67" : "#88dedf", 4, 19, 10);
    } else if (p.coyote > 0 && p.jumpBuffer > 0) {
      p.vy = -169;
      p.jumpBuffer = 0;
      p.coyote = 0;
      p.grounded = false;
      this._burst(p.x + p.w / 2, p.y + p.h - 1, "#afa0a0", 4, 22, 5);
    }
    if (!swimming && !input.jump && !input.jumpPressed && p.vy < -69) p.vy = -69;
    const weight = swimming ? 155 : 456;
    p.vy = Math.min(p.vy + weight * dt, swimming ? 60 : 206);
    const { fall } = this._move(p, dt);
    if (p.grounded && !wasGrounded && fall > 102) {
      this._burst(p.x + p.w / 2, p.y + p.h - 1, "#a3969b", fall > 173 ? 9 : 5, 26, 8);
      if (fall > 173) this.shake = Math.max(this.shake, 0.65);
    } else if (p.grounded && Math.abs(p.vx) > 50 && this.tick % 13 === 0) {
      this._burst(p.x + p.w / 2 - p.facing * 3, p.y + p.h - 1, "#7a6e77", 2, 15, 5);
    }
  }

  _lineClear(x, y, toX, toY) {
    const dx = toX - x, dy = toY - y;
    const steps = Math.ceil(Math.hypot(dx, dy) * 1.15);
    for (let i = 1; i < steps; i++) {
      if (this.world.isSolid(Math.floor(x + dx * i / steps), Math.floor(y + dy * i / steps))) return false;
    }
    return true;
  }

  _strike(enemy, amount, knock, stun, events) {
    if (enemy.dead) return;
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.knockX += knock;
    enemy.stun = Math.max(enemy.stun, stun);
    enemy.flash = 0.11;
    enemy.bar = 1.75;
    const x = enemy.x + enemy.w / 2, y = enemy.y + enemy.h / 2;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      this._burst(x, y, enemy.color, 16, 68, 22);
      this._burst(x, y, "#fff0d7", 5, 45, 38);
      this.shake = Math.max(this.shake, 1.5);
      events.push({ type: "enemy_defeated", kind: enemy.kind });
    } else {
      this._burst(x, y, enemy.color, 5, 45, 16);
    }
  }

  _drill(stats, events) {
    const p = this.player, dx = this.drillX, dy = this.drillY;
    const x = p.x + p.w / 2, y = p.y + p.h / 2;
    const power = clamp(finite(stats.drillPower, 1), 1, 20);
    const width = Math.abs(dy) * p.w + Math.abs(dx) * p.h;
    const reach = Math.min(17, 11.8 + 0.72 * (power - 1));
    const thick = Math.min(4.6, 1.85 + 0.44 * (power - 1));
    let available = Number.isFinite(stats.bagFree) ? Math.max(0, Math.floor(stats.bagFree)) : Infinity;
    const lanes = Math.ceil(width / 0.85);
    const mined = new Map();
    const resources = new Map();
    let first = null, firstScore = Infinity, chips = 0;
    for (let lane = 0; lane < lanes; lane++) {
      const side = ((lane + 0.5) / lanes - 0.5) * width;
      let prevKey = null, front = Infinity;
      for (let d = 2; d <= reach && d <= front + thick; d += 0.58) {
        const wx = Math.floor(x + dx * d - dy * side);
        const wy = Math.floor(y + dy * d + dx * side);
        const key = wx + wy * 65536;
        if (key === prevKey) continue;
        prevKey = key;
        if (mined.has(key)) {
          front = Math.min(front, d);
          continue;
        }
        if (!this.world.isSolid(wx, wy)) continue;
        const material = this.world.get(wx, wy);
        const bagBlocked = available === 0 && ore(material);
        const result = bagBlocked ? null : this.world.mine(wx, wy, power);
        const score = d + Math.abs(side) * 1.3;
        if (score < firstScore) {
          firstScore = score;
          first = { x: wx, y: wy, material, blocked: !result, reason: bagBlocked ? "bag" : result ? null : "hard" };
        }
        if (!result) break;
        front = Math.min(front, d);
        mined.set(key, true);
        if (result.resource) {
          available--;
          resources.set(result.resource, (resources.get(result.resource) || 0) + 1);
        }
        if (chips < 12 && (this._rand() < 0.22 || result.resource)) {
          this._burst(wx + 0.5, wy + 0.5, CHIP_COLORS.get(result.material) || "#b7a6a4", 2, 44, 11);
          chips += 2;
        }
      }
    }
    for (const [id, count] of resources) events.push({ type: "resource", id, count });
    this.drillTarget = first;
    if (first && first.blocked) {
      const tint = first.reason === "bag" ? "#ffe3a0" : "#ffd18b";
      this._burst(first.x + 0.5, first.y + 0.5, tint, 3, 50, 10);
    }
    if (mined.size > 0) this.shake = Math.max(this.shake, 0.42);
    for (const e of this.enemies) {
      if (e.dead) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      const rx = ex - x, ry = ey - y;
      const forward = rx * dx + ry * dy;
      if (forward < -1 || forward > reach + e.w * 0.42) continue;
      if (Math.abs(rx * dy - ry * dx) > width * 0.43 + Math.min(e.w, e.h) * 0.38) continue;
      if (!this._lineClear(x, y, ex, ey)) continue;
      const heavy = e.kind === "brute";
      this._strike(e, 1 + Math.floor((power - 1) * 0.66), (heavy ? 15 : 54) * dx, heavy ? 0 : 0.16, events);
    }
  }

  _firePulse(stats, events) {
    const level = clamp(finite(stats.pulseLevel, 0), 0, 3);
    if (level <= 0 || this.pulseRemaining > EPS) return;
    const p = this.player;
    const x = p.x + p.w / 2, y = p.y + p.h / 2;
    const radius = 27 + level * 10;
    this.pulseDuration = Math.max(0.2, finite(stats.pulseCooldown, 12));
    this.pulseRemaining = this.pulseDuration;
    this.pulse = { x, y, radius, age: 0 };
    this.shake = Math.max(this.shake, 2);
    this._burst(x, y, "#a0fbee", 22, 100, 14);
    events.push({ type: "pulse" });
    for (const e of this.enemies) {
      if (e.dead) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      const dist = Math.hypot(ex - x, ey - y);
      if (dist > radius + e.w / 4 || !this._lineClear(x, y, ex, ey)) continue;
      this._strike(e, 2 + level, Math.sign(ex - x) * (72 + level * 9), 0.28 + level * 0.12, events);
      e.state = "recover"; e.timer = 0.55; e.windup = 0;
    }
  }

  _hurt(amount, push, events) {
    const p = this.player;
    if (p.dead || p.invulnerable > 0) return;
    p.hp = Math.max(0, p.hp - amount);
    p.invulnerable = 0.65;
    p.hurtFlash = 0.19;
    p.vx = push;
    p.vy = p.inWater || p.inLava ? -70 : -86;
    p.grounded = false;
    p.coyote = 0;
    this.shake = Math.max(this.shake, 2.25);
    this._burst(p.x + p.w / 2, p.y + p.h / 2, "#ff7964", 10, 50, 14);
    events.push({ type: "damage" });
    if (p.hp === 0) {
      p.dead = true;
      p.drilling = false;
      this._burst(p.x + p.w / 2, p.y + p.h / 2, "#ffc89f", 18, 66, 16);
      events.push({ type: "death" });
    }
  }

  _stepEnemies(dt, events) {
    const p = this.player;
    const px = p.x + p.w / 2, py = p.y + p.h / 2;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      const dx = px - ex, dy = py - ey;
      if (Math.abs(dx) > 150 || Math.abs(dy) > 106) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.bar = Math.max(0, e.bar - dt);
      e.stun = Math.max(0, e.stun - dt);
      e.ready = Math.max(0, e.ready - dt);
      e.timer = Math.max(0, e.timer - dt);
      e.knockX = toward(e.knockX, 0, 180 * dt);
      this._unbury(e);
      const sight = Math.abs(dx) < (e.kind === "wisp" ? 87 : 78) && Math.abs(dy) < (e.kind === "wisp" ? 71 : 31)
        && this._lineClear(ex, ey, px, py);
      const facingPlayer = Math.sign(dx) || e.facing;
      const light = e.kind === "wisp";
      let speed = 0;
      let flyingY = 0;
      if (e.state === "windup" && e.timer <= EPS) {
        e.state = "charge"; e.timer = light ? 0.29 : 0.42; e.windup = 0;
        this._burst(ex, ey, e.color, 6, 29, 12);
      } else if (e.state === "charge" && e.timer <= EPS) {
        e.state = "recover"; e.timer = 0.5; e.ready = light ? 0.84 : 1.2;
      } else if (e.state === "recover" && e.timer <= EPS) {
        e.state = "roam";
      }
      if (e.stun <= EPS) {
        if (e.state === "charge") {
          speed = light ? finite(e.lungeX, e.facing) * 78 : e.facing * 104;
          flyingY = light ? finite(e.lungeY, 0) * 78 : 0;
        } else if (e.state === "windup") {
          e.windup = 1 - e.timer / (light ? 0.39 : 0.50);
          flyingY = light ? -9 : 0;
        } else if (e.state === "roam" && e.kind !== "crawler" && e.ready <= EPS && sight
          && (light ? Math.hypot(dx, dy) < 47 : Math.abs(dx) < 53 && Math.abs(dy) < 20)) {
          e.state = "windup"; e.timer = light ? 0.39 : 0.50; e.windup = 0.02;
          e.facing = facingPlayer;
          const dist = Math.max(1, Math.hypot(dx, dy));
          e.lungeX = dx / dist; e.lungeY = dy / dist;
        } else if (e.state === "roam") {
          if (sight) {
            e.facing = facingPlayer;
            speed = e.facing * e.speed;
            flyingY = clamp((dy - 5) * 2.2, -e.speed, e.speed);
          } else if (light) {
            const t = this.time * 1.17 + e.phase;
            speed = clamp((e.homeX + Math.sin(t) * 12 - e.x) * 2.0, -25, 25);
            flyingY = clamp((e.homeY + Math.cos(t * 1.16) * 4 - e.y) * 2.3, -23, 23);
            if (Math.abs(speed) > 4) e.facing = Math.sign(speed);
          } else {
            const ledgeX = Math.floor(e.facing > 0 ? e.x + e.w + 1 : e.x - 2);
            const foot = Math.floor(e.y + e.h + 1);
            if (Math.abs(e.x - e.homeX) > 21 && Math.sign(e.x - e.homeX) === e.facing
              || e.grounded && !this.world.isSolid(ledgeX, foot)) e.facing *= -1;
            speed = e.facing * e.speed * 0.55;
          }
        }
      }
      e.vx = toward(e.vx, speed + e.knockX, (e.state === "charge" ? 1250 : 420) * dt);
      if (light) e.vy = toward(e.vy, flyingY, 430 * dt);
      else e.vy = Math.min(176, e.vy + 440 * dt);
      const result = this._move(e, dt, !light && e.grounded);
      if (result.wall) {
        if (e.state === "charge") {
          e.state = "recover"; e.timer = 0.58; e.ready = 0.9;
          this._burst(e.x + e.w / 2, e.y + e.h / 2, e.color, 8, 37, 10);
        } else if (e.kind === "crawler" && sight && e.grounded) {
          e.vy = -92;
        } else if (!sight && !light) e.facing *= -1;
      }
      if (!p.dead && e.stun <= EPS && overlap(e, p)) {
        const push = (Math.sign(px - (e.x + e.w / 2)) || -e.facing) * (e.kind === "brute" ? 115 : 83);
        this._hurt(e.hit + (e.state === "charge" ? 8 : 0), push, events);
      }
    }
  }

  step(dt, input = {}, stats = {}) {
    const events = [];
    if (!(dt > 0)) return events;
    dt = Math.min(dt, 1 / 30);
    this.tick++;
    this.time += dt;
    this._advanceEffects(dt);
    const p = this.player;
    if (p.dead) return events;
    const maxHp = Math.max(1, finite(stats.maxHp, p.maxHp));
    if (maxHp !== p.maxHp) {
      p.hp = clamp(p.hp + maxHp - p.maxHp, 1, maxHp);
      p.maxHp = maxHp;
    }
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    this.pulseRemaining = Math.max(0, this.pulseRemaining - dt);
    this.drillClock = Math.max(0, this.drillClock - dt);
    this._unbury(p);
    const move = clamp(finite(input.move, 0), -1, 1);
    if (move) p.facing = Math.sign(move);
    p.drilling = Boolean(input.drill);
    this._aim(input);
    if (p.drilling && this.drillClock <= EPS) {
      this._drill(stats, events);
      this.drillClock = Math.max(0.050, 0.082 - (finite(stats.drillPower, 1) - 1) * 0.005);
    } else if (!p.drilling) this.drillTarget = null;
    if (input.pulsePressed) this._firePulse(stats, events);
    const fluid = this._liquids(p);
    this._stepPlayer(dt, input, move, fluid);
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (const room of this.world.rooms || []) {
      if (!this.roomsSeen.has(room.id) && cx >= room.x && cx < room.x + room.w && cy >= room.y && cy < room.y + room.h) {
        this.roomsSeen.add(room.id);
        events.push({ type: "room", id: room.id });
      }
    }
    const after = this._liquids(p);
    if (after.lava) this._hurt(28, -Math.sign(p.vx) * 55, events);
    else if (after.fire) this._hurt(14, -Math.sign(p.vx) * 36, events);
    else if (after.steam >= 5) this._hurt(8, -Math.sign(p.vx) * 23, events);
    if (!p.dead) this._stepEnemies(dt, events);
    return events;
  }

  draw(ctx, camera, drawSprite, { reducedMotion = false } = {}) {
    const { x, y, w, h } = camera;
    const visible = (e) => e.x + e.w + 12 >= x && e.y + e.h + 12 >= y && e.x - 12 < x + w && e.y - 12 < y + h;
    const sprite = (e) => {
      const sx = Math.round(e.x - x), sy = Math.round(e.y - y);
      if (typeof drawSprite === "function") drawSprite(ctx, e, sx, sy, this.tick);
      else {
        ctx.fillStyle = e.color || "#e4ae64";
        ctx.fillRect(sx, sy, e.w, e.h);
      }
    };
    ctx.save();
    if (this.pulse) {
      const wave = this.pulse;
      const u = clamp(wave.age / 0.36, 0, 1);
      const radius = 2 + (wave.radius - 2) * (1 - (1 - u) ** 1.8);
      const sx = Math.round(wave.x - x), sy = Math.round(wave.y - y);
      ctx.strokeStyle = "#8ffbe9";
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.9 * (1 - u);
      ctx.beginPath(); ctx.arc(sx, sy, radius, 0, TAU); ctx.stroke();
      if (radius > 8) {
        ctx.globalAlpha = 0.32 * (1 - u);
        ctx.beginPath(); ctx.arc(sx, sy, radius - 4, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const e of this.enemies) {
      if (e.dead || !visible(e)) continue;
      const sx = Math.round(e.x - x), sy = Math.round(e.y - y);
      if (e.state === "windup") {
        // The growing floor mark makes the charge readable without a HUD warning.
        const size = Math.round(3 + clamp(e.windup, 0, 1) * (e.w + 3));
        ctx.globalAlpha = reducedMotion ? 0.82 : 0.55 + 0.38 * ((this.tick >> 2) & 1);
        ctx.fillStyle = e.kind === "wisp" ? "#bafcef" : "#ff9e5c";
        ctx.fillRect(sx + Math.floor((e.w - size) / 2), sy + e.h + 2, size, 1);
        ctx.fillRect(sx + Math.floor(e.w / 2), sy - 4, 1, 2);
        ctx.globalAlpha = 1;
      }
      sprite(e);
      if (e.flash > 0) {
        ctx.globalAlpha = 0.35 * e.flash / 0.11;
        ctx.fillStyle = "#fff2da";
        ctx.fillRect(sx + 1, sy + 1, e.w - 2, e.h - 2);
        ctx.globalAlpha = 1;
      }
      if (e.bar > 0 && e.hp < e.maxHp) {
        ctx.fillStyle = "#2b202c"; ctx.fillRect(sx, sy - 3, e.w, 1);
        ctx.fillStyle = e.color; ctx.fillRect(sx, sy - 3, Math.max(1, Math.round(e.w * e.hp / e.maxHp)), 1);
      }
    }
    const p = this.player;
    if (!p.dead && visible(p)) {
      ctx.globalAlpha = !reducedMotion && p.hurtFlash > 0 && ((this.tick >> 1) & 1) ? 0.46 : 1;
      sprite(p);
      ctx.globalAlpha = 1;
      if (p.drilling) {
        const cx = p.x + p.w / 2 - x, cy = p.y + p.h / 2 - y;
        const nose = 4 + Math.abs(this.drillY) * 1.45;
        const toolLength = 4.0 + ((this.tick >> 1) & 1);
        for (let s = 0; s < toolLength; s++) {
          const xx = Math.round(cx + this.drillX * (nose + s));
          const yy = Math.round(cy + this.drillY * (nose + s));
          ctx.fillStyle = (this.tick + s) % 3 === 0 ? "#ffd392" : "#876771";
          ctx.fillRect(xx, yy, s < 3 ? 2 : 1, s < 3 ? 2 : 1);
        }
      }
    }
    for (const c of this.particles) {
      if (c.x < x - 2 || c.y < y - 2 || c.x >= x + w + 2 || c.y >= y + h + 2) continue;
      ctx.globalAlpha = Math.min(1, c.life / c.maxLife * 1.5);
      ctx.fillStyle = c.color;
      ctx.fillRect(Math.round(c.x - x), Math.round(c.y - y), c.size, c.size);
    }
    ctx.restore();
  }
}

return { Engine };
})();
modules.campaign = (() => {
// Economy and story are independent of the renderer and of the generated mine.
// The caller applies advanceWorld before persisting the combined game state.

const COMPANY_PRICE = 1640;
const RESOURCES = [
  { id: 'copper', label: 'Медь', price: 10 },
  { id: 'silver', label: 'Серебро', price: 24 },
  { id: 'ember', label: 'Жар-руда', price: 42 },
  { id: 'relic', label: 'Реликт', price: 85 },
];
const RESOURCE_IDS = new Set(RESOURCES.map(({ id }) => id));

const DRILL = [1, 2, 3, 5, 7];
const BAG = [12, 18, 26, 36, 50];
const HP = [100, 125, 155, 190];
const PULSE_COOLDOWN = [12, 12, 9, 6.5];
const RECALL_DELAY = ['2,8', '1,4', '0,7', '0,4'];

function growth(label, values, step) {
  return values[step + 1] === undefined
    ? `${label}: ${values[step]}.`
    : `${label}: ${values[step]} → ${values[step + 1]}.`;
}

const UPGRADES = [
  {
    id: 'drill', label: 'Бур', base: 1, costs: [110, 255, 430, 680],
    describe(step) {
      const unlock = [' Откроет серебро и базальт.', ' Откроет жар-руду и реликты.'][step] ?? '';
      return growth('Мощность', DRILL, step) + unlock;
    },
  },
  {
    id: 'bag', label: 'Рюкзак', base: 1, costs: [145, 280, 450, 750],
    describe: (step) => growth('Мест для руды', BAG, step),
  },
  {
    id: 'pulse', label: 'Импульс', base: 0, costs: [155, 285, 480],
    describe(step) {
      if (step === 0) return 'Откроет ударную волну против ближайших врагов. Перезарядка: 12 с.';
      return growth('Перезарядка, с', PULSE_COOLDOWN, step);
    },
  },
  {
    id: 'recall', label: 'Маяк подъёма', base: 0, costs: [210, 330, 560],
    describe: (step) => growth('Зарядка подъёма, с', RECALL_DELAY, step) + ' Груз сохраняется.',
  },
  {
    id: 'armor', label: 'Защита', base: 1, costs: [140, 270, 455],
    describe: (step) => growth('Запас здоровья', HP, step),
  },
];

const FLASHBACKS = [
  {
    id: 'whistle', title: 'Свисток без ответа',
    text: 'Мира уходила в утреннюю смену со старым свистком Оррика. «Два коротких, если потеряешься». После обвала в шестом штреке он до рассвета свистел во входную щель. Утром ему сказали, что её даже не было в списке.',
  },
  {
    id: 'chalk', title: 'Красный крест',
    text: 'За день до обвала Мира нарисовала красный крест у затвора. Вода пошла сквозь кладку, а диспетчер не выпустил смену без подписи Варна. На следующее утро крест стёрли. В рапорте осталось одно слово: «внезапно».',
  },
  {
    id: 'carbon', title: 'Второй экземпляр',
    text: 'Бухгалтер вынес Оррику копирку с приказом не останавливать добычу. Без подлинника это просто обрывок бумаги. Подлинник заперли в архиве товарищества; ключом к нему стал контрольный пакет, который хозяин выставил на продажу после обвала.',
  },
  {
    id: 'signature', title: 'Место для подписи',
    text: 'Нотариус подвинула бланк: «На твоё имя?» Оррик посмотрел на список смены, переписанный карандашом. Внизу уместились все, кому не хватило строки в рапорте. «Да», ответил он. «Только не для меня одного».',
  },
  {
    id: 'archive', title: 'Открытый архив',
    text: 'К утру приказ Варна и настоящий список смены висели у входа в шахту. Семьи получили копии, а Варн лишился права отдавать приказы на шахте. Имя Миры читалось ясно. Оррик повесил свисток у дверей: теперь, если снизу подадут сигнал, смену остановят сразу.',
  },
];
const STORY_IDS = new Set(FLASHBACKS.map(({ id }) => id));

const countOf = (value, fallback = 0, cap = Number.MAX_SAFE_INTEGER) =>
  Number.isFinite(value) ? Math.max(0, Math.min(cap, Math.floor(value))) : fallback;
const add = (a, b) => Math.min(Number.MAX_SAFE_INTEGER, a + b);
const sumCargo = (inventory) => RESOURCES.reduce((sum, { id }) => sum + inventory[id], 0);
const format = (value) => value.toLocaleString('ru-RU');
const readStory = (value) => new Set(Array.isArray(value) ? value.filter((id) => STORY_IDS.has(id)) : []);

class Campaign {
  constructor(savedCampaign = null) {
    const saved = savedCampaign && typeof savedCampaign === 'object' ? savedCampaign : {};
    const upgrades = Object.fromEntries(UPGRADES.map(({ id, costs }) => [
      id, countOf(saved.upgrades?.[id], 0, costs.length),
    ]));
    const inventory = {};
    let space = BAG[upgrades.bag];
    for (const { id } of RESOURCES) {
      inventory[id] = countOf(saved.inventory?.[id], 0, space);
      space -= inventory[id];
    }

    this.state = {
      inventory,
      upgrades,
      coins: countOf(saved.coins),
      totalEarned: Math.max(countOf(saved.coins), countOf(saved.totalEarned)),
      roomsVisited: countOf(saved.roomsVisited),
      deepest: countOf(saved.deepest),
      enemiesDefeated: countOf(saved.enemiesDefeated),
      collected: Object.fromEntries(RESOURCES.map(({ id }) => [
        id, Math.max(inventory[id], countOf(saved.collected?.[id])),
      ])),
      mineNumber: Math.max(1, countOf(saved.mineNumber, 1)),
      ended: saved.ended === true,
      endlessLevel: saved.ended === true ? countOf(saved.endlessLevel) : 0,
    };
    this.unlockedStory = readStory(saved.unlockedStory);
    this.dismissedStory = readStory(saved.dismissedStory);
    // The final scene belongs only to the owner of the company.
    if (!this.state.ended) {
      this.unlockedStory.delete('archive');
      this.dismissedStory.delete('archive');
    }
    this.updateStory();
  }

  getStats() {
    const { drill, bag, pulse, recall, armor } = this.state.upgrades;
    return {
      drillPower: DRILL[drill],
      maxHp: HP[armor],
      bagCapacity: BAG[bag],
      pulseLevel: pulse,
      pulseCooldown: PULSE_COOLDOWN[pulse],
      recallLevel: recall,
    };
  }

  currentFlashback() {
    const scene = this.state.ended
      ? FLASHBACKS[FLASHBACKS.length - 1]
      : FLASHBACKS.find(({ id }) => this.unlockedStory.has(id) && !this.dismissedStory.has(id));
    return scene && !this.dismissedStory.has(scene.id) ? { ...scene } : null;
  }

  updateStory() {
    const state = this.state;
    const found = this.unlockedStory;
    const previousSize = found.size;
    if (state.totalEarned > 0) found.add('whistle');
    if (
      found.has('whistle') &&
      (state.roomsVisited > 0 || state.collected.ember > 0 || state.deepest >= 110 || state.totalEarned >= 300)
    ) found.add('chalk');
    if (
      found.has('chalk') &&
      (state.collected.relic > 0 || state.deepest >= 250 || state.totalEarned >= 800)
    ) found.add('carbon');
    if (state.coins >= COMPANY_PRICE) found.add('signature');
    if (state.ended) found.add('archive');
    return found.size !== previousSize;
  }

  getView() {
    const state = this.state;
    const { coins, totalEarned, mineNumber, ended, endlessLevel, inventory, upgrades } = state;
    const { bagCapacity } = this.getStats();
    const bagUsed = sumCargo(inventory);
    const flashback = this.currentFlashback();
    const canNextMine = bagUsed === 0 && (!ended || endlessLevel > 0);
    const canStartEndless = ended && endlessLevel === 0 && bagUsed === 0 && !flashback;
    const canBuyCompany = !ended && coins >= COMPANY_PRICE && bagUsed === 0;
    let chapter;
    let objective;

    if (endlessLevel > 0) {
      chapter = 'Бесконечные штреки';
      objective = `Штрек ${format(endlessLevel)}. Добывай руду и улучшай снаряжение. Следующая шахта опаснее.`;
    } else if (ended) {
      chapter = 'Эпилог · Открытый архив';
      objective = 'Дело Миры раскрыто. Можешь закончить историю или спуститься в новые штреки.';
    } else if (coins >= COMPANY_PRICE) {
      chapter = 'Глава IV · Подпись';
      objective = bagUsed > 0
        ? 'Сначала продай груз, затем выкупи контрольный пакет.'
        : `${format(COMPANY_PRICE)} монет собрано. Выкупи контрольный пакет и открой архив.`;
    } else if (this.unlockedStory.has('carbon')) {
      chapter = 'Глава III · Второй экземпляр';
      objective = `До контрольного пакета ещё ${format(COMPANY_PRICE - coins)} монет. Архив не откроется без выкупа.`;
    } else if (this.unlockedStory.has('chalk')) {
      chapter = 'Глава II · Красный крест';
      const nextDrill = ['Улучши бур до II, чтобы добывать серебро.', 'Улучши бур до III, чтобы вскрыть жилы жар-руды.'][upgrades.drill];
      objective = nextDrill ?? `Продолжай продавать руду. Контрольный пакет стоит ${format(COMPANY_PRICE)} монет.`;
    } else {
      chapter = 'Глава I · Свисток';
      if (totalEarned === 0) {
        objective = 'Добудь медь и вернись на поверхность, чтобы продать первый груз.';
      } else if (upgrades.drill === 0) {
        objective = 'Поставь бур II за 110 монет, чтобы добывать серебро.';
      } else {
        objective = 'Поищи серебро ближе ко второму залу. Медь тоже можно продавать.';
      }
    }

    if (!ended && coins < COMPANY_PRICE && bagUsed === bagCapacity) {
      objective = 'Рюкзак полон. Поднимись на поверхность и продай груз.';
    }

    return {
      coins, goal: COMPANY_PRICE, totalEarned, bagUsed, bagCapacity,
      inventory: RESOURCES.map((resource) => ({ ...resource, count: inventory[resource.id] })),
      upgrades: UPGRADES.map(({ id, label, base, costs, describe }) => ({
        id, label, level: base + upgrades[id], max: base + costs.length,
        cost: costs[upgrades[id]] ?? 0, description: describe(upgrades[id]),
      })),
      chapter, objective, flashback, ended, endlessLevel, mineNumber, canNextMine, canStartEndless, canBuyCompany,
      goalDescription: 'Контрольный пакет товарищества «Штольни Варна» даёт право открыть архив.',
      mineDescription: endlessLevel > 0
        ? 'Следующая бесконечная шахта будет опаснее. Деньги и снаряжение останутся.'
        : 'Начать новую шахту можно на поверхности с пустым рюкзаком. Прогресс останется.',
    };
  }

  handle(event) {
    if (!event || typeof event !== 'object') return null;
    const state = this.state;
    if (Number.isFinite(event.depth)) state.deepest = Math.max(state.deepest, countOf(event.depth));

    switch (event.type) {
      case 'resource': {
        const { id } = event;
        if (!RESOURCE_IDS.has(id)) return { ok: false, accepted: 0 };
        const wanted = event.count === undefined ? 1 : countOf(event.count);
        if (wanted === 0) return { ok: false, accepted: 0 };
        const space = this.getStats().bagCapacity - sumCargo(state.inventory);
        const accepted = Math.min(wanted, space);
        if (accepted === 0) {
          return { ok: false, accepted: 0, message: 'Рюкзак полон. Продай груз на поверхности.' };
        }
        state.inventory[id] += accepted;
        state.collected[id] = add(state.collected[id], accepted);
        this.updateStory();
        return {
          ok: true, accepted, autosave: true,
          ...(accepted === space ? { message: 'Рюкзак полон. Пора на поверхность.' } : {}),
        };
      }
      case 'enemy_defeated':
        state.enemiesDefeated = add(state.enemiesDefeated, 1);
        return this.updateStory() ? { autosave: true } : null;
      case 'room':
        state.roomsVisited = add(state.roomsVisited, 1);
        return this.updateStory() ? { autosave: true } : null;
      case 'depth':
        return this.updateStory() ? { autosave: true } : null;
      case 'death': {
        const used = sumCargo(state.inventory);
        const losses = used >= 2 ? Math.max(1, Math.floor(used * 0.4)) : 0;
        let remaining = losses;
        // The common ore goes first; a hard-won relic is the last thing we drop.
        for (const { id } of RESOURCES) {
          const lost = Math.min(remaining, state.inventory[id]);
          state.inventory[id] -= lost;
          remaining -= lost;
        }
        this.updateStory();
        return {
          ok: true, autosave: true,
          message: losses > 0
            ? `Ты снова на поверхности. Потеряно ${losses} из ${used} ед. груза, деньги целы.`
            : 'Ты снова на поверхности. Груз и деньги целы.',
        };
      }
      default:
        return null;
    }
  }

  action(type, id) {
    const state = this.state;
    const no = (message) => ({ ok: false, message });
    const saved = (message, extra = {}) => ({ ok: true, message, autosave: true, ...extra });

    switch (type) {
      case 'sell-all': {
        const price = RESOURCES.reduce((sum, resource) =>
          sum + state.inventory[resource.id] * resource.price, 0);
        if (price === 0) return no('Рюкзак пуст.');
        for (const resource of RESOURCES) state.inventory[resource.id] = 0;
        state.coins = add(state.coins, price);
        state.totalEarned = add(state.totalEarned, price);
        this.updateStory();
        return saved(`Груз продан: +${format(price)} монет.`);
      }
      case 'buy': {
        const upgrade = UPGRADES.find((option) => option.id === id);
        if (!upgrade) return no('Такого улучшения нет.');
        const step = state.upgrades[id];
        const cost = upgrade.costs[step];
        if (cost === undefined) return no(`«${upgrade.label}» уже на максимуме.`);
        if (cost > state.coins) {
          return no(`На «${upgrade.label}» не хватает ${format(cost - state.coins)} монет.`);
        }
        state.coins -= cost;
        state.upgrades[id] = step + 1;
        return saved(`«${upgrade.label}»: уровень ${upgrade.base + step + 1}.`);
      }
      case 'buy-company':
        if (state.ended) return no('Контрольный пакет уже у тебя.');
        if (sumCargo(state.inventory) > 0) return no('Сначала продай груз.');
        if (state.coins < COMPANY_PRICE) {
          return no(`До выкупа не хватает ${format(COMPANY_PRICE - state.coins)} монет.`);
        }
        state.coins -= COMPANY_PRICE;
        state.ended = true;
        this.updateStory();
        return saved('Контрольный пакет выкуплен. Архив открыт.');
      case 'dismiss-flashback': {
        const flashback = this.currentFlashback();
        if (!flashback) return { ok: false };
        this.dismissedStory.add(flashback.id);
        return { ok: true, autosave: true };
      }
      case 'start-endless':
        if (!state.ended) return no('Сначала выкупи контрольный пакет.');
        if (state.endlessLevel > 0) return no('Бесконечные штреки уже открыты.');
        if (this.currentFlashback()) return no('Сначала закрой последнюю запись.');
        if (sumCargo(state.inventory) > 0) return no('Продай груз перед переходом в новую шахту.');
        state.endlessLevel = 1;
        state.mineNumber = add(state.mineNumber, 1);
        return saved('Первый бесконечный штрек открыт.', { advanceWorld: true });
      case 'next-mine':
        if (state.ended && state.endlessLevel === 0) return no('Начни режим бесконечных штреков.');
        if (sumCargo(state.inventory) > 0) return no('Продай груз перед переходом в новую шахту.');
        state.mineNumber = add(state.mineNumber, 1);
        if (state.endlessLevel > 0) {
          state.endlessLevel = add(state.endlessLevel, 1);
          return saved(`Открыт бесконечный штрек ${format(state.endlessLevel)}.`, { advanceWorld: true });
        }
        return saved('Открыта новая шахта. Монеты и снаряжение сохранены.', { advanceWorld: true });
      default:
        return no('Неизвестное действие.');
    }
  }

  serialize() {
    const state = this.state;
    return {
      version: 1,
      ...state,
      inventory: { ...state.inventory },
      upgrades: { ...state.upgrades },
      collected: { ...state.collected },
      unlockedStory: [...this.unlockedStory],
      dismissedStory: [...this.dismissedStory],
    };
  }
}

return { Campaign };
})();
modules.ui = (() => {
// Interface, input and original code-drawn pixel art for Пепельный штрек.
const CLAMP = (n, a, b) => Math.max(a, Math.min(b, n));
const number = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const natural = (n) => Math.max(0, Math.round(number(n)));
const ru = new Intl.NumberFormat('ru-RU');
const integer = (n) => ru.format(natural(n));

const INPUT_KEYS = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyS: 'down', ArrowDown: 'down', KeyW: 'jump', ArrowUp: 'jump', Space: 'jump',
  KeyF: 'drill', KeyQ: 'pulse', KeyE: 'interact', KeyR: 'recall'
};
const SCENE_LABELS = {
  shop: ['СВЯЗЬ / ПОВЕРХНОСТЬ', 'Мастерская'],
  pause: ['СВЯЗЬ / ОЖИДАНИЕ', 'Пауза'],
  reset: ['СВЯЗЬ / АРХИВ', 'Сбросить сохранение?'],
  flashback: ['АРХИВ / ФРАГМЕНТ', 'Воспоминание'],
  finale: ['ЛИЦЕНЗИЯ / ВЫКУПЛЕНА', 'Шахта теперь твоя'],
  help: ['ПРОТОКОЛ / СПУСК', 'Управление']
};
const ORE_COLORS = {
  coal: '#9d8aa1', copper: '#df8a67', silver: '#a0cce7', relic: '#a6e7c7', ember: '#f0a461',
  crystal: '#a6e7c7', quartz: '#a0cce7', iron: '#d9a487', amber: '#f0b873'
};

const sprites = {
  player: {
    palette: { k: '#18151d', h: '#e79952', l: '#ffce81', m: '#a5553f', b: '#38303d', c: '#9ae6d5', s: '#634b50', f: '#be8765', r: '#e3aa61', v: '#c96746' },
    rows: [
      '....kkkkk....', '...khllhhk...', '..khhllhhhk..', '..khhhhmmmk..',
      '..kkbbccbbk..', '...kbbccck...', '...kkkfbk....', '..ksskfrrk...',
      '.ksfbkrrmk...', '.ksbbkffmkk..', '.kkkfkmvrrrk.', '..krrkmmrrrk.',
      '..kffkkkkkk..', '...kfvkfsk...', '...kfvkfsk...', '..kkkkkkkk...'
    ],
    step: [
      ['...kfvkvs....', '..kfsk.kvsk..', '..kkkk..kkkk.'],
      ['..kfskkvsk...', '..kfsk.kvsk..', '..kkkk.kkkk..']
    ]
  },
  crawler: {
    palette: { k: '#19141d', r: '#b4574f', s: '#713e4b', f: '#ee945f', x: '#ffd78e', o: '#503143', b: '#3b2939' },
    rows: [
      '....kk..kk....', '...krkkkrfk...', '..krrfrrfrsk..', '.kffrrsrrrsk..',
      'korrfofxrrrsk.', 'krsssskkxsrsk.', '.kkksrrrsrkk..', '...kbrbbbbk...',
      '..kk.kk.kk.k..', '.kk....kk...k.'
    ],
    step: [
      ['..kk.kk.k.kk..', '...k...k.kk...'],
      ['.kk.k.kk.kk...', '..k.kk.....k..']
    ]
  },
  wisp: {
    palette: { k: '#2c2042', a: '#5b4d83', b: '#766bad', c: '#a2b8ee', d: '#a7e9e0', e: '#f7e9fc', f: '#ac83b0' },
    rows: [
      '.......ca...', '.....cbca...', '....cdcka...', '..kcdcbak...',
      '.kcdccbak...', '.kdeddcabk..', '.kdeddcfbk..', '..kddcffk...',
      '...kcfbak...', '....kfbak...', '.....kabk...', '......kak...',
      '........f...'
    ],
    step: [
      ['....kabk....', '....kak.....', '...f........'],
      ['.....kabk...', '......kak...', '.......f....']
    ]
  },
  brute: {
    palette: { k: '#16151c', a: '#3f3946', b: '#594b54', c: '#79636a', d: '#a78779', e: '#cc9d7c', f: '#c9efc5', g: '#76ad9c', h: '#454f52', r: '#8e625b' },
    rows: [
      '.......kkkkk......', '......kccddgk.....', '.....kbddfgck.....', '.....kbcgfgck.....',
      '..kkkkbbgdcckkk...', '.kcdckkkhhkkddck..', 'kdedkbrrbcckdcak..',
      'kcbdkbrrrrbckbcdk.', 'kbackbbrbbakbahk..', '.kakkbcdrrbakaghk.',
      '.kbhkbacbbbakahk..', '..kkabbbcbakakk...', '..kabdcbcaakkk....', '..kbbdckabbbck....',
      '..kabbk.kbbddk....', '..kbahk.kbcbak....', '.kabhhk.kabbbk....', '.kkkkkk.kkkkkk....'
    ],
    step: [
      ['..kcabk.kbbdak....', '..kabbk..kbcbak...', '..kkkkk..kabbbk...', '.........kkkkkk...'],
      ['..kcbbk.kcabak....', '.kabahk.kbcbak....', '.kaahhk.kkkkkk....', '.kkkkkk...........']
    ]
  }
};

const spriteCache = new Map();
function getSprite(kind, step) {
  const key = kind + '/' + step;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const design = sprites[kind];
  const rows = design.rows.slice();
  if (step && design.step) {
    const legs = design.step[step - 1];
    rows.splice(rows.length - legs.length, legs.length, ...legs);
  }
  const buffer = document.createElement('canvas');
  buffer.width = Math.max(...rows.map((row) => row.length));
  buffer.height = rows.length;
  const bitmap = buffer.getContext('2d');
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const color = design.palette[rows[y][x]];
      if (!color) continue;
      bitmap.fillStyle = color;
      bitmap.fillRect(x, y, 1, 1);
    }
  }
  spriteCache.set(key, buffer);
  return buffer;
}

function renderSprite(ctx, entity, px, py, tick, reduced) {
  const kind = entity.kind || entity.type;
  if (!sprites[kind]) return;
  const ix = Math.floor(number(tick) / 8);
  const animated = kind === 'wisp' || (Math.abs(number(entity.vx)) > .06 && entity.grounded !== false);
  const step = (!reduced && animated) ? (ix % 2) + 1 : 0;
  const art = getSprite(kind, step);
  const ew = number(entity.w, art.width);
  const eh = number(entity.h, art.height);
  const dw = Math.max(art.width - 2, Math.round(ew + (kind === 'player' ? 2 : 1)));
  const dh = Math.max(art.height - 2, Math.round(eh + 1));
  const jitter = (!reduced && kind === 'wisp') ? (ix % 3 === 1 ? -1 : 0) : 0;
  const x = Math.round(px + (ew - dw) * .5);
  const y = Math.round(py + eh - dh) + jitter;
  const flip = number(entity.facing, number(entity.vx) < 0 ? -1 : 1) < 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x + (flip ? dw : 0), y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(art, 0, 0, dw, dh);
  if (kind === 'player' && entity.drilling) {
    // The engine draws the drill at the actual aiming angle. This is the lamp on the sleeve.
    ctx.fillStyle = '#ffd395';
    ctx.fillRect(dw - 3, Math.round(dh * .66), 1, 1);
  }
  ctx.restore();
}

function dustHash(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function fogSlope(ctx, w, y, scroll, salt, color) {
  const tile = 38;
  const absolute = Math.floor(scroll / tile);
  const shift = scroll - absolute * tile;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-tile, y + 36);
  for (let i = -1; i <= Math.ceil(w / tile) + 1; i++) {
    const x = i * tile - shift;
    const height = 8 + Math.floor(dustHash(i + absolute, salt, 55) * 25);
    ctx.lineTo(x, y - height);
    ctx.lineTo(x + 11, y - height);
  }
  ctx.lineTo(w + tile, y + 60);
  ctx.lineTo(-tile, y + 60);
  ctx.closePath();
  ctx.fill();
}
const shaleTints = [[38, 27, 36], [33, 29, 41], [26, 28, 41], [39, 23, 40], [25, 20, 35]];
function shaleColor(y) {
  const band = CLAMP(y / 109, 0, shaleTints.length - 1);
  const i = Math.floor(band);
  const n = shaleTints[Math.min(i + 1, shaleTints.length - 1)];
  const p = band - i;
  return 'rgb(' + shaleTints[i].map((v, k) => Math.round(v + p * (n[k] - v))).join(',') + ')';
}

function drawStation(ctx, x, floor, motion) {
  const left = x - 14;
  const top = floor - 22;
  // Counter, support legs and a bright service lantern. Decorative, not terrain.
  const stripe = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(left + dx, top + dy, w, h);
  };
  stripe('#211823', 1, 7, 28, 15);
  stripe('#332331', -2, 5, 34, 3);
  stripe('#56383f', 0, 4, 30, 2);
  stripe('#744849', 2, 3, 27, 1);
  stripe('#b3755c', 5, 2, 22, 1);
  stripe('#69454b', 1, 8, 2, 14);
  stripe('#583d49', 27, 8, 2, 14);
  stripe('#62434b', 4, 9, 10, 9);
  stripe('#2d222d', 5, 9, 1, 9);
  stripe('#2d222d', 9, 9, 1, 9);
  stripe('#97715f', 4, 17, 12, 2);
  stripe('#61464e', 3, 19, 13, 3);
  stripe('#3f2d38', 16, 8, 10, 14);
  stripe('#211823', 18, 13, 7, 9);
  stripe('#5b464c', 17, 11, 9, 2);
  stripe('#527970', 4, 5, 7, 4);
  stripe('#b7e6cc', 5, 6, 5, 2);
  stripe('#2c494a', 7, 6, 1, 1);
  stripe('#1a161d', 26, 8, 4, 6);
  stripe('#8e5448', 26, 10, 4, 3);
  stripe(Math.floor(motion / 16) % 5 === 4 ? '#ffc384' : '#ffda92', 27, 10, 2, 2);
  stripe('#d09162', 20, 5, 4, 1);
  stripe('#44313a', 31, 18, 5, 4);
  stripe('#815854', 31, 18, 4, 1);
  stripe('#aa7859', 33, 20, 1, 2);
}

function renderBackdrop(ctx, camera = {}, world = {}, frame = 0, state = {}, reduced = false) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const cx = number(camera.x);
  const cy = number(camera.y);
  const sy = number(world.surfaceY, 52);
  const horizon = Math.round(sy - cy);
  const seed = number(world.seed, number(state.seed, 71));
  const motion = reduced ? 0 : number(frame);
  const rock = ctx.createLinearGradient(0, 0, 0, h);
  rock.addColorStop(0, shaleColor(cy - sy));
  rock.addColorStop(.49, shaleColor(cy - sy + h * .49));
  rock.addColorStop(1, shaleColor(cy - sy + h));
  ctx.fillStyle = rock;
  ctx.fillRect(0, 0, w, h);
  if (horizon > 0) {
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));
    sky.addColorStop(0, '#332737');
    sky.addColorStop(.67, '#553947');
    sky.addColorStop(1, '#84564f');
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizon);
    ctx.clip();
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);
    ctx.fillStyle = '#bf81718e';
    const glowX = Math.floor(w * .67 - cx * .036);
    const glowY = horizon - 28;
    for (const [dx, dy, span] of [[-5, -8, 10], [-8, -6, 16], [-10, -4, 20], [-11, -2, 22], [-11, 0, 22], [-10, 2, 20], [-8, 4, 16], [-5, 6, 10]]) {
      ctx.fillRect(glowX + dx, glowY + dy, span, 2);
    }
    fogSlope(ctx, w, horizon + 4, cx * .2, seed + 9, '#634653');
    fogSlope(ctx, w, horizon + 15, cx * .32 + 5, seed + 37, '#493642');
    ctx.fillStyle = '#e2b19457';
    for (let i = 0; i < 32; i++) {
      const x = ((Math.floor(dustHash(i, 3, seed) * w + motion / (17 + i % 5) - cx * .11) % w) + w) % w;
      const y = Math.floor(dustHash(i, 5, seed) * Math.max(1, horizon - 1));
      ctx.fillRect(x, y, i % 9 === 0 ? 2 : 1, 1);
    }
    ctx.restore();
  }
  ctx.save();
  const stationX = Math.round(number(world.shop?.x, -200) - cx);
  if (horizon > -2 && horizon < h + 22 && stationX > -22 && stationX < w + 22) drawStation(ctx, stationX, horizon, motion);
  const start = Math.max(0, horizon);
  ctx.beginPath();
  ctx.rect(0, start, w, Math.max(0, h - start));
  ctx.clip();
  const ox = Math.floor(cx * .58 / 23);
  const oy = Math.floor(cy * .71 / 17);
  const dx = Math.floor(cx * .58) - ox * 23;
  const dy = Math.floor(cy * .71) - oy * 17;
  for (let j = -1; j <= Math.ceil(h / 17) + 1; j++) {
    for (let i = 0; i <= Math.ceil(w / 23) + 1; i++) {
      const pick = dustHash(i + ox, j + oy, seed);
      const x = i * 23 - dx + Math.floor(pick * 17);
      const y = j * 17 - dy + Math.floor(dustHash(i + ox, j + oy, seed + 1) * 14);
      if (y < start - 2) continue;
      if (pick < .20) {
        ctx.fillStyle = '#764e6657';
        ctx.fillRect(x, y, 3 + Math.floor(pick * 54), 1);
        ctx.fillRect(x + 2, y + 1, 2, 1);
      } else if (pick < .52) {
        ctx.fillStyle = '#c5a0aa31';
        ctx.fillRect(x, y, 1 + (pick > .43 ? 1 : 0), 1);
      } else if (pick > .965) {
        const glint = (reduced || (Math.floor(motion / 31) + i + j) % 7 !== 0);
        ctx.fillStyle = glint ? '#98799539' : '#c79ca85c';
        ctx.fillRect(x, y, 1, 2);
      }
    }
  }
  ctx.restore();
}

function audioRack() {
  let context = null;
  let mainGain = null;
  let touched = false;
  let muted = false;
  const last = new Map();
  const Audio = window.AudioContext || window.webkitAudioContext;
  const tones = {
    start: [[169, 270, .20, 'triangle', .045, 0], [262, 393, .31, 'sine', .047, .09]],
    mine: [[124, 65, .07, 'triangle', .038, 0], [300, 173, .065, 'square', .013, .01]],
    damage: [[165, 55, .16, 'triangle', .07, 0]],
    pulse: [[76, 480, .21, 'sine', .06, 0], [244, 66, .32, 'triangle', .04, .04]],
    sell: [[480, 670, .12, 'sine', .055, 0], [655, 855, .16, 'triangle', .042, .075]],
    buy: [[270, 398, .11, 'sine', .045, 0], [490, 620, .16, 'triangle', .05, .095]],
    teleport: [[220, 710, .20, 'sine', .05, 0], [600, 100, .35, 'triangle', .042, .06]],
    story: [[207, 207, .42, 'sine', .042, 0], [277, 277, .40, 'sine', .034, .13]],
    death: [[118, 45, .42, 'triangle', .07, 0]]
  };
  const unlock = (event) => {
    if (!Audio || !event.isTrusted) return;
    touched = true;
    if (muted) return;
    try {
      if (!context) {
        context = new Audio();
        mainGain = context.createGain();
        mainGain.connect(context.destination);
      }
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch { /* audio is optional */ }
  };
  const setMuted = (value) => {
    muted = Boolean(value);
    if (mainGain && context.state !== 'closed') mainGain.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .017);
  };
  const play = (kind) => {
    if (!touched || muted || !mainGain || !tones[kind] || context.state !== 'running') return;
    try {
      const t = context.currentTime;
      const gap = kind === 'mine' ? .105 : .08;
      if (t - (last.get(kind) ?? -1) < gap) return;
      last.set(kind, t);
      for (const [from, to, duration, wave, level, delay] of tones[kind]) {
        const osc = context.createOscillator();
        const env = context.createGain();
        const start = t + delay;
        osc.type = wave;
        osc.frequency.setValueAtTime(from, start);
        osc.frequency.exponentialRampToValueAtTime(to, start + duration);
        env.gain.setValueAtTime(.0001, start);
        env.gain.exponentialRampToValueAtTime(level, start + Math.min(.025, duration / 3));
        env.gain.exponentialRampToValueAtTime(.0001, start + duration);
        osc.connect(env);
        env.connect(mainGain);
        osc.onended = () => { osc.disconnect(); env.disconnect(); };
        osc.start(start);
        osc.stop(start + duration + .02);
      }
    } catch { /* audio is optional */ }
  };
  return { unlock, setMuted, play };
}

function createUI({ onAction = () => {} } = {}) {
  const byId = (id) => document.getElementById(id);
  const els = Object.fromEntries([
    'game-shell', 'scene', 'title-screen', 'start-label', 'title-reset', 'pause-button', 'hud', 'hud-hp', 'hud-bag', 'hud-depth',
    'hud-coins', 'hud-pulse', 'hud-goal-label', 'hud-goal', 'hp-meter', 'bag-meter', 'pulse-meter', 'goal-meter',
    'screen-mark', 'shaft-label', 'toast', 'notice', 'shop-prompt', 'touch-pad', 'keyboard-strip', 'dialog-layer',
    'dialog', 'dialog-title', 'dialog-kicker-text', 'dialog-close', 'market-bag', 'market-coins', 'inventory',
    'sell-button', 'sell-value', 'upgrades', 'company-row', 'company-button', 'company-note', 'company-price',
    'new-mine-row', 'new-mine-title', 'new-mine-note', 'new-mine-button', 'pause-sound', 'reset-button',
    'flashback-text', 'finale-earned', 'objective-line', 'objective-text', 'recall-label', 'touch-recall-label'
  ].map((id) => [id, byId(id)]));
  const shell = els['game-shell'];
  const canvas = els.scene;
  const dialog = els.dialog;
  const panels = Array.from(dialog.querySelectorAll('[data-panel]'));
  const muteButtons = Array.from(document.querySelectorAll('[data-action="toggle-mute"]'));
  const controlButtons = Array.from(document.querySelectorAll('[data-control]'));
  const edges = { jumpPressed: false, pulsePressed: false, interactPressed: false, recallPressed: false };
  const edgeNames = { jump: 'jumpPressed', pulse: 'pulsePressed', interact: 'interactPressed', recall: 'recallPressed' };
  const keys = new Map();
  const pad = new Map();
  const audio = audioRack();
  const coarse = window.matchMedia('(any-pointer: coarse)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let touch = Boolean(coarse.matches || navigator.maxTouchPoints);
  let pendingDrill = false;
  let transientAim = null;
  let pointerAim = null;
  let pointerDrag = null;
  let mode = '';
  let localMode = '';
  let current = { screen: 'title' };
  let marketKey = '';
  let wasGame = false;
  let wasMuted;
  let restoreFocus = null;
  let requestFocus = 0;

  const setText = (node, value) => {
    if (!node) return;
    const s = String(value ?? '');
    if (node.textContent !== s) node.textContent = s;
  };
  const hide = (node, value) => {
    if (node && node.hidden !== value) node.hidden = value;
  };
  const setAttr = (node, attr, value) => {
    if (node && node.getAttribute(attr) !== String(value)) node.setAttribute(attr, String(value));
  };
  const disabled = (node, value) => { if (node && node.disabled !== value) node.disabled = value; };
  const markProgress = (node, frac) => {
    const v = Math.round(CLAMP(number(frac), 0, 1) * 100);
    if (node.getAttribute('aria-valuenow') !== String(v)) {
      node.setAttribute('aria-valuenow', v);
      node.style.setProperty('--value', v + '%');
    } else if (!node.style.getPropertyValue('--value')) {
      node.style.setProperty('--value', v + '%');
    }
  };
  const gameLive = () => current.screen === 'game' && !mode && !localMode && !current.paused &&
    !current.shopOpen && !current.campaign?.flashback && !(current.campaign?.ended && !current.campaign?.endlessLevel);
  const action = (type, id) => {
    if (id === undefined) onAction({ type });
    else onAction({ type, id });
  };
  const pressed = (control) => {
    for (const v of keys.values()) if (v === control) return true;
    for (const v of pad.values()) if (v.control === control) return true;
    return false;
  };
  const enterControl = (control) => {
    if (!gameLive()) return;
    if (edgeNames[control]) edges[edgeNames[control]] = true;
    if (control === 'drill') pendingDrill = true;
  };
  const releaseCapture = (target, id) => {
    try { if (target.hasPointerCapture(id)) target.releasePointerCapture(id); } catch { /* may already be gone */ }
  };
  const clearInput = () => {
    keys.clear();
    const capturedPad = Array.from(pad);
    pad.clear();
    for (const [id, item] of capturedPad) {
      item.node.classList.remove('is-held');
      releaseCapture(item.node, id);
    }
    for (const k of Object.keys(edges)) edges[k] = false;
    pendingDrill = false;
    transientAim = null;
    pointerAim = null;
    if (pointerDrag) {
      const i = pointerDrag.id;
      pointerDrag = null;
      releaseCapture(canvas, i);
    }
  };
  const readInput = () => {
    if (!gameLive()) {
      return { move: 0, jump: false, jumpPressed: false, drill: false, aimX: null, aimY: null, aimDown: false, pulsePressed: false, interactPressed: false, recallPressed: false };
    }
    const aim = pointerDrag?.aim ?? transientAim ?? pointerAim;
    const jump = pressed('jump');
    const value = {
      move: Number(pressed('right')) - Number(pressed('left')),
      jump, drill: pressed('drill') || pointerDrag !== null || pendingDrill,
      aimX: aim?.x ?? null, aimY: aim?.y ?? null, aimDown: pressed('down'),
      ...edges
    };
    for (const k of Object.keys(edges)) edges[k] = false;
    pendingDrill = false;
    transientAim = null;
    return value;
  };
  const stagePoint = (event) => {
    const b = canvas.getBoundingClientRect();
    return {
      x: CLAMP((event.clientX - b.left) * canvas.width / (b.width || 1), 0, canvas.width - 1),
      y: CLAMP((event.clientY - b.top) * canvas.height / (b.height || 1), 0, canvas.height - 1)
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    if (!gameLive()) return;
    if (pointerDrag?.id === event.pointerId) {
      pointerDrag.aim = stagePoint(event);
      if (pendingDrill) transientAim = pointerDrag.aim;
    }
    if (event.pointerType !== 'touch') pointerAim = stagePoint(event);
  });
  canvas.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') pointerAim = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (!gameLive() || pointerDrag || event.button !== 0) return;
    if (event.pointerType === 'touch') touch = true;
    const aim = stagePoint(event);
    pointerDrag = { id: event.pointerId, aim };
    transientAim = aim;
    if (event.pointerType !== 'touch') pointerAim = aim;
    pendingDrill = true;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* not every pointer can be captured */ }
    event.preventDefault();
  });
  canvas.addEventListener('contextmenu', (event) => { if (gameLive()) event.preventDefault(); });

  for (const node of controlButtons) {
    // A held tool can act immediately, but opening a dialog on pointerdown
    // exposes its buttons to the remainder of the same touch gesture.
    if (node.dataset.control === 'interact') continue;
    node.addEventListener('pointerdown', (event) => {
      if (!gameLive() || event.button !== 0 || pad.has(event.pointerId)) return;
      if (event.pointerType === 'touch') touch = true;
      const control = node.dataset.control;
      pad.set(event.pointerId, { node, control });
      node.classList.add('is-held');
      enterControl(control);
      try { node.setPointerCapture(event.pointerId); } catch { /* may be synthetic */ }
      event.preventDefault();
    });
  }
  function endPointer(event) {
    if (pointerDrag?.id === event.pointerId) {
      pointerDrag = null;
      if (event.pointerType === 'touch') pointerAim = null;
    }
    if (!pad.has(event.pointerId)) return;
    const { node } = pad.get(event.pointerId);
    pad.delete(event.pointerId);
    if (![...pad.values()].some((item) => item.node === node)) node.classList.remove('is-held');
  }
  window.addEventListener('pointerup', endPointer, true);
  window.addEventListener('pointercancel', endPointer, true);
  window.addEventListener('lostpointercapture', endPointer, true);
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') touch = true;
    audio.unlock(event);
  }, true);
  document.addEventListener('keydown', audio.unlock, true);
  coarse.addEventListener?.('change', (event) => { touch = Boolean(event.matches || navigator.maxTouchPoints); });

  const modalFocusable = () => Array.from(dialog.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]'))
    .filter((node) => !node.closest('[hidden]'));
  const queueFocus = (node) => {
    cancelAnimationFrame(requestFocus);
    requestFocus = requestAnimationFrame(() => {
      if (node && !node.closest('[hidden], [inert]')) node.focus({ preventScroll: true });
    });
  };
  const closeView = () => {
    if (localMode) {
      localMode = '';
      setMode(viewFor(current));
    } else if (mode === 'shop') action('closeShop');
    else if (mode === 'pause') action('togglePause');
    else if (mode === 'flashback') action('dismiss-flashback');
  };
  const keyCode = (event) => {
    if (event.code) return event.code;
    if (event.key === ' ') return 'Space';
    return event.key?.length === 1 ? 'Key' + event.key.toUpperCase() : event.key;
  };
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const code = keyCode(event);
    if (mode && code === 'Tab') {
      const focusable = modalFocusable();
      const i = focusable.indexOf(document.activeElement);
      if (!focusable.length || (event.shiftKey && i <= 0) || (!event.shiftKey && (i < 0 || i === focusable.length - 1))) {
        event.preventDefault();
        const next = event.shiftKey ? focusable.at(-1) : focusable[0];
        (next || dialog).focus({ preventScroll: true });
      }
      return;
    }
    if (code === 'Escape' && (current.screen === 'game' || mode || localMode)) {
      event.preventDefault();
      if (event.repeat) return;
      if (mode || localMode) closeView();
      else action('togglePause');
      return;
    }
    if (code === 'KeyE' && mode === 'shop' && !localMode) {
      event.preventDefault();
      if (!event.repeat) action('closeShop');
      return;
    }
    const control = INPUT_KEYS[code];
    if (!gameLive() || !control || event.target?.closest?.('input, textarea, select, [contenteditable]')) return;
    if (code === 'Space' && event.target?.closest?.('button, a, summary')) return;
    event.preventDefault();
    if (event.repeat || keys.has(code)) return;
    keys.set(code, control);
    enterControl(control);
  });
  window.addEventListener('keyup', (event) => { keys.delete(keyCode(event)); });

  function viewFor(state) {
    if (localMode) return localMode;
    if (state.screen !== 'game') return '';
    if (state.campaign?.flashback) return 'flashback';
    if (state.campaign?.ended && !state.campaign.endlessLevel) return 'finale';
    if (state.shopOpen) return 'shop';
    if (state.paused) return 'pause';
    return '';
  }
  function setMode(next) {
    if (mode === next) return;
    const entering = !mode && next;
    if (entering) restoreFocus = document.activeElement;
    clearInput();
    mode = next;
    shell.inert = Boolean(next);
    hide(els['dialog-layer'], !next);
    for (const panel of panels) hide(panel, panel.dataset.panel !== next);
    if (!next) {
      if (restoreFocus && restoreFocus !== document.body && !restoreFocus.closest('[hidden], [inert]')) queueFocus(restoreFocus);
      else queueFocus(current.screen === 'game' ? canvas : byId('start-button'));
      restoreFocus = null;
      return;
    }
    dialog.dataset.view = next;
    dialog.scrollTop = 0;
    hide(els['dialog-close'], next === 'finale');
    const [kicker, title] = SCENE_LABELS[next];
    setText(els['dialog-kicker-text'], kicker);
    setText(els['dialog-title'], next === 'flashback' ? (current.campaign?.flashback?.title || title) : title);
    const primary = dialog.querySelector('[data-panel="' + next + '"] .primary:not(:disabled)');
    queueFocus(next === 'shop' || next === 'flashback' ? dialog : (primary || dialog));
  }
  function onButton(event) {
    const node = event.target.closest('button');
    if (!node || node.disabled) return;
    const next = node.dataset.local;
    if (next === 'help' || next === 'reset') {
      localMode = next;
      setMode(viewFor(current));
    } else if (next === 'close') {
      closeView();
    } else if (node.dataset.action) {
      if (node.dataset.action === 'reset') {
        localMode = '';
        clearInput();
      }
      action(node.dataset.action, node.dataset.id);
    } else if (node.dataset.control === 'interact') {
      if (gameLive()) action('interact');
    } else if (node.dataset.control && event.detail === 0) {
      enterControl(node.dataset.control);
    }
  }
  document.addEventListener('click', onButton);

  function buildInventory(items) {
    const fragment = document.createDocumentFragment();
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'Рюкзак пуст.';
      fragment.append(li);
    }
    for (const entry of items) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      const gem = document.createElement('i');
      gem.style.setProperty('--ore', ORE_COLORS[entry.id] || '#b5c9b9');
      gem.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.textContent = entry.label || 'Руда';
      name.append(gem, text);
      const count = document.createElement('strong');
      count.textContent = '×' + integer(entry.count);
      const price = document.createElement('small');
      price.textContent = ' · ' + integer(entry.price);
      price.title = integer(entry.price) + ' монет за единицу';
      count.append(price);
      li.append(name, count);
      fragment.append(li);
    }
    els.inventory.replaceChildren(fragment);
  }
  function buildUpgrades(items, coins) {
    const fragment = document.createDocumentFragment();
    const oldFocus = document.activeElement?.dataset?.action === 'buy' ? document.activeElement.dataset.id : null;
    let replacement = null;
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'Нет доступных улучшений.';
      fragment.append(li);
    }
    for (const up of items) {
      const li = document.createElement('li');
      li.className = 'upgrade';
      const copy = document.createElement('div');
      const label = document.createElement('span');
      label.className = 'upgrade-name';
      label.textContent = up.label || 'Улучшение';
      const level = document.createElement('span');
      level.className = 'upgrade-level';
      level.textContent = integer(up.level) + '/' + integer(up.max);
      label.append(level);
      const why = document.createElement('span');
      why.className = 'upgrade-desc';
      why.textContent = up.description || '';
      copy.append(label, why);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button secondary';
      button.dataset.action = 'buy';
      button.dataset.id = up.id;
      const full = number(up.level) >= number(up.max);
      const cost = natural(up.cost);
      button.textContent = full ? 'Макс.' : integer(cost) + ' ¤';
      button.disabled = full || cost > coins;
      button.setAttribute('aria-label', full ? label.textContent + ': максимум' : 'Купить: ' + (up.label || 'улучшение') + ', ' + integer(cost) + ' монет');
      if (oldFocus === button.dataset.id && !button.disabled) replacement = button;
      li.append(copy, button);
      fragment.append(li);
    }
    els.upgrades.replaceChildren(fragment);
    if (oldFocus) queueFocus(replacement || dialog);
  }
  function updateShop(state, c, bag, cap, coins, goal, endless) {
    const inventory = Array.isArray(c.inventory) ? c.inventory : [];
    const upgrades = Array.isArray(c.upgrades) ? c.upgrades : [];
    const own = Boolean(c.ended);
    const canBuyCompany = !own && bag === 0 && (state.canBuyCompany ?? c.canBuyCompany ?? (coins >= goal && goal > 0));
    const canNextMine = (state.canNextMine ?? c.canNextMine ?? (bag === 0)) && bag === 0;
    const key = JSON.stringify([bag, cap, coins, goal, own, endless, canBuyCompany, canNextMine, c.mineNumber, c.mineDescription, inventory, upgrades]);
    if (marketKey === key) return;
    marketKey = key;
    setText(els['market-bag'], integer(bag) + ' / ' + integer(cap));
    setText(els['market-coins'], integer(coins) + ' ¤');
    buildInventory(inventory);
    buildUpgrades(upgrades, coins);
    const sale = inventory.reduce((value, entry) => value + natural(entry.count) * natural(entry.price), 0);
    setText(els['sell-value'], sale > 0 ? '+' + integer(sale) + ' ¤' : '');
    disabled(els['sell-button'], sale <= 0);
    hide(els['company-row'], own || goal <= 0);
    disabled(els['company-button'], !canBuyCompany);
    setText(els['company-price'], integer(goal) + ' ¤');
    setText(els['company-note'], bag > 0 ? 'Сначала продай груз.' :
      (coins < goal ? 'До выкупа не хватает ' + integer(goal - coins) + ' ¤.' : 'Монет хватает. После выкупа архив откроется.'));
    const nextLabel = endless ? 'Шахта ' + integer(endless + 1) : 'Новая шахта';
    setText(els['new-mine-title'], nextLabel);
    setText(els['new-mine-note'], bag > 0 ? 'Сначала освободи рюкзак.' : 'Порода и залы обновятся, накопления останутся.');
    disabled(els['new-mine-button'], !canNextMine);
  }

  function update(state) {
    current = state || { screen: 'title' };
    const game = current.screen === 'game';
    const c = current.campaign || {};
    const bag = natural(c.bagUsed);
    const cap = natural(c.bagCapacity);
    const coins = natural(c.coins);
    const goal = natural(c.goal);
    const endless = natural(c.endlessLevel);
    if (shell.dataset.screen !== (game ? 'game' : 'title')) shell.dataset.screen = game ? 'game' : 'title';
    shell.classList.toggle('touch-ui', touch);
    hide(els['title-screen'], game);
    hide(els.hud, !game);
    hide(els['pause-button'], !game);
    hide(els['touch-pad'], !game || !touch);
    hide(els['keyboard-strip'], !game || touch);
    hide(els['screen-mark'], !game);
    setText(els['start-label'], current.hasSave ? 'Продолжить' : 'Спуститься');
    const showReset = Boolean(current.canReset ?? current.hasSave);
    hide(els['reset-button'], !showReset);
    hide(els['title-reset'], !showReset);
    if (!game && wasGame) clearInput();
    if (game && !wasGame && !viewFor(current)) queueFocus(canvas);
    wasGame = game;
    const muted = Boolean(current.muted);
    if (muted !== wasMuted) {
      shell.dataset.muted = String(muted);
      audio.setMuted(muted);
      for (const button of muteButtons) setAttr(button, 'aria-pressed', muted);
      const muteLabel = muted ? 'Включить звук' : 'Выключить звук';
      if (muteButtons[0]) {
        setAttr(muteButtons[0], 'aria-label', muteLabel);
        setAttr(muteButtons[0], 'title', muteLabel);
      }
      setText(els['pause-sound'], muted ? 'Звук выключен' : 'Звук включён');
      wasMuted = muted;
    }

    if (game) {
      const maxHp = Math.max(1, natural(current.player?.maxHp ?? 100));
      const hp = natural(current.player?.hp ?? maxHp);
      const remaining = Math.max(0, number(current.pulseRemaining));
      const duration = Math.max(.1, number(current.pulseDuration, 1));
      const recall = Math.max(0, number(current.recallRemaining));
      const pulseLocked = c.upgrades?.find((entry) => entry.id === 'pulse')?.level === 0;
      setText(els['hud-hp'], integer(hp) + ' / ' + integer(maxHp));
      markProgress(els['hp-meter'], hp / maxHp);
      els['hp-meter'].parentElement.classList.toggle('danger', hp / maxHp <= .25);
      setText(els['hud-bag'], integer(bag) + ' / ' + integer(cap));
      markProgress(els['bag-meter'], cap > 0 ? bag / cap : 0);
      els['bag-meter'].parentElement.classList.toggle('full', cap > 0 && bag >= cap);
      setText(els['hud-depth'], integer(current.depth) + ' м');
      setText(els['hud-coins'], integer(coins));
      setText(els['hud-pulse'], pulseLocked ? 'Не куплен' : (remaining > .1 ? Math.ceil(remaining) + ' с' : 'Готов'));
      markProgress(els['pulse-meter'], pulseLocked ? 0 : 1 - remaining / duration);
      setText(els['hud-goal-label'], endless ? 'Спуск' : 'Выкуп');
      setText(els['hud-goal'], endless ? '№ ' + integer(endless) : (c.ended ? 'Готово' : integer(coins) + ' / ' + integer(goal)));
      markProgress(els['goal-meter'], c.ended ? 1 : (goal > 0 ? coins / goal : 0));
      setText(els['shaft-label'], 'ШТРЕК ' + String(Math.max(1, natural(c.mineNumber || endless || 1))).padStart(2, '0'));
      setText(els['recall-label'], recall > .1 ? 'маяк · ' + Math.ceil(recall) + ' с' : 'маяк');
      setText(els['touch-recall-label'], recall > .1 ? Math.ceil(recall) + ' с' : 'Маяк');
      const goalDescription = typeof c.objective === 'string' ? c.objective : '';
      hide(els['objective-line'], !goalDescription);
      setText(els['objective-text'], goalDescription);
    } else {
      hide(els['objective-line'], true);
    }

    let toast = current.toast;
    if (toast && typeof toast === 'object') toast = toast.text || toast.message;
    hide(els.toast, !game || !toast);
    setText(els.toast, typeof toast === 'string' ? toast : '');
    const notice = typeof current.notice === 'string' ? current.notice : '';
    hide(els.notice, !game || !notice);
    setText(els.notice, notice);

    const view = viewFor(current);
    if (view === 'shop') updateShop(current, c, bag, cap, coins, goal, endless);
    if (view === 'flashback') setText(els['flashback-text'], c.flashback.text || '');
    if (view === 'finale') {
      setText(els['finale-earned'], integer(c.totalEarned) + ' ¤');
      disabled(dialog.querySelector('[data-action="start-endless"]'), c.canStartEndless === false);
    }
    setMode(view);
    if (view === 'flashback') setText(els['dialog-title'], c.flashback.title || SCENE_LABELS.flashback[1]);
    hide(els['shop-prompt'], !game || !current.nearShop || Boolean(view));
  }

  const drawOverlay = (ctx) => {
    if (!gameLive()) return;
    const aim = pointerDrag?.aim || pointerAim;
    if (!aim) return;
    const x = Math.round(aim.x);
    const y = Math.round(aim.y);
    const active = Boolean(pointerDrag || pressed('drill'));
    const w = active ? 4 : 3;
    ctx.save();
    ctx.fillStyle = active ? '#ffd290eb' : '#f2dbc7ad';
    ctx.fillRect(x - w, y, 2, 1);
    ctx.fillRect(x + w - 1, y, 2, 1);
    ctx.fillRect(x, y - w, 1, 2);
    ctx.fillRect(x, y + w - 1, 1, 2);
    ctx.restore();
  };
  return {
    canvas,
    readInput,
    clearInput,
    isLocalModalOpen: () => Boolean(localMode),
    prefersReducedMotion: () => reduce.matches,
    drawBackdrop: (ctx, camera, world, frame, state) => renderBackdrop(ctx, camera, world, frame, state, reduce.matches),
    drawSprite: (ctx, entity, x, y, tick) => renderSprite(ctx, entity, x, y, tick, reduce.matches),
    drawOverlay,
    update,
    sound: audio.play
  };
}

return { createUI };
})();
modules.main = (() => {
const { World, HARDNESS, MATERIAL_NAME } = modules.world;
const { Engine } = modules.engine;
const { Campaign } = modules.campaign;
const { createUI } = modules.ui;

const SAVE_KEY = 'pepelny-shtrek:v1';
const STEP = 1 / 60;
const MAX_STEPS = 5;
const RECALL_DELAYS = [2.8, 1.4, 0.7, 0.4];
const SHOP_ACTIONS = new Set(['sell-all', 'buy', 'buy-company', 'next-mine']);
const EDGE_KEYS = ['jumpPressed', 'pulsePressed'];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const numeric = v => typeof v === 'number' && Number.isFinite(v);
const randomSeed = () => {
  try { return (crypto.getRandomValues(new Uint32Array(1))[0] || 1) >>> 0; }
  catch { return (Math.floor(Math.random() * 0x100000000) || 1) >>> 0; }
};
const nextSeed = (seed, shaft) => {
  let n = (seed ^ Math.imul(shaft + 1, 0x9e3779b9)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return ((n ^ (n >>> 16)) || 1) >>> 0;
};

function readSave() {
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!save || save.version !== 1 || !save.campaign || !Number.isInteger(save.seed)) return null;
    return save;
  } catch { return null; }
}

function boot() {
  const saved = readSave();
  let campaign = new Campaign(saved?.campaign ?? null);
  let seed = (saved?.seed ?? randomSeed()) >>> 0;
  let shaft = Math.max(0, Number.isSafeInteger(saved?.shaft) ? saved.shaft : 0);
  let view = campaign.getView();
  let stats = campaign.getStats();
  let world;
  let engine;
  let screen = 'title';
  let paused = false;
  let shopOpen = false;
  let hasSave = !!saved;
  let muted = saved?.muted === true;
  let storageFailed = false;
  let toast = '';
  let toastUntil = 0;
  let saveTimer = 0;
  let recallRemaining = 0;
  let recallDuration = 0;
  let lastDepth = 0;
  let lastDrillHint = -120;
  let pointer = {};
  let queuedDrill = null;
  let visualFrame = 0;
  let simTick = 0;
  let accum = 0;
  let lastNow = 0;
  let lastHud = -1000;
  let hudDirty = true;
  let sceneError = false;
  let camX = 0, camY = 0;
  const edges = { jumpPressed: false, pulsePressed: false };

  const ui = createUI({ onAction });
  const canvas = ui.canvas;
  if (!canvas || typeof canvas.getContext !== 'function') throw Error('Canvas unavailable');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw Error('2D context unavailable');
  ctx.imageSmoothingEnabled = false;
  const camera = { x: 0, y: 0, w: canvas.width, h: canvas.height };
  const portrait = window.matchMedia('(max-width: 600px) and (orientation: portrait)');

  function adaptStage() {
    const width = portrait.matches ? 224 : 384;
    if (camera.w !== width || camera.h !== 216) {
      canvas.width = camera.w = width;
      canvas.height = camera.h = 216;
      ctx.imageSmoothingEnabled = false;
      if (engine) followCamera(true);
      hudDirty = true;
    }
  }

  adaptStage();
  if (typeof portrait.addEventListener === 'function') portrait.addEventListener('change', adaptStage);
  else portrait.addListener?.(adaptStage);

  function sound(name) {
    if (!muted) {
      try { ui.sound?.(name); } catch {}
    }
  }

  function notify(message, seconds = 3.2) {
    if (!message) return;
    toast = message;
    toastUntil = performance.now() + seconds * 1000;
    hudDirty = true;
  }

  function refresh() {
    const old = view?.flashback?.id;
    stats = campaign.getStats();
    view = campaign.getView();
    hudDirty = true;
    if (view.flashback?.id && old !== view.flashback.id && screen === 'game') {
      clearInput();
      sound('story');
    }
  }

  function clearInput() {
    for (const key of EDGE_KEYS) edges[key] = false;
    ui.clearInput?.();
    queuedDrill = null;
    accum = 0;
  }

  function saveNow() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = 0;
    if (screen !== 'game') return;
    try {
      const mined = world.serializeMined?.();
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 1, seed, shaft, muted,
        campaign: campaign.serialize(),
        ...(mined?.length ? { mined } : {}),
      }));
      hasSave = true;
      storageFailed = false;
    } catch {
      if (!storageFailed) notify('Не удалось сохранить прогресс в этом браузере.', 5);
      storageFailed = true;
    }
  }

  function scheduleSave() {
    if (!saveTimer && screen === 'game') saveTimer = setTimeout(saveNow, 350);
  }

  function followCamera(snap = false, dt = STEP) {
    const p = engine.player;
    const targetX = clamp(p.x + p.w / 2 - camera.w * 0.5, 0, Math.max(0, world.width - camera.w));
    const targetY = clamp(p.y + p.h / 2 - camera.h * 0.47, 0, Math.max(0, world.height - camera.h));
    const blend = snap ? 1 : 1 - Math.exp(-12 * dt);
    camX += (targetX - camX) * blend;
    camY += (targetY - camY) * blend;
    camera.x = Math.round(camX);
    camera.y = Math.round(camY);
  }

  function makeWorld(edits) {
    world = new World(seed, { level: view.endlessLevel || 0 });
    if (Array.isArray(edits)) world.restoreMined?.(edits);
    engine = new Engine(world);
    engine.respawn(stats);
    recallRemaining = recallDuration = lastDepth = 0;
    simTick = 0;
    lastDrillHint = -120;
    followCamera(true);
    hudDirty = true;
  }

  function nearShop() {
    const { x, y, w, h } = engine.player;
    return Math.abs(x + w * 0.5 - world.shop.x) <= 25 &&
           Math.abs(y + h * 0.5 - world.shop.y) <= 12;
  }

  function depth() {
    const p = engine.player;
    return Math.max(0, Math.floor(p.y + p.h - (world.surfaceY ?? world.spawn.y + p.h)));
  }

  function finale() {
    return view.ended && !view.endlessLevel;
  }

  function frozen() {
    return screen !== 'game' || paused || shopOpen || !!view.flashback || finale() || !!ui.isLocalModalOpen?.();
  }

  function interact() {
    if (screen !== 'game' || paused || view.flashback || finale()) return;
    if (shopOpen) {
      shopOpen = false;
      clearInput();
      hudDirty = true;
      return;
    }
    if (!nearShop()) {
      notify('Мастерская у подъёмника на поверхности. R — маяк.');
      return;
    }
    shopOpen = true;
    clearInput();
    engine.player.maxHp = stats.maxHp;
    engine.player.hp = stats.maxHp;
    sound('start');
    hudDirty = true;
    scheduleSave();
  }

  function recall() {
    if (frozen() || recallRemaining > 0) return;
    if (nearShop()) {
      notify('Ты уже у мастерской. E — открыть.');
      return;
    }
    const level = clamp(Math.floor(stats.recallLevel || 0), 0, RECALL_DELAYS.length - 1);
    recallRemaining = recallDuration = RECALL_DELAYS[level];
    notify('Маяк вытягивает тебя к подъёмнику…', recallDuration);
    sound('pulse');
  }

  function finishRecall() {
    recallRemaining = 0;
    if (typeof engine.recall === 'function') engine.recall(stats);
    else {
      const health = engine.player.hp;
      engine.respawn(stats);
      engine.player.hp = health;
    }
    followCamera(true);
    sound('teleport');
    notify('Груз цел. E — продать его в мастерской.');
    scheduleSave();
  }

  function onAction(action) {
    const { type, id } = typeof action === 'string' ? { type: action } : action ?? {};
    if (type === 'start') {
      if (screen !== 'title') return;
      screen = 'game';
      clearInput();
      sound('start');
      if (!view.flashback && !finale()) notify('Копай вправо от мастерской. E — открыть магазин.');
      saveNow();
      hudDirty = true;
      return;
    }
    if (type === 'toggle-mute') {
      muted = !muted;
      if (!muted) sound('start');
      hudDirty = true;
      scheduleSave();
      return;
    }
    if (type === 'reset') {
      if (!paused && screen !== 'title') return;
      screen = 'title';
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = 0;
      try { localStorage.removeItem(SAVE_KEY); } catch {}
      seed = randomSeed();
      shaft = 0;
      hasSave = paused = shopOpen = false;
      toast = '';
      campaign = new Campaign();
      refresh();
      clearInput();
      makeWorld();
      return;
    }
    if (screen !== 'game') return;
    if (type === 'togglePause') {
      if (view.flashback || finale()) return;
      if (shopOpen) shopOpen = false;
      else paused = !paused;
      clearInput();
      hudDirty = true;
      if (paused) scheduleSave();
      return;
    }
    if (type === 'interact') { interact(); return; }
    if (type === 'recall') { recall(); return; }
    if (type === 'closeShop') {
      shopOpen = false;
      clearInput();
      hudDirty = true;
      return;
    }
    if (SHOP_ACTIONS.has(type)) {
      if (!shopOpen || !nearShop() || !!view.flashback || finale()) return;
    } else if (type === 'dismiss-flashback') {
      if (!view.flashback) return;
    } else if (type === 'start-endless') {
      if (!finale() || view.flashback) return;
    } else return;

    const outcome = campaign.action(type, id);
    refresh();
    if (!outcome) return;
    if (outcome.message) notify(outcome.message);
    if (outcome.ok) {
      if (type === 'sell-all') sound('sell');
      if (type === 'buy' || type === 'buy-company') sound('buy');
      if (type === 'buy') {
        engine.player.maxHp = stats.maxHp;
        engine.player.hp = stats.maxHp;
      }
      if (type === 'buy-company') shopOpen = false;
      if (outcome.advanceWorld) {
        shaft++;
        seed = nextSeed(seed, shaft);
        shopOpen = paused = false;
        makeWorld();
        sound('teleport');
      }
      clearInput();
      saveNow();
    }
  }

  function handleEvent(event) {
    if (!event?.type) return;
    if (event.type === 'pulse' || event.type === 'damage') {
      sound(event.type);
      return;
    }
    const outcome = campaign.handle(event);
    refresh();
    if (outcome?.message) notify(outcome.message);
    if (event.type === 'resource' && outcome?.ok !== false) sound('mine');
    if (event.type === 'room' && !outcome?.message) {
      const room = world.rooms.find(item => item.id === event.id);
      if (room?.name) notify('Открыто: ' + room.name, 2.6);
    }
    if (event.type === 'death') {
      recallRemaining = 0;
      engine.respawn(stats);
      followCamera(true);
      clearInput();
      sound('death');
      if (!outcome?.message) notify('Тебя подняли на поверхность.');
      saveNow();
    } else if (outcome?.autosave || event.type === 'resource' || event.type === 'room') {
      scheduleSave();
    }
  }

  function step(input) {
    simTick++;
    const eventInput = {
      ...input,
      jumpPressed: edges.jumpPressed,
      pulsePressed: edges.pulsePressed,
      aimX: numeric(input.aimX) ? input.aimX + camera.x : null,
      aimY: numeric(input.aimY) ? input.aimY + camera.y : null,
    };
    for (const key of EDGE_KEYS) edges[key] = false;
    if (eventInput.pulsePressed && !stats.pulseLevel) notify('Импульс можно купить в мастерской.');
    const events = engine.step(STEP, eventInput, { ...stats, bagFree: Math.max(0, view.bagCapacity - view.bagUsed) }) ?? [];
    for (const event of events) handleEvent(event);
    const target = engine.drillTarget;
    if (eventInput.drill && target?.blocked && simTick - lastDrillHint >= 120 && !frozen()) {
      const hardness = HARDNESS[target.material];
      const label = MATERIAL_NAME[target.material] ?? 'Порода';
      const hint = target.reason === 'bag' ? 'Рюкзак полон. R — вернуться с рудой.'
        : hardness > stats.drillPower && Number.isFinite(hardness)
          ? label + ': нужен бур с мощностью ' + hardness + '.'
          : hardness === Infinity ? 'Граница шахты. Здесь бур не пройдёт.' : '';
      if (hint) { lastDrillHint = simTick; notify(hint, 2.6); }
    }

    const currentDepth = depth();
    if (currentDepth >= lastDepth + 8) {
      lastDepth = Math.floor(currentDepth / 8) * 8;
      handleEvent({ type: 'depth', depth: currentDepth });
    }

    if (recallRemaining > 0) {
      recallRemaining = Math.max(0, recallRemaining - STEP);
      if (recallRemaining <= 0) finishRecall();
    }
    // Liquids and loose material move at 30 Hz; collisions and controls run at 60 Hz.
    if (simTick % 2 === 0) world.step({ x: camera.x - 14, y: camera.y - 14, w: camera.w + 28, h: camera.h + 28 });
    if (simTick % 180 === 0) scheduleSave();
  }

  function state(now) {
    return {
      screen, paused, shopOpen, nearShop: nearShop(), player: engine.player,
      campaign: view, depth: depth(), toast: now < toastUntil ? toast : '',
      frame: visualFrame, hasSave, muted, seed, shaft,
      canNextMine: view.canNextMine !== false && view.bagUsed === 0,
      pulseRemaining: engine.pulseRemaining ?? 0, pulseDuration: engine.pulseDuration ?? stats.pulseCooldown,
      recallRemaining, recallDuration,
      aimScreenX: pointer.aimX ?? null, aimScreenY: pointer.aimY ?? null,
      notice: storageFailed ? 'Прогресс не сохраняется в этом браузере.' : '',
    };
  }

  function render(now, dt) {
    followCamera(false, dt);
    const data = state(now);
    ctx.fillStyle = '#161221';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ui.drawBackdrop?.(ctx, camera, world, visualFrame, data);
    world.draw(ctx, camera);
    engine.draw(ctx, camera, ui.drawSprite, { reducedMotion: ui.prefersReducedMotion?.() === true });
    ui.drawOverlay?.(ctx, data, camera);
    if (hudDirty || now - lastHud >= 70) {
      ui.update(data);
      lastHud = now;
      hudDirty = false;
    }
  }

  function frame(now) {
    if (sceneError) return;
    try {
      const dt = lastNow ? Math.min(0.12, Math.max(0, (now - lastNow) / 1000)) : STEP;
      lastNow = now;
      visualFrame = Math.floor(now * 0.06);
      const input = ui.readInput?.() ?? {};
      pointer = input;
      if (input.interactPressed) interact();
      if (input.recallPressed) recall();
      if (frozen()) {
        accum = 0;
        queuedDrill = null;
        for (const key of EDGE_KEYS) edges[key] = false;
      } else {
        if (input.drill) queuedDrill = { drill: true, aimX: input.aimX, aimY: input.aimY, aimDown: input.aimDown };
        for (const key of EDGE_KEYS) if (input[key]) edges[key] = true;
        accum = Math.min(accum + dt, STEP * MAX_STEPS);
        let remaining = MAX_STEPS;
        while (accum >= STEP - 0.000001 && remaining-- > 0 && !frozen()) {
          accum = Math.max(0, accum - STEP);
          const stepInput = !input.drill && queuedDrill ? { ...input, ...queuedDrill } : input;
          queuedDrill = null;
          step(stepInput);
        }
      }
      render(now, dt);
      requestAnimationFrame(frame);
    } catch (error) {
      sceneError = true;
      showError(error);
    }
  }

  makeWorld(saved?.mined);
  window.addEventListener('pagehide', saveNow);
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearInput();
      if (screen === 'game' && !frozen()) { paused = true; hudDirty = true; }
      saveNow();
    }
  });
  requestAnimationFrame(frame);
}

function showError(error) {
  console.error(error);
  const panel = document.createElement('section');
  panel.setAttribute('role', 'alert');
  panel.id = 'game-startup-error';
  panel.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;align-content:center;justify-items:center;gap:14px;padding:24px;background:#171224;color:#fff6df;text-align:center;font:16px system-ui';
  const title = document.createElement('strong');
  title.textContent = 'Шахту не удалось открыть.';
  const message = document.createElement('span');
  message.textContent = 'Обнови страницу в браузере. Сохранение не удалено.';
  const button = document.createElement('button');
  button.textContent = 'Обновить страницу';
  button.addEventListener('click', () => location.reload(), { once: true });
  panel.append(title, message, button);
  document.body.append(panel);
}

try { boot(); } catch (error) { showError(error); }

return {  };
})();
})();
