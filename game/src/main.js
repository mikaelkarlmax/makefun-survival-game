// EMBER ISLE — boot and the one loop. Input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between five screens: title, play, paused, game over and won.
//
// ?seed=N fixes the island. ?shot=cover|night|build|dawn (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DAY_SECONDS, STEP, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAWN, EVENT_NEW_DAY, EVENT_NIGHTFALL } from './world.js';
import { createPlayer, movePlayer, startSpearSwing, updatePlayerTimers } from './player.js';
import { eatBerry, updateGather } from './gather.js';
import { RECIPES, craftBuild } from './craft.js';
import { spawnNightWolves, spearHitWolves, updateWolves } from './wolves.js';
import { ACTION_CONFIRM, ACTION_CRAFT, ACTION_EAT, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON, createRenderer,
} from './render.js';
import { drawGameOverScreen, drawHud, drawPauseScreen, drawTitleScreen, drawVictoryScreen } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const SPAWN = { x: WORLD_W / 2, y: WORLD_H / 2 + 260 };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);
const audio = createAudio();

const game = {
  rng,
  world: createWorld(rng),
  player: createPlayer(SPAWN.x, SPAWN.y),
  wolves: [],
  particles: [],
  messages: [],
  stats: { woodGathered: 0, stoneGathered: 0, berriesGathered: 0, berriesEaten: 0, wolvesSlain: 0, built: 0 },
  gatherProgress: 0,
  gatherTarget: null,
  craftOpen: false,
  moveMagnitude: 0,
  screen: SCREEN_TITLE,
  audio,
  addMessage(text) {
    game.messages.push({ text, life: 4 });
    if (game.messages.length > 4) game.messages.shift();
  },
  burstParticles(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng.range(0, Math.PI * 2);
      const speed = rng.range(30, 120);
      game.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: rng.range(2, 4.5),
        color,
        life: rng.range(0.4, 0.8),
        maxLife: 0.8,
      });
    }
  },
};

const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function resetRun() {
  game.world.reset();
  game.player = createPlayer(SPAWN.x, SPAWN.y);
  game.wolves.length = 0;
  game.particles.length = 0;
  game.messages.length = 0;
  game.stats = { woodGathered: 0, stoneGathered: 0, berriesGathered: 0, berriesEaten: 0, wolvesSlain: 0, built: 0 };
  game.gatherProgress = 0;
  game.gatherTarget = null;
  game.craftOpen = false;
  game.addMessage('Day 1 — gather wood and stone before dark!');
}

function announce(message) {
  status.textContent = message;
}

/** One fixed step of the living game: clock, hunger, healing, wolves. */
function stepGame(dt) {
  const world = game.world;
  const player = game.player;
  const events = world.advanceTime(dt);
  if (events & EVENT_NIGHTFALL) {
    const pack = spawnNightWolves(game);
    game.addMessage(`Night falls — ${pack} wolves hunt!`);
    audio.play('nightfall');
    audio.play('howl');
    announce(`Night ${world.day}. ${pack} wolves are hunting.`);
  }
  if (events & EVENT_DAWN) {
    audio.play('dawn');
    game.addMessage('Dawn breaks — the wolves scatter.');
  }
  if (events & EVENT_NEW_DAY) {
    if (world.day >= 3) {
      game.screen = SCREEN_WON;
      audio.play('win');
      if (readBest() < 3) saveBest(3);
      announce('Survived! Dawn of day 3.');
      return;
    }
    game.addMessage(`Day ${world.day} — the volcano rumbles on.`);
    announce(`Day ${world.day}.`);
  }

  player.hunger = Math.max(0, player.hunger - (100 / 180) * dt);
  if (player.hunger <= 0) {
    player.hp -= 2 * dt;
  }
  if (world.warmNear(player.x, player.y) && player.hp < 100) {
    player.hp = Math.min(100, player.hp + 1.6 * dt);
  }
  if (world.isNight() && world.shelterNear(player.x, player.y) && player.hp < 100) {
    player.hp = Math.min(100, player.hp + 2.2 * dt);
  }
  if (player.hp <= 0) {
    player.hp = 0;
    game.screen = SCREEN_OVER;
    audio.play('lose');
    const survived = world.day - 1;
    if (readBest() < survived) saveBest(survived);
    announce(`Game over on day ${world.day}.`);
  }

  for (let i = game.messages.length - 1; i >= 0; i -= 1) {
    game.messages[i].life -= dt;
    if (game.messages[i].life <= 0) game.messages.splice(i, 1);
  }
  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    const pt = game.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 160 * dt;
    pt.life -= dt;
    if (pt.life <= 0) game.particles.splice(i, 1);
  }
  updateWolves(game, dt);
  updatePlayerTimers(player, dt);
}

function runShot(name) {
  const scene = stageShot(name, game);
  game.screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.drawWorld(game, performance.now() / 1000);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawHudOverlay(ctx);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function drawHudOverlay(ctx) {
  const view = renderer.view;
  ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  if (game.screen === SCREEN_WON) {
    drawVictoryScreen(ctx, game);
    return;
  }
  drawHud(ctx, game);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function startGame() {
    audio.unlock();
    resetRun();
    screen = SCREEN_PLAY;
    game.screen = SCREEN_PLAY;
    announce('Playing. Survive until dawn of day 3.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WON) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        game.screen = SCREEN_PLAY;
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        game.screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        game.screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_CRAFT && screen === SCREEN_PLAY) {
      game.craftOpen = !game.craftOpen;
      // A digit pressed while the menu was shut must not build later.
      while (input.takeDigit() !== 0) { /* drain */ }
      audio.play('click');
    }
    if (actions & ACTION_EAT && screen === SCREEN_PLAY) {
      if (eatBerry(game)) audio.play('eat');
      else audio.play('denied');
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WON) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const view = renderer.view;
    const worldX = (click.x - view.x) / view.scale;
    const worldY = (click.y - view.y) / view.scale;
    const camX = Math.max(VIEW_W / 2, Math.min(WORLD_W - VIEW_W / 2, game.player.x)) - VIEW_W / 2;
    const camY = Math.max(VIEW_H / 2, Math.min(WORLD_H - VIEW_H / 2, game.player.y)) - VIEW_H / 2;
    const angle = Math.atan2(worldY + camY - game.player.y, worldX + camX - game.player.x);
    if (startSpearSwing(game.player, angle)) {
      audio.play('swing');
      const hits = spearHitWolves(game, angle);
      if (hits > 0) audio.play('hit');
    }
  }

  function handleCraftKeys() {
    if (!game.craftOpen || screen !== SCREEN_PLAY) return;
    const digit = input.takeDigit();
    if (digit >= 1 && digit <= RECIPES.length) {
      const result = craftBuild(game, digit - 1);
      if (result.built) {
        audio.play('craft');
        game.addMessage(`${RECIPES[digit - 1].name} built!`);
      } else if (result.reason) {
        audio.play('denied');
        game.addMessage(result.reason);
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      game.world.advanceTime(STEP);
      return;
    }
    const dir = input.direction();
    game.moveMagnitude = Math.hypot(dir.x, dir.y);
    movePlayer(game.player, game.world, dir, STEP);
    const gatherResult = updateGather(game, input.gatherHeld(), STEP);
    if (gatherResult === 'chop') audio.play('chop');
    else if (gatherResult === 'done') audio.play('pickup');
    handleCraftKeys();
    stepGame(STEP);
    if (game.screen === SCREEN_OVER || game.screen === SCREEN_WON) screen = game.screen;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    elapsed = now / 1000;
    handleActions();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.drawWorld(game, elapsed);
    const ctx = canvas.getContext('2d');
    const view = renderer.view;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) drawTitleScreen(ctx, game, best);
    else if (screen === SCREEN_PAUSED) {
      drawHud(ctx, game);
      drawPauseScreen(ctx);
    } else if (screen === SCREEN_OVER) {
      drawHud(ctx, game);
      drawGameOverScreen(ctx, game);
    } else if (screen === SCREEN_WON) {
      drawHud(ctx, game);
      drawVictoryScreen(ctx, game);
    } else {
      drawHud(ctx, game);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      game.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Isle. Press Space or click to start.');
  requestAnimationFrame(frame);
}

// A small handle for the automated playtest: state to steer by, nothing more.
window.__ember = {
  game,
  screen() {
    return game.screen;
  },
};

if (shot) runShot(shot);
else runGame();
