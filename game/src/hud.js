// EMBER ISLE — the HUD and every screen: health and hunger bars, the day and
// clock, the five-slot hotbar, the craft menu, the title, pause, game-over and
// victory panels. Same art as the world: dark wood panels, warm amber text.
import { VIEW_H, VIEW_W } from './config.js';
import { RECIPES, recipeCostText, canAfford } from './craft.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function bar(ctx, x, y, w, h, fraction, fill, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, w * Math.min(1, Math.max(0, fraction))), h);
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(label, x + 8, y + h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 1);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,16,12,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#c9a25e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function text(ctx, value, x, y, size, color, align = 'left', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

const SLOT_NAMES = ['Wood', 'Stone', 'Berry', 'Torch', 'Spear'];
const SLOT_KEYS = ['wood', 'stone', 'berry', 'torch', 'spear'];

function drawHotbar(ctx, game) {
  const slot = 62;
  const gap = 10;
  const total = SLOT_NAMES.length * slot + (SLOT_NAMES.length - 1) * gap;
  const x0 = (VIEW_W - total) / 2;
  const y = VIEW_H - 78;
  for (let i = 0; i < SLOT_NAMES.length; i += 1) {
    const x = x0 + i * (slot + gap);
    panel(ctx, x, y, slot, slot);
    const count = game.player.inv[SLOT_KEYS[i]];
    text(ctx, SLOT_NAMES[i], x + slot / 2, y + 22, 13, '#e8c87a', 'center', true);
    text(ctx, String(count), x + slot / 2, y + 50, 24, '#fff', 'center', true);
  }
  text(ctx, 'E gather   F eat berry   C craft   Click spear   P pause', VIEW_W / 2, VIEW_H - 88, 14, 'rgba(255,255,255,0.75)', 'center');
}

function drawTopHud(ctx, game) {
  const p = game.player;
  const world = game.world;
  panel(ctx, 16, 14, 320, 96);
  bar(ctx, 28, 26, 296, 22, p.hp / 100, p.hp < 30 ? '#e5534b' : '#c94b3d', '❤ HEALTH', `${Math.ceil(p.hp)}`);
  bar(ctx, 28, 54, 296, 22, p.hunger / 100, p.hunger < 30 ? '#e08a2e' : '#d98a2b', '🍖 HUNGER', `${Math.ceil(p.hunger)}`);
  const warm = world.warmNear(p.x, p.y);
  const shelter = world.shelterNear(p.x, p.y);
  text(ctx, warm ? '🔥 WARM by the fire' : shelter && world.isNight() ? '🏕 SHELTERED' : world.isNight() ? '🌙 COLD night — find fire' : '☀️ Day is safe — gather!', 28, 100, 14, warm ? '#ffd23e' : '#fff');
  panel(ctx, VIEW_W - 336, 14, 320, 96);
  text(ctx, `DAY ${world.day} / 3`, VIEW_W - 320, 44, 26, '#ffd23e', 'left', true);
  text(ctx, `${world.isNight() ? '🌙' : '☀️'} ${world.clockText()}${world.isNight() ? ' — WOLVES OUT' : ''}`, VIEW_W - 320, 74, 18, world.isNight() ? '#ff9a7a' : '#fff');
  text(ctx, `🌲 Wood ${game.stats.woodGathered}   🐺 Wolves ${game.stats.wolvesSlain}`, VIEW_W - 320, 100, 14, '#e8c87a');
  // Toasts, newest last, fading.
  let ty = 130;
  for (const m of game.messages) {
    ctx.globalAlpha = Math.max(0, Math.min(1, m.life / 1.2));
    text(ctx, m.text, 28, ty, 17, '#fff', 'left', true);
    ctx.globalAlpha = 1;
    ty += 24;
  }
  drawHotbar(ctx, game);
}

function drawCraftMenu(ctx, game) {
  const w = 460;
  const h = 96 + RECIPES.length * 62;
  // Right of the player, so the survivor and their builds stay visible.
  const x = VIEW_W - w - 24;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  text(ctx, '🛠 CRAFT  —  press 1-4 to build, C to close', x + 20, y + 34, 19, '#ffd23e', 'left', true);
  RECIPES.forEach((recipe, i) => {
    const ry = y + 52 + i * 62;
    const afford = canAfford(game.player, recipe);
    text(ctx, `${recipe.key}. ${recipe.name}`, x + 20, ry + 20, 18, afford ? '#fff' : '#8b93a3', 'left', true);
    text(ctx, recipeCostText(recipe), x + 20, ry + 44, 14, afford ? '#e8c87a' : '#8b93a3');
    text(ctx, recipe.blurb, x + w - 20, ry + 20, 14, '#c9d2d8', 'right');
    if (!afford) text(ctx, 'not enough', x + w - 20, ry + 44, 14, '#e5534b', 'right');
  });
}

function drawCenterPanel(ctx, title, lines, prompt) {
  const w = 640;
  const h = 150 + lines.length * 34;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  text(ctx, title, VIEW_W / 2, y + 62, 44, '#ffd23e', 'center', true);
  lines.forEach((line, i) => {
    text(ctx, line, VIEW_W / 2, y + 108 + i * 34, 19, '#fff', 'center');
  });
  text(ctx, prompt, VIEW_W / 2, y + h - 26, 18, '#e8c87a', 'center', true);
}

export function drawHud(ctx, game) {
  drawTopHud(ctx, game);
  if (game.craftOpen) drawCraftMenu(ctx, game);
}

export function drawTitleScreen(ctx, game, bestDays) {
  drawCenterPanel(ctx, '🌋 EMBER ISLE', [
    'Survive the volcano island until dawn of DAY 3.',
    'WASD move · Mouse aim · Click = spear · E = gather · F = eat berry',
    'C = craft: campfire, shelter, spike wall, torch.',
    'Wolves hunt at night. Fire keeps you warm. Hunger kills.',
    bestDays > 0 ? `Best run so far: survived ${bestDays} day${bestDays === 1 ? '' : 's'}` : 'No one has survived yet. Be the first.',
  ], 'Click or press Space to begin');
}

export function drawPauseScreen(ctx) {
  drawCenterPanel(ctx, 'PAUSED', ['The volcano waits. The wolves wait too.'], 'Press P to keep surviving');
}

export function drawGameOverScreen(ctx, game) {
  drawCenterPanel(ctx, '💀 YOU DID NOT SURVIVE', [
    `You fell on Day ${game.world.day} at ${game.world.clockText()}.`,
    `Wood gathered ${game.stats.woodGathered} · Stone ${game.stats.stoneGathered} · Berries eaten ${game.stats.berriesEaten}`,
    `Wolves slain ${game.stats.wolvesSlain} · Things built ${game.stats.built}`,
  ], 'Press Space or click to try again');
}

export function drawVictoryScreen(ctx, game) {
  drawCenterPanel(ctx, '🌅 DAY 3 — SURVIVED!', [
    'Dawn breaks over Ember Isle. You lived through every night.',
    `Wood gathered ${game.stats.woodGathered} · Stone ${game.stats.stoneGathered} · Berries eaten ${game.stats.berriesEaten}`,
    `Wolves slain ${game.stats.wolvesSlain} · Things built ${game.stats.built} · Days survived 3`,
  ], 'Press Space or click to play again');
}
