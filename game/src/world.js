// EMBER ISLE — the volcanic island: terrain tiles, resource nodes, built
// structures, the day-night clock and drifting volcanic ash. No drawing here,
// only the state the renderer paints and the rules the player lives by.
import {
  DAY_SECONDS, DAYLIGHT_SECONDS, TILE, WORLD_COLS, WORLD_ROWS, WORLD_W, WORLD_H,
} from './config.js';
import { hashShade } from './random.js';

export const TILE_SEA = 0;
export const TILE_SAND = 1;
export const TILE_GRASS = 2;
export const TILE_FOREST = 3;
export const TILE_ROCK = 4;
export const TILE_MOUNTAIN = 5;
export const TILE_LAVA = 6;

export const EVENT_NIGHTFALL = 1;
export const EVENT_DAWN = 2;
export const EVENT_NEW_DAY = 4;

const VOLCANO_CX = WORLD_COLS / 2;
const VOLCANO_CY = WORLD_ROWS / 2;

function tileKindAt(rng, col, row) {
  const nx = (col - VOLCANO_CX) / (WORLD_COLS / 2);
  const ny = (row - VOLCANO_CY) / (WORLD_ROWS / 2);
  const r = Math.sqrt(nx * nx + ny * ny);
  const wobble = (hashShade(col, row) - 0.5) * 0.12;
  const d = r + wobble;
  if (d > 1.0) return TILE_SEA;
  if (d > 0.9) return TILE_SAND;
  if (d < 0.075) return TILE_LAVA;
  if (d < 0.17) return TILE_MOUNTAIN;
  if (d < 0.3 && hashShade(col + 40, row + 7) > 0.45) return TILE_ROCK;
  if (hashShade(col + 11, row + 23) > 0.62) return TILE_FOREST;
  return TILE_GRASS;
}

function scatterNodes(rng, world) {
  const nodes = [];
  function farFromVolcano(x, y) {
    const dx = x - WORLD_W / 2;
    const dy = y - WORLD_H / 2;
    return Math.sqrt(dx * dx + dy * dy) > 150;
  }
  function tryPlace(kind, count, tileKinds, hp) {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const col = rng.int(2, WORLD_COLS - 3);
      const row = rng.int(2, WORLD_ROWS - 3);
      const tile = world.tiles[row * WORLD_COLS + col];
      if (!tileKinds.includes(tile)) continue;
      const x = col * TILE + TILE / 2 + rng.range(-8, 8);
      const y = row * TILE + TILE / 2 + rng.range(-8, 8);
      if (!farFromVolcano(x, y)) continue;
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 56)) continue;
      nodes.push({ kind, x, y, hp, maxHp: hp, sway: rng.range(0, Math.PI * 2) });
      placed += 1;
    }
  }
  tryPlace('tree', 42, [TILE_GRASS, TILE_FOREST], 3);
  tryPlace('rock', 18, [TILE_GRASS, TILE_ROCK], 3);
  tryPlace('berry', 15, [TILE_GRASS, TILE_FOREST], 1);
  return nodes;
}

export function createWorld(rng) {
  const world = {
    tiles: new Uint8Array(WORLD_COLS * WORLD_ROWS),
    nodes: [],
    structures: [],
    day: 1,
    time: 8,
    ash: [],
    ashTimer: 0,
    wasNight: false,
  };

  function generate() {
    for (let row = 0; row < WORLD_ROWS; row += 1) {
      for (let col = 0; col < WORLD_COLS; col += 1) {
        world.tiles[row * WORLD_COLS + col] = tileKindAt(rng, col, row);
      }
    }
    // Replace in place: the object handed out keeps pointing at these arrays.
    world.nodes.splice(0, world.nodes.length, ...scatterNodes(rng, world));
    world.structures.length = 0;
    world.day = 1;
    world.time = 8;
    world.ash = [];
    world.wasNight = false;
  }

  function reset() {
    generate();
  }

  /** Tile kind under a pixel position; sea outside the island. */
  function tileAt(px, py) {
    const col = Math.floor(px / TILE);
    const row = Math.floor(py / TILE);
    if (col < 0 || row < 0 || col >= WORLD_COLS || row >= WORLD_ROWS) return TILE_SEA;
    return world.tiles[row * WORLD_COLS + col];
  }

  function isSolidTile(px, py) {
    const tile = tileAt(px, py);
    return tile === TILE_SEA || tile === TILE_MOUNTAIN || tile === TILE_LAVA;
  }

  /** 0 = deep night, 1 = full day, smooth through dawn and dusk. */
  function daylight() {
    const t = world.time;
    if (t < 4) return 0;
    if (t < 10) return (t - 4) / 6;
    if (t < DAYLIGHT_SECONDS - 6) return 1;
    if (t < DAYLIGHT_SECONDS) return 1 - (t - (DAYLIGHT_SECONDS - 6)) / 6;
    if (t < DAYLIGHT_SECONDS + 4) return 0;
    return 0;
  }

  function isNight() {
    return world.time >= DAYLIGHT_SECONDS;
  }

  /** Clock text for the HUD: the day starts at 06:00. */
  function clockText() {
    const hours = (6 + (world.time / DAY_SECONDS) * 24) % 24;
    const h = Math.floor(hours);
    const m = Math.floor((hours - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function nearestStructure(x, y, kind, radius) {
    let best = null;
    let bestDist = radius;
    for (const s of world.structures) {
      if (kind && s.kind !== kind) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  function warmNear(x, y) {
    return nearestStructure(x, y, 'campfire', 170) !== null;
  }

  function shelterNear(x, y) {
    return nearestStructure(x, y, 'shelter', 190) !== null;
  }

  function spawnAsh(dt) {
    world.ashTimer -= dt;
    if (world.ashTimer <= 0) {
      world.ashTimer = 0.12;
      world.ash.push({
        x: WORLD_W / 2 + rng.range(-70, 70),
        y: WORLD_H / 2 - 40 + rng.range(-20, 20),
        vx: rng.range(-14, 26),
        vy: rng.range(12, 34),
        size: rng.range(1.5, 3.5),
        life: rng.range(4, 8),
      });
      if (world.ash.length > 90) world.ash.shift();
    }
    for (let i = world.ash.length - 1; i >= 0; i -= 1) {
      const a = world.ash[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.life -= dt;
      if (a.life <= 0) world.ash.splice(i, 1);
    }
  }

  /**
   * Advance the clock one step. Returns EVENT_* flags: nightfall when the sun
   * sets, dawn when it rises, new-day when the day counter rolls over.
   */
  function advanceTime(dt) {
    let events = 0;
    const beforeNight = isNight();
    world.time += dt;
    if (world.time >= DAY_SECONDS) {
      world.time -= DAY_SECONDS;
      world.day += 1;
      events |= EVENT_NEW_DAY;
      // Berry bushes fruit again with the morning.
      for (const node of world.nodes) {
        if (node.kind === 'berry' && node.hp <= 0) {
          node.hp = node.maxHp;
        }
      }
    }
    const nowNight = isNight();
    if (!beforeNight && nowNight) events |= EVENT_NIGHTFALL;
    if (beforeNight && !nowNight) events |= EVENT_DAWN;
    spawnAsh(dt);
    return events;
  }

  generate();
  // Hand out the one world object itself (methods attached), never a copy:
  // generate() replaces the node list in place and reset() must be visible.
  return Object.assign(world, {
    reset,
    tileAt,
    isSolidTile,
    daylight,
    isNight,
    clockText,
    nearestStructure,
    warmNear,
    shelterNear,
    advanceTime,
  });
}
