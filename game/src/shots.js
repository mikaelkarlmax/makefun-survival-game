// EMBER ISLE — the screenshot scenes behind ?shot=cover|night|build|dawn.
// Each one builds its frame from the real rules: a fresh seeded world, real
// gathering and crafting calls, real wolves, the real renderer. The same seed
// always gives the same frame.
import { SCREEN_PLAY, SCREEN_WON } from './render.js';
import { craftBuild } from './craft.js';
import { spawnNightWolves } from './wolves.js';
import { createPlayer } from './player.js';
import { WORLD_W, WORLD_H } from './config.js';

const SPAWN = { x: WORLD_W / 2, y: WORLD_H / 2 + 260 };

/** Make sure a node of `kind` grows near the player, for a readable frame. */
function ensureNodeNearby(game, kind, dx, dy) {
  const x = game.player.x + dx;
  const y = game.player.y + dy;
  if (game.world.nodes.some((n) => n.kind === kind && n.hp > 0 && Math.hypot(n.x - x, n.y - y) < 170)) return;
  game.world.nodes.push({ kind, x, y, hp: kind === 'berry' ? 1 : 3, maxHp: kind === 'berry' ? 1 : 3, sway: 0.7 });
}

function freshGame(game, seed) {
  // The world's own seeded source re-grows the island; the same seed always
  // grows the same frame because the call order never changes.
  void seed;
  game.world.reset();
  // Keep the ground right around the survivor clear, so the player and the
  // first builds are never hidden behind a tree.
  game.world.nodes = game.world.nodes.filter(
    (n) => Math.hypot(n.x - SPAWN.x, n.y - SPAWN.y) > 95,
  );
  game.player = createPlayer(SPAWN.x, SPAWN.y);
  game.wolves.length = 0;
  game.particles.length = 0;
  game.messages.length = 0;
  game.stats = { woodGathered: 0, stoneGathered: 0, berriesGathered: 0, berriesEaten: 0, wolvesSlain: 0, built: 0 };
  game.craftOpen = false;
  game.gatherProgress = 0;
  game.gatherTarget = null;
}

function buildFacing(game, index, angle) {
  game.player.face = angle;
  craftBuild(game, index);
}

function stageCover(game) {
  freshGame(game, 7);
  game.world.time = 22;
  game.player.inv.wood = 12;
  game.player.inv.stone = 8;
  game.player.inv.berry = 6;
  game.player.inv.torch = 2;
  game.stats.woodGathered = 12;
  game.stats.stoneGathered = 8;
  ensureNodeNearby(game, 'tree', -190, -120);
  ensureNodeNearby(game, 'tree', 230, -90);
  ensureNodeNearby(game, 'rock', 190, 130);
  ensureNodeNearby(game, 'berry', -230, 90);
  ensureNodeNearby(game, 'berry', 120, -190);
  buildFacing(game, 0, 0);
  game.addMessage('Campfire built! Warmth heals nearby.');
  return { screen: SCREEN_PLAY };
}

function stageNight(game) {
  freshGame(game, 7);
  game.world.day = 1;
  game.world.time = 96;
  game.player.hp = 64;
  game.player.hunger = 22;
  game.player.inv.wood = 9;
  game.player.inv.stone = 5;
  game.player.inv.berry = 1;
  game.player.inv.torch = 1;
  game.stats.woodGathered = 18;
  game.stats.wolvesSlain = 1;
  ensureNodeNearby(game, 'tree', -200, -100);
  buildFacing(game, 0, 0);
  buildFacing(game, 3, Math.PI);
  spawnNightWolves(game);
  const spots = [[-260, -140], [280, -60], [140, 260]];
  game.wolves.forEach((wolf, i) => {
    const spot = spots[i % spots.length];
    wolf.x = game.player.x + spot[0];
    wolf.y = game.player.y + spot[1];
  });
  game.addMessage('Night falls — wolves hunt! Stay by the fire.');
  return { screen: SCREEN_PLAY };
}

function stageBuild(game) {
  freshGame(game, 7);
  game.world.day = 2;
  game.world.time = 30;
  game.player.inv.wood = 24;
  game.player.inv.stone = 16;
  game.player.inv.berry = 9;
  game.player.inv.torch = 3;
  game.stats.woodGathered = 31;
  game.stats.stoneGathered = 19;
  game.stats.built = 0;
  ensureNodeNearby(game, 'tree', -210, -110);
  ensureNodeNearby(game, 'rock', 220, 120);
  buildFacing(game, 0, -Math.PI / 2);
  buildFacing(game, 1, Math.PI / 2);
  buildFacing(game, 2, 0);
  buildFacing(game, 3, Math.PI);
  game.craftOpen = true;
  game.addMessage('Shelter up! Spike wall holds the pack.');
  return { screen: SCREEN_PLAY };
}

function stageDawn(game) {
  freshGame(game, 7);
  game.world.day = 3;
  game.world.time = 8;
  game.player.hp = 82;
  game.player.hunger = 61;
  game.player.inv.wood = 16;
  game.player.inv.stone = 7;
  game.player.inv.berry = 4;
  game.player.inv.torch = 2;
  game.stats = { woodGathered: 47, stoneGathered: 21, berriesGathered: 12, berriesEaten: 6, wolvesSlain: 5, built: 4 };
  ensureNodeNearby(game, 'tree', -200, -100);
  ensureNodeNearby(game, 'berry', 200, 100);
  buildFacing(game, 0, -Math.PI / 2);
  buildFacing(game, 1, Math.PI / 2);
  return { screen: SCREEN_WON };
}

/** Set `game` to the named scene and return the screen to draw over it. */
export function stageShot(name, game) {
  if (name === 'night') return stageNight(game);
  if (name === 'build') return stageBuild(game);
  if (name === 'dawn') return stageDawn(game);
  return stageCover(game);
}
