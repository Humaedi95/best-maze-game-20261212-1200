// Level table and shared constants for Lantern Maze.
// One job: the numbers that shape every run. Nothing here draws or moves.
export const TILE = 38;

/** How far (in cells) the lantern light reveals around Pip. */
export const LIGHT_RADIUS = 3;

/** Seconds a thorn trap stuns Pip after it bites. */
export const TRAP_STUN_SECONDS = 1.0;

/** Seconds a thorn trap steals from the clock. */
export const TRAP_TIME_COST = 5;

/** Flames (lives) Pip starts a run with. */
export const START_FLAMES = 3;

/** Cells per second Pip walks. */
export const WALK_CELLS_PER_SECOND = 7;

/**
 * Five levels, each a bigger maze with more to find and less slack.
 * seed pins the maze so a level (and a screenshot) is the same every run.
 */
export const LEVELS = [
  { name: 'Firefly Glade', cols: 11, rows: 11, shards: 5, keys: 1, doors: 1, traps: 3, seconds: 90, seed: 101 },
  { name: 'Moss Hollow', cols: 13, rows: 13, shards: 7, keys: 1, doors: 1, traps: 5, seconds: 120, seed: 202 },
  { name: 'Thorn Thicket', cols: 15, rows: 15, shards: 9, keys: 2, doors: 2, traps: 8, seconds: 150, seed: 303 },
  { name: 'Ember Deep', cols: 17, rows: 15, shards: 11, keys: 2, doors: 2, traps: 11, seconds: 180, seed: 404 },
  { name: 'Moon Gate', cols: 19, rows: 17, shards: 13, keys: 3, doors: 3, traps: 14, seconds: 220, seed: 505 },
];

export const PALETTE = {
  page: '#14101f',
  floor: '#372a55',
  floorAlt: '#2f2347',
  wall: '#191230',
  wallTop: '#5c4a94',
  fog: 'rgba(10, 7, 18, 0.82)',
  exitGlow: '#7fe7ff',
  exitCore: '#e8fbff',
  shard: '#ffb347',
  key: '#ffd94a',
  door: '#b06cff',
  trap: '#ff5d73',
  player: '#ff9d3c',
  playerDark: '#c96a12',
  hud: '#f4ead8',
  hudDim: '#a89cc4',
  danger: '#ff5d73',
  good: '#8dff9e',
};
