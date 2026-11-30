// EMBER ISLE — crafting: four things a survivor can build from what they
// gathered. A campfire warms and heals, a shelter heals through the night,
// spike walls hold the wolves back, a torch lights the dark.
export const RECIPES = [
  {
    id: 'campfire',
    name: 'Campfire',
    key: '1',
    cost: { wood: 5, stone: 3 },
    blurb: 'Light + warmth, heals nearby',
  },
  {
    id: 'shelter',
    name: 'Shelter',
    key: '2',
    cost: { wood: 8, stone: 0 },
    blurb: 'Heals you through the night',
  },
  {
    id: 'spike',
    name: 'Spike Wall',
    key: '3',
    cost: { wood: 4, stone: 0 },
    blurb: 'Blocks wolves — they chew it',
  },
  {
    id: 'torch',
    name: 'Torch',
    key: '4',
    cost: { wood: 2, stone: 0 },
    blurb: 'A standing light in the dark',
  },
];

export function recipeCostText(recipe) {
  const parts = [];
  if (recipe.cost.wood > 0) parts.push(`${recipe.cost.wood} wood`);
  if (recipe.cost.stone > 0) parts.push(`${recipe.cost.stone} stone`);
  return parts.join(' + ');
}

export function canAfford(player, recipe) {
  return player.inv.wood >= recipe.cost.wood && player.inv.stone >= recipe.cost.stone;
}

/**
 * Build recipe `index` on the ground in front of the player. Returns the
 * structure, or null with a reason the caller shows as a message.
 */
export function craftBuild(game, index) {
  const recipe = RECIPES[index];
  if (!recipe) return { built: null, reason: '' };
  const player = game.player;
  if (!canAfford(player, recipe)) {
    return { built: null, reason: `Need ${recipeCostText(recipe)}` };
  }
  const spot = findBuildSpot(game);
  if (!spot) {
    return { built: null, reason: 'No room here — step to open ground' };
  }
  const px = spot.x;
  const py = spot.y;
  player.inv.wood -= recipe.cost.wood;
  player.inv.stone -= recipe.cost.stone;
  const structure = {
    kind: recipe.id,
    x: px,
    y: py,
    hp: recipe.id === 'spike' ? 30 : 999,
    maxHp: recipe.id === 'spike' ? 30 : 999,
    burn: 0,
  };
  if (recipe.id === 'torch') player.inv.torch += 1;
  game.world.structures.push(structure);
  game.stats.built += 1;
  game.burstParticles(px, py, '#f2c94c', 12);
  return { built: structure, reason: '' };
}

/**
 * Find a free patch of ground for a build: first right in front of the
 * player, then fanning out to the sides and further away, so a tree in the
 * way never means the build silently fails.
 */
export function findBuildSpot(game) {
  const player = game.player;
  const angles = [0, 0.6, -0.6, 1.2, -1.2, Math.PI];
  const distances = [52, 84];
  for (const dist of distances) {
    for (const turn of angles) {
      const a = player.face + turn;
      const px = player.x + Math.cos(a) * dist;
      const py = player.y + Math.sin(a) * dist;
      if (game.world.isSolidTile(px, py)) continue;
      if (game.world.structures.some((s) => Math.hypot(s.x - px, s.y - py) < 44)) continue;
      if (game.world.nodes.some((n) => n.hp > 0 && Math.hypot(n.x - px, n.y - py) < 34)) continue;
      return { x: px, y: py };
    }
  }
  return null;
}
