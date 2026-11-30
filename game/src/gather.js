// EMBER ISLE — gathering: hold E beside a tree, a rock or a berry bush and
// the survivor works it. Trees give wood, rocks give stone, bushes give
// berries to eat. A spent bush fruits again at dawn.
import { BERRY_FOOD, GATHER_RANGE, GATHER_SECONDS } from './config.js';

export function nearestGatherable(world, x, y) {
  let best = null;
  let bestDist = GATHER_RANGE;
  for (const node of world.nodes) {
    if (node.hp <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/**
 * One step of gathering. Returns 'chop' when a blow lands, 'done' when a node
 * is finished, or '' — the caller plays the sound and the particles.
 */
export function updateGather(game, holding, dt) {
  const player = game.player;
  const node = nearestGatherable(game.world, player.x, player.y);
  if (!holding || !node) {
    game.gatherProgress = 0;
    game.gatherTarget = null;
    return '';
  }
  if (game.gatherTarget !== node) {
    game.gatherTarget = node;
    game.gatherProgress = 0;
  }
  game.gatherProgress += dt / GATHER_SECONDS;
  // One chop sound per quarter of the work, not one per frame.
  const quarter = Math.floor(game.gatherProgress * 4);
  const sounded = quarter > (game.gatherTick ?? 0);
  game.gatherTick = quarter;
  if (game.gatherProgress < 1) return sounded ? 'chop' : '';
  game.gatherProgress = 0;
  game.gatherTick = 0;
  node.hp -= 1;
  if (node.kind === 'tree') {
    player.inv.wood += 2;
    game.stats.woodGathered += 2;
  } else if (node.kind === 'rock') {
    player.inv.stone += 2;
    game.stats.stoneGathered += 2;
  } else {
    player.inv.berry += 3;
    game.stats.berriesGathered += 3;
  }
  game.burstParticles(node.x, node.y, node.kind === 'tree' ? '#7ec850' : node.kind === 'rock' ? '#9aa3ad' : '#e5536b', 10);
  if (node.hp <= 0 && node.kind !== 'berry') {
    game.addMessage(node.kind === 'tree' ? 'Tree felled! +2 wood' : 'Rock broken! +2 stone');
  }
  return 'done';
}

/** Eat one berry (F): restores hunger, never above full. */
export function eatBerry(game) {
  const player = game.player;
  if (player.inv.berry <= 0) {
    game.addMessage('No berries — pick a bush (hold E)');
    return false;
  }
  if (player.hunger >= 100) {
    game.addMessage('Already full');
    return false;
  }
  player.inv.berry -= 1;
  player.hunger = Math.min(100, player.hunger + BERRY_FOOD);
  game.stats.berriesEaten += 1;
  return true;
}
