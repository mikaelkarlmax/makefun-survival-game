// EMBER ISLE — the wolves. They come with the dark, hunt the survivor by
// scent, chew through spike walls in their way, and scatter at dawn. The
// spear answers them: three hits and one is down.
import { SPEAR_ARC, SPEAR_RANGE, WORLD_W, WORLD_H } from './config.js';

export function createWolf(x, y, day) {
  return {
    x,
    y,
    hp: 3,
    speed: 118 + day * 6,
    radius: 15,
    attackCooldown: 0,
    biteCooldown: 0,
    howlT: 0,
    dead: false,
    fade: 1,
  };
}

/** Nightfall's pack: 3 on the first night, one more each night after. */
export function spawnNightWolves(game) {
  const count = 2 + game.world.day;
  const player = game.player;
  let spawned = 0;
  let guard = 0;
  while (spawned < count && guard < 60) {
    guard += 1;
    const angle = game.rng.range(0, Math.PI * 2);
    const dist = game.rng.range(420, 620);
    const x = player.x + Math.cos(angle) * dist;
    const y = player.y + Math.sin(angle) * dist;
    if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) continue;
    if (game.world.isSolidTile(x, y)) continue;
    game.wolves.push(createWolf(x, y, game.world.day));
    spawned += 1;
  }
  return spawned;
}

function nearestSpikeInPath(game, wolf) {
  const player = game.player;
  let best = null;
  let bestDist = 90;
  for (const s of game.world.structures) {
    if (s.kind !== 'spike' || s.hp <= 0) continue;
    const dWolf = Math.hypot(s.x - wolf.x, s.y - wolf.y);
    const dPlayer = Math.hypot(s.x - player.x, s.y - player.y);
    if (dWolf < 110 && dPlayer < 130 && dWolf < bestDist) {
      bestDist = dWolf;
      best = s;
    }
  }
  return best;
}

export function updateWolves(game, dt) {
  const player = game.player;
  for (let i = game.wolves.length - 1; i >= 0; i -= 1) {
    const wolf = game.wolves[i];
    if (wolf.dead) {
      wolf.fade -= dt * 1.5;
      if (wolf.fade <= 0) game.wolves.splice(i, 1);
      continue;
    }
    if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;
    if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;

    // Dawn breaks the hunt: the pack melts back into the trees.
    if (!game.world.isNight()) {
      wolf.dead = true;
      wolf.fade = 0.6;
      continue;
    }

    const wall = nearestSpikeInPath(game, wolf);
    const target = wall ?? player;
    const dx = target.x - wolf.x;
    const dy = target.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const reach = wall ? 34 : 30;
    if (dist > reach) {
      wolf.x += (dx / dist) * wolf.speed * dt;
      wolf.y += (dy / dist) * wolf.speed * dt;
    } else if (wolf.biteCooldown <= 0) {
      wolf.biteCooldown = 0.85;
      if (wall) {
        wall.hp -= 3;
        game.burstParticles(wall.x, wall.y, '#c9a25e', 5);
        if (wall.hp <= 0) {
          game.world.structures = game.world.structures.filter((s) => s !== wall);
          game.addMessage('A spike wall was torn down!');
        }
      } else if (player.hurtCooldown <= 0) {
        player.hp -= 7;
        player.hurtCooldown = 0.9;
        game.addMessage('Bitten! -7 HP');
        game.audio.play('hurt');
        game.burstParticles(player.x, player.y, '#e5534b', 8);
      }
    }

    // Wolves keep their distance from each other instead of stacking.
    for (const other of game.wolves) {
      if (other === wolf || other.dead) continue;
      const ox = wolf.x - other.x;
      const oy = wolf.y - other.y;
      const od = Math.hypot(ox, oy);
      if (od > 0 && od < 34) {
        wolf.x += (ox / od) * 26 * dt;
        wolf.y += (oy / od) * 26 * dt;
      }
    }
  }
}

/** The spear swing's hit test: wolves inside the arc take a hit and a shove. */
export function spearHitWolves(game, angle) {
  const player = game.player;
  let hits = 0;
  for (const wolf of game.wolves) {
    if (wolf.dead) continue;
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > SPEAR_RANGE + wolf.radius) continue;
    let diff = Math.atan2(dy, dx) - angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > SPEAR_ARC) continue;
    wolf.hp -= 1;
    wolf.x += Math.cos(angle) * 26;
    wolf.y += Math.sin(angle) * 26;
    wolf.attackCooldown = 0.25;
    hits += 1;
    game.burstParticles(wolf.x, wolf.y, '#e5534b', 8);
    if (wolf.hp <= 0) {
      wolf.dead = true;
      wolf.fade = 1;
      game.stats.wolvesSlain += 1;
      game.addMessage('Wolf down! The pack thins.');
    }
  }
  return hits;
}
