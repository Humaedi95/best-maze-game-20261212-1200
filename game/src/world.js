// The rules of Lantern Maze: levels, clock, counting and consequences.
// One job: own the state of a run — what is where, what Pip picked up,
// what a wrong turn costs, and when a level is won or lost.
import { LEVELS, START_FLAMES, TRAP_STUN_SECONDS, TRAP_TIME_COST } from './config.js';
import { createRng, shuffled } from './random.js';
import { findPath, generateMaze, isWall, keyOf, openCells } from './maze.js';
import { createExplored, revealAround } from './minimap.js';
import { createPlayer, playerCell, setRoute, updatePlayer } from './player.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_LEVEL_WIN = 'level-win';
export const SCREEN_RUN_WIN = 'run-win';
export const SCREEN_OVER = 'over';

/**
 * Place shards, keys, doors and thorn traps on a fresh maze.
 * Doors sit on the start-to-exit route, so a key is always needed; each key
 * sits on the reachable side of its door, so the run is always winnable.
 */
function placeItems(walls, cols, rows, level, rng) {
  const start = { x: 1, y: 1 };
  const exit = { x: cols - 2, y: rows - 2 };
  const route = findPath(walls, cols, start, exit);
  const taken = new Set([keyOf(start.x, start.y), keyOf(exit.x, exit.y)]);

  const doors = [];
  const doorKeys = new Set();
  const doorSteps = [0.45, 0.62, 0.78];
  for (let i = 0; i < level.doors; i += 1) {
    const at = Math.floor(route.length * doorSteps[i % doorSteps.length]);
    const cell = route[Math.min(route.length - 1, Math.max(2, at))];
    if (taken.has(keyOf(cell.x, cell.y))) continue;
    taken.add(keyOf(cell.x, cell.y));
    doorKeys.add(keyOf(cell.x, cell.y));
    doors.push({ ...cell, open: false });
  }

  const keys = [];
  const free = openCells(walls, cols).filter((cell) => {
    if (taken.has(keyOf(cell.x, cell.y))) return false;
    // Reachable from the start without crossing a locked door.
    return findPath(walls, cols, start, cell, doorKeys) !== null;
  });
  const keySpots = shuffled(rng, free);
  for (let i = 0; i < level.keys && i < keySpots.length; i += 1) {
    keys.push({ ...keySpots[i], taken: false });
    taken.add(keyOf(keySpots[i].x, keySpots[i].y));
  }

  const rest = openCells(walls, cols).filter((cell) => !taken.has(keyOf(cell.x, cell.y)));
  const spots = shuffled(rng, rest);
  const shards = [];
  for (let i = 0; i < level.shards && i < spots.length; i += 1) {
    shards.push({ ...spots[i], taken: false });
    taken.add(keyOf(spots[i].x, spots[i].y));
  }
  const traps = [];
  for (let i = 0; i < level.traps && spots.length > level.shards + i; i += 1) {
    const cell = spots[level.shards + i];
    traps.push({ ...cell, armed: true });
    taken.add(keyOf(cell.x, cell.y));
  }
  return { exit, doors, keys, shards, traps };
}

function loadLevel(world, levelIndex) {
  const level = LEVELS[levelIndex];
  const rng = createRng(level.seed);
  const walls = generateMaze(level.cols, level.rows, rng);
  const items = placeItems(walls, level.cols, level.rows, level, rng);
  world.levelIndex = levelIndex;
  world.level = level;
  world.walls = walls;
  world.cols = level.cols;
  world.rows = level.rows;
  world.exit = items.exit;
  world.doors = items.doors;
  world.keys = items.keys;
  world.shards = items.shards;
  world.traps = items.traps;
  world.player = createPlayer(1, 1);
  world.explored = createExplored(level.cols, level.rows);
  revealAround(world.explored, level.cols, level.rows, 1, 1);
  world.timeLeft = level.seconds;
  world.levelSteps = 0;
  world.levelShards = 0;
  world.stunFlash = 0;
  world.message = '';
  world.messageTime = 0;
}

export function createWorld() {
  const world = {
    screen: SCREEN_TITLE,
    levelIndex: 0,
    level: LEVELS[0],
    walls: null,
    cols: 0,
    rows: 0,
    exit: { x: 0, y: 0 },
    doors: [],
    keys: [],
    shards: [],
    traps: [],
    player: createPlayer(1, 1),
    explored: createExplored(1, 1),
    timeLeft: LEVELS[0].seconds,
    flames: START_FLAMES,
    keysHeld: 0,
    steps: 0,
    levelSteps: 0,
    shardsTotal: 0,
    levelShards: 0,
    bonusTotal: 0,
    timeUsedTotal: 0,
    stunFlash: 0,
    message: '',
    messageTime: 0,
    sound: null,
    /** Start a fresh run from level 1. */
    startRun() {
      this.flames = START_FLAMES;
      this.keysHeld = 0;
      this.steps = 0;
      this.shardsTotal = 0;
      this.bonusTotal = 0;
      this.timeUsedTotal = 0;
      loadLevel(this, 0);
      this.screen = SCREEN_PLAY;
    },
    /** Move on to the next level, or finish the run. */
    nextLevel() {
      if (this.levelIndex + 1 >= LEVELS.length) {
        this.screen = SCREEN_RUN_WIN;
        return;
      }
      this.flames = Math.min(START_FLAMES, this.flames + 1);
      this.keysHeld = 0;
      loadLevel(this, this.levelIndex + 1);
      this.screen = SCREEN_PLAY;
    },
    /** Retry the current level after a loss, keeping the run's totals. */
    retryLevel() {
      this.flames = START_FLAMES;
      loadLevel(this, this.levelIndex);
      this.screen = SCREEN_PLAY;
    },
    doorAt(x, y) {
      return this.doors.find((door) => door.x === x && door.y === y) || null;
    },
    say(text, seconds = 2.2) {
      this.message = text;
      this.messageTime = seconds;
    },
    /** One tick of play: move Pip, run the clock, apply what he stepped on. */
    update(dt, input) {
      if (this.messageTime > 0) this.messageTime = Math.max(0, this.messageTime - dt);
      if (this.stunFlash > 0) this.stunFlash = Math.max(0, this.stunFlash - dt);
      if (this.screen !== SCREEN_PLAY) return;
      if (input.mutePressed) {
        input.mutePressed = false;
        if (this.sound) this.sound.enabled = !this.sound.enabled;
      }

      if (input.clickCell) {
        const from = playerCell(this.player);
        const route = findPath(this.walls, this.cols, from, input.clickCell);
        if (route) setRoute(this.player, route);
        input.clickCell = null;
      }
      const want = input.direction;
      input.direction = null;

      const canPassDoor = this.keysHeld > 0;
      const stepped = updatePlayer(
        this.player,
        dt,
        this.walls,
        this.cols,
        want,
        canPassDoor,
        (x, y) => this.doorAt(x, y),
      );
      if (stepped > 0) {
        this.steps += stepped;
        this.levelSteps += stepped;
        if (this.sound) this.sound.step();
      }
      const cell = playerCell(this.player);
      if (stepped > 0) {
        this.collectAt(cell);
        revealAround(this.explored, this.cols, this.rows, cell.x, cell.y);
      }

      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.loseRun('The lantern went out — out of time!');
        return;
      }
      if (cell.x === this.exit.x && cell.y === this.exit.y) {
        this.winLevel();
      }
    },
    /** Pickups, doors and traps on Pip's cell. Runs once per arrival. */
    collectAt(cell) {
      const key = keyOf(cell.x, cell.y);
      for (const shard of this.shards) {
        if (!shard.taken && keyOf(shard.x, shard.y) === key) {
          shard.taken = true;
          this.shardsTotal += 1;
          this.levelShards += 1;
          if (this.sound) this.sound.coin();
          this.say('Ember shard! +100');
        }
      }
      for (const item of this.keys) {
        if (!item.taken && keyOf(item.x, item.y) === key) {
          item.taken = true;
          this.keysHeld += 1;
          if (this.sound) this.sound.key();
          this.say('Brass key! It opens a thorn gate.');
        }
      }
      const door = this.doorAt(cell.x, cell.y);
      if (door && !door.open && this.keysHeld > 0) {
        door.open = true;
        this.keysHeld -= 1;
        if (this.sound) this.sound.door();
        this.say('The thorn gate swings open!');
      }
      for (const trap of this.traps) {
        if (trap.armed && keyOf(trap.x, trap.y) === key) {
          trap.armed = false;
          this.flames -= 1;
          this.timeLeft = Math.max(0, this.timeLeft - TRAP_TIME_COST);
          this.player.stun = TRAP_STUN_SECONDS;
          this.stunFlash = 0.6;
          if (this.sound) this.sound.trap();
          if (this.flames <= 0) {
            this.loseRun('The thorns snuffed your last flame!');
          } else {
            this.say(`Thorns! −1 flame, −${TRAP_TIME_COST}s`);
          }
        }
      }
    },
    winLevel() {
      const bonus = Math.round(this.timeLeft) * 10;
      this.bonusTotal += bonus;
      this.timeUsedTotal += this.level.seconds - this.timeLeft;
      if (this.sound) this.sound.win();
      this.levelBonus = bonus;
      if (this.levelIndex + 1 >= LEVELS.length) {
        this.screen = SCREEN_RUN_WIN;
      } else {
        this.screen = SCREEN_LEVEL_WIN;
      }
    },
    loseRun(reason) {
      if (this.sound) this.sound.lose();
      this.loseReason = reason;
      this.screen = SCREEN_OVER;
    },
  };
  loadLevel(world, 0);
  return world;
}

/** Total score: every ember shard is 100, plus the time bonus banked per level. */
export function scoreOf(world) {
  return world.shardsTotal * 100 + world.bonusTotal;
}

export function levelScoreOf(world) {
  return world.levelShards * 100 + (world.levelBonus || 0);
}
