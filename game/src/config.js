// EMBER ISLE — shared tuning numbers. One place for every magic number the
// other modules read, so a balance change never means hunting through files.
export const TILE = 40;
export const WORLD_COLS = 48;
export const WORLD_ROWS = 36;
export const WORLD_W = WORLD_COLS * TILE;
export const WORLD_H = WORLD_ROWS * TILE;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// One full day is 120 real seconds: 72 s of daylight (06:00-18:00), 48 s of night.
export const DAY_SECONDS = 120;
export const DAYLIGHT_SECONDS = 72;
export const WIN_DAY = 3;

export const PLAYER_SPEED = 178;
export const PLAYER_RADIUS = 14;
export const SPEAR_RANGE = 82;
export const SPEAR_ARC = 1.15;
export const SPEAR_SWING_SECONDS = 0.28;

export const GATHER_RANGE = 86;
export const GATHER_SECONDS = 0.7;

export const HUNGER_DRAIN_PER_SECOND = 100 / 180;
export const BERRY_FOOD = 28;
export const STARVE_DAMAGE_PER_SECOND = 2;

export const CAMPFIRE_LIGHT = 250;
export const TORCH_LIGHT = 155;
export const PLAYER_LIGHT = 95;
export const CAMPFIRE_HEAL_PER_SECOND = 1.6;
export const SHELTER_HEAL_PER_SECOND = 2.2;

export const STEP = 1 / 60;
export const BEST_KEY = 'ember-isle-best-days';
