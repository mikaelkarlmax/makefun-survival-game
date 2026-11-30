// EMBER ISLE — drawing only: the island, the volcano, the survivor, the
// wolves and the night. The 1280x800 view is letterboxed into the window and
// the camera follows the player. Night is a darkness layer with holes of
// light punched out around every flame.
import {
  CAMPFIRE_LIGHT, PLAYER_LIGHT, TILE, TORCH_LIGHT, VIEW_H, VIEW_W, WORLD_W, WORLD_H,
} from './config.js';
import { TILE_FOREST, TILE_GRASS, TILE_LAVA, TILE_MOUNTAIN, TILE_ROCK, TILE_SAND, TILE_SEA } from './world.js';
import { hashShade } from './random.js';
import { spearTip } from './player.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WON = 'won';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const TILE_COLORS = {
  [TILE_SEA]: ['#1d4e6b', '#1a4661'],
  [TILE_SAND]: ['#e0c98f', '#d9c184'],
  [TILE_GRASS]: ['#5d9b4a', '#558f43'],
  [TILE_FOREST]: ['#3f7d38', '#38702f'],
  [TILE_ROCK]: ['#8a8f96', '#7e838a'],
  [TILE_MOUNTAIN]: ['#6e5a52', '#65524b'],
  [TILE_LAVA]: ['#ff5a1f', '#ff7a2f'],
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_W;
  lightCanvas.height = VIEW_H;
  const lightCtx = lightCanvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
    view.x = (canvas.width - VIEW_W * view.scale) / 2;
    view.y = (canvas.height - VIEW_H * view.scale) / 2;
  }

  function camera(game) {
    const p = game.player;
    const cx = Math.max(VIEW_W / 2, Math.min(WORLD_W - VIEW_W / 2, p.x));
    const cy = Math.max(VIEW_H / 2, Math.min(WORLD_H - VIEW_H / 2, p.y));
    return { x: cx - VIEW_W / 2, y: cy - VIEW_H / 2 };
  }

  function drawTiles(game, cam) {
    const cols = Math.ceil(VIEW_W / TILE) + 1;
    const rows = Math.ceil(VIEW_H / TILE) + 1;
    const c0 = Math.max(0, Math.floor(cam.x / TILE));
    const r0 = Math.max(0, Math.floor(cam.y / TILE));
    for (let row = r0; row < Math.min(r0 + rows, 36); row += 1) {
      for (let col = c0; col < Math.min(c0 + cols, 48); col += 1) {
        const kind = game.world.tiles[row * 48 + col];
        const shade = hashShade(col, row);
        const colors = TILE_COLORS[kind];
        ctx.fillStyle = colors[shade > 0.5 ? 1 : 0];
        const x = col * TILE - cam.x;
        const y = row * TILE - cam.y;
        ctx.fillRect(x, y, TILE + 1, TILE + 1);
        if (kind === TILE_SEA && shade > 0.55) {
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x + 20, y + 20, 6 + shade * 6, 0.3, Math.PI * 1.2);
          ctx.stroke();
        }
        if (kind === TILE_FOREST) {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.beginPath();
          ctx.arc(x + 12 + shade * 16, y + 14 + shade * 12, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (kind === TILE_LAVA) {
          ctx.fillStyle = `rgba(255, ${180 + Math.floor(shade * 60)}, 40, ${0.25 + shade * 0.3})`;
          ctx.beginPath();
          ctx.arc(x + 20, y + 20, 8 + shade * 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawVolcanoSmoke(game, cam, time) {
    const cx = WORLD_W / 2 - cam.x;
    const cy = WORLD_H / 2 - cam.y;
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.4);
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 130 + pulse * 30);
    glow.addColorStop(0, 'rgba(255,90,31,0.55)');
    glow.addColorStop(1, 'rgba(255,90,31,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 170, cy - 170, 340, 340);
    ctx.fillStyle = 'rgba(60,50,48,0.5)';
    for (let i = 0; i < 3; i += 1) {
      const t = ((time * 0.12 + i * 0.33) % 1);
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.4) * 20 - t * 30, cy - 30 - t * 90, 12 + t * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawNode(node, cam, time) {
    const x = node.x - cam.x;
    const y = node.y - cam.y;
    if (node.hp <= 0) return;
    if (node.kind === 'tree') {
      const sway = Math.sin(time * 1.2 + node.sway) * 2;
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x - 4, y - 6, 8, 18);
      ctx.fillStyle = '#2f6b2a';
      ctx.beginPath();
      ctx.arc(x + sway, y - 18, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f8a35';
      ctx.beginPath();
      ctx.arc(x + sway - 6, y - 26, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#57a047';
      ctx.beginPath();
      ctx.arc(x + sway + 7, y - 24, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'rock') {
      ctx.fillStyle = '#7e838a';
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 10);
      ctx.lineTo(x - 10, y - 14);
      ctx.lineTo(x + 8, y - 16);
      ctx.lineTo(x + 18, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a8adb3';
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 14);
      ctx.lineTo(x + 8, y - 16);
      ctx.lineTo(x + 2, y - 2);
      ctx.lineTo(x - 8, y - 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#2f6b2a';
      ctx.beginPath();
      ctx.arc(x, y + 4, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e5536b';
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + node.sway;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 9, y + 4 + Math.sin(a) * 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (node.hp < node.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 16, y - 34, 32, 5);
      ctx.fillStyle = '#f2c94c';
      ctx.fillRect(x - 15, y - 33, 30 * (node.hp / node.maxHp), 3);
    }
  }

  function drawStructure(s, cam, time) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#7a7f85';
      ctx.beginPath();
      ctx.arc(x, y + 6, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d6167';
      ctx.beginPath();
      ctx.arc(x - 8, y + 8, 6, 0, Math.PI * 2);
      ctx.arc(x + 9, y + 9, 6, 0, Math.PI * 2);
      ctx.fill();
      const flick = 0.75 + 0.25 * Math.sin(time * 9 + s.x);
      ctx.fillStyle = `rgba(255,140,40,${0.85 * flick})`;
      ctx.beginPath();
      ctx.moveTo(x, y - 22 - flick * 6);
      ctx.quadraticCurveTo(x + 10, y - 4, x, y + 4);
      ctx.quadraticCurveTo(x - 10, y - 4, x, y - 22 - flick * 6);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.arc(x, y - 4, 5 + flick * 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'shelter') {
      ctx.fillStyle = '#8a6b45';
      ctx.beginPath();
      ctx.moveTo(x - 30, y + 14);
      ctx.lineTo(x, y - 26);
      ctx.lineTo(x + 30, y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a5825a';
      ctx.beginPath();
      ctx.moveTo(x - 22, y + 14);
      ctx.lineTo(x, y - 16);
      ctx.lineTo(x + 22, y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2b2118';
      ctx.fillRect(x - 8, y - 2, 16, 16);
    } else if (s.kind === 'spike') {
      ctx.strokeStyle = '#c9a25e';
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 12, y + 12);
        ctx.lineTo(x + i * 12, y - 16);
        ctx.stroke();
        ctx.fillStyle = '#e8c87a';
        ctx.beginPath();
        ctx.moveTo(x + i * 12 - 4, y - 14);
        ctx.lineTo(x + i * 12, y - 24);
        ctx.lineTo(x + i * 12 + 4, y - 14);
        ctx.closePath();
        ctx.fill();
      }
      if (s.hp < s.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(x - 18, y - 34, 36, 5);
        ctx.fillStyle = '#e5534b';
        ctx.fillRect(x - 17, y - 33, 34 * (s.hp / s.maxHp), 3);
      }
    } else {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x - 2, y - 14, 4, 26);
      const flick = 0.7 + 0.3 * Math.sin(time * 8 + s.y);
      ctx.fillStyle = `rgba(255,170,60,${0.9 * flick})`;
      ctx.beginPath();
      ctx.arc(x, y - 18, 7 + flick * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(x, y - 18, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWolf(wolf, cam, time) {
    if (wolf.fade <= 0) return;
    const x = wolf.x - cam.x;
    const y = wolf.y - cam.y;
    ctx.globalAlpha = Math.max(0, Math.min(1, wolf.fade));
    const bob = Math.sin(time * 8 + wolf.x) * 1.5;
    ctx.fillStyle = wolf.dead ? '#5a5f66' : '#4a4f57';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 16, y - 6 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 12 + bob);
    ctx.lineTo(x + 13, y - 20 + bob);
    ctx.lineTo(x + 17, y - 12 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 12 + bob);
    ctx.lineTo(x + 21, y - 20 + bob);
    ctx.lineTo(x + 24, y - 11 + bob);
    ctx.closePath();
    ctx.fill();
    if (!wolf.dead) {
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.arc(x + 19, y - 8 + bob, 2.6, 0, Math.PI * 2);
      ctx.arc(x + 13, y - 8 + bob, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a1f';
      ctx.beginPath();
      ctx.arc(x + 19, y - 8 + bob, 1.2, 0, Math.PI * 2);
      ctx.arc(x + 13, y - 8 + bob, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (wolf.hp < 3 && !wolf.dead) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 14, y - 28, 28, 4);
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(x - 13, y - 27, 26 * (wolf.hp / 3), 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(game, cam, time) {
    const p = game.player;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const walking = game.moveMagnitude > 0.1;
    const bob = walking ? Math.sin(time * 11) * 2 : Math.sin(time * 2) * 1;
    if (p.hurtCooldown > 0.45 && Math.floor(time * 12) % 2 === 0) return;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spear, swung toward the mouse.
    const tip = spearTip(p);
    const angle = p.swing > 0 ? p.swingAngle : p.face;
    const reach = p.swing > 0 ? 62 : 34;
    const bx = x + Math.cos(angle) * 10;
    const by = y + Math.sin(angle) * 10;
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle) * reach, by + Math.sin(angle) * reach);
    ctx.stroke();
    ctx.fillStyle = '#c9d2d8';
    ctx.beginPath();
    ctx.moveTo(bx + Math.cos(angle) * (reach + 12), by + Math.sin(angle) * (reach + 12));
    ctx.lineTo(bx + Math.cos(angle + 2.6) * 7, by + Math.sin(angle + 2.6) * 7);
    ctx.lineTo(bx + Math.cos(angle - 2.6) * 7, by + Math.sin(angle - 2.6) * 7);
    ctx.closePath();
    ctx.fill();
    if (p.swing > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 58, angle - 0.9, angle + 0.9);
      ctx.stroke();
    }
    // Survivor: green tunic, straw hat, face toward the aim.
    ctx.fillStyle = '#3e7d32';
    ctx.beginPath();
    ctx.arc(x, y + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x + Math.cos(p.face) * 3, y - 2 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0c98f';
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(p.face) * 3, y - 6 + bob, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(x + Math.cos(p.face) * 7, y - 3 + bob, 1.6, 0, Math.PI * 2);
    ctx.fill();
    void tip;
  }

  function drawParticles(game, cam) {
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(120,110,100,0.5)';
    for (const a of game.world.ash) {
      ctx.fillRect(a.x - cam.x, a.y - cam.y, a.size, a.size);
    }
  }

  function drawGatherRing(game, cam) {
    const node = game.gatherTarget;
    if (!node || game.gatherProgress <= 0) return;
    const x = node.x - cam.x;
    const y = node.y - cam.y - 30;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.gatherProgress);
    ctx.stroke();
  }

  function drawLighting(game, cam) {
    const daylight = game.world.daylight();
    if (daylight >= 0.97) return;
    const darkness = 0.82 * (1 - daylight);
    lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.fillStyle = `rgba(6,8,26,${darkness})`;
    lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.globalCompositeOperation = 'destination-out';
    function hole(x, y, radius, strength) {
      const g = lightCtx.createRadialGradient(x, y, 8, x, y, radius);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(x, y, radius, 0, Math.PI * 2);
      lightCtx.fill();
    }
    const p = game.player;
    hole(p.x - cam.x, p.y - cam.y, PLAYER_LIGHT, 0.55);
    for (const s of game.world.structures) {
      if (s.kind === 'campfire') hole(s.x - cam.x, s.y - cam.y, CAMPFIRE_LIGHT, 0.95);
      if (s.kind === 'torch') hole(s.x - cam.x, s.y - cam.y, TORCH_LIGHT, 0.9);
    }
    for (const wolf of game.wolves) {
      if (!wolf.dead) hole(wolf.x - cam.x, wolf.y - cam.y, 44, 0.4);
    }
    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawWorld(game, time) {
    const cam = camera(game);
    ctx.fillStyle = '#1d4e6b';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawTiles(game, cam);
    drawVolcanoSmoke(game, cam, time);
    const drawables = [];
    for (const node of game.world.nodes) drawables.push({ y: node.y, fn: () => drawNode(node, cam, time) });
    for (const s of game.world.structures) drawables.push({ y: s.y, fn: () => drawStructure(s, cam, time) });
    for (const wolf of game.wolves) drawables.push({ y: wolf.y, fn: () => drawWolf(wolf, cam, time) });
    drawables.push({ y: game.player.y, fn: () => drawPlayer(game, cam, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    drawParticles(game, cam);
    drawGatherRing(game, cam);
    drawLighting(game, cam);
  }

  resize();
  window.addEventListener('resize', resize);
  return { drawWorld, view };
}
