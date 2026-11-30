// EMBER ISLE — the survivor: WASD movement with collision, the spear swing,
// hunger and health, and the warmth that keeps the cold night from killing.
import {
  PLAYER_RADIUS, PLAYER_SPEED, SPEAR_RANGE, SPEAR_SWING_SECONDS, WORLD_W, WORLD_H,
} from './config.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    hp: 100,
    hunger: 100,
    face: -Math.PI / 2,
    swing: 0,
    swingAngle: 0,
    hurtCooldown: 0,
    inv: { wood: 0, stone: 0, berry: 2, torch: 0, spear: 1 },
  };
}

function blockedAt(world, x, y) {
  if (x < PLAYER_RADIUS || y < PLAYER_RADIUS || x > WORLD_W - PLAYER_RADIUS || y > WORLD_H - PLAYER_RADIUS) return true;
  if (world.isSolidTile(x, y)) return true;
  for (const node of world.nodes) {
    if (node.hp <= 0) continue;
    const r = node.kind === 'tree' ? 16 : 18;
    if (Math.hypot(node.x - x, node.y - y) < r + PLAYER_RADIUS - 4) return true;
  }
  for (const s of world.structures) {
    const r = s.kind === 'spike' ? 18 : s.kind === 'shelter' ? 26 : 14;
    if (Math.hypot(s.x - x, s.y - y) < r + PLAYER_RADIUS - 4) return true;
  }
  return false;
}

/** Move with WASD, sliding along whatever blocks the way. */
export function movePlayer(player, world, dir, dt) {
  const len = Math.hypot(dir.x, dir.y);
  if (len === 0) return;
  const nx = dir.x / len;
  const ny = dir.y / len;
  player.face = Math.atan2(ny, nx);
  const stepX = nx * PLAYER_SPEED * dt;
  const stepY = ny * PLAYER_SPEED * dt;
  if (!blockedAt(world, player.x + stepX, player.y)) player.x += stepX;
  if (!blockedAt(world, player.x, player.y + stepY)) player.y += stepY;
}

export function startSpearSwing(player, angle) {
  if (player.swing > 0) return false;
  player.swing = SPEAR_SWING_SECONDS;
  player.swingAngle = angle;
  player.face = angle;
  return true;
}

export function updatePlayerTimers(player, dt) {
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt);
  if (player.hurtCooldown > 0) player.hurtCooldown = Math.max(0, player.hurtCooldown - dt);
}

/** The spear's arc in world space, for the renderer and the wolf hit test. */
export function spearTip(player) {
  const reach = player.swing > 0 ? SPEAR_RANGE : 34;
  return {
    x: player.x + Math.cos(player.swingAngle) * reach,
    y: player.y + Math.sin(player.swingAngle) * reach,
  };
}
