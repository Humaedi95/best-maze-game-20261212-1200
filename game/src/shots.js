// The screenshot scenes behind ?shot=start|play|key|win.
// One job: stage a real frame of the game for the camera. Each scene plays
// the real rules forward from a fresh world, steered by a simple autopilot
// (walk the shortest route to the nearest key, shard, then the exit), so
// the frame is what a short game really looks like and the same seed always
// gives the same frame. No scene fakes a state the game cannot reach.
import { findPath, keyOf } from './maze.js';
import { playerCell, setRoute } from './player.js';
import { SCREEN_LEVEL_WIN, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const STEP = 1 / 60;

/** A blank input object: the autopilot walks by route, never by keys. */
function blankInput() {
  return { direction: null, clickCell: null, mutePressed: false, confirmPressed: false };
}

function lockedDoors(world) {
  return world.doors.filter((door) => !door.open);
}

/** Cells the autopilot may not cross yet: locked doors while Pip has no key. */
function blockedDoors(world) {
  if (world.keysHeld > 0) return null;
  return new Set(lockedDoors(world).map((door) => keyOf(door.x, door.y)));
}

/** Shortest route from Pip to `target`, or null. */
function routeTo(world, target) {
  return findPath(world.walls, world.cols, playerCell(world.player), target, blockedDoors(world));
}

/** Length of the shortest route, or Infinity when there is none. */
function routeLength(world, target) {
  const route = routeTo(world, target);
  return route ? route.length : Infinity;
}

/**
 * Pick what the autopilot chases: a key while a gate is locked and Pip has
 * none, then the nearest ember shard, then the glowing exit. With
 * `preferDoor`, a key in hand means heading straight for the nearest locked
 * gate instead of wandering after shards.
 */
function pickTarget(world, preferDoor) {
  if (lockedDoors(world).length > 0 && world.keysHeld === 0) {
    let best = null;
    let bestLength = Infinity;
    for (const item of world.keys) {
      if (item.taken) continue;
      const length = routeLength(world, item);
      if (length < bestLength) {
        bestLength = length;
        best = item;
      }
    }
    if (best) return best;
  }
  if (preferDoor && world.keysHeld > 0 && lockedDoors(world).length > 0) {
    let best = null;
    let bestLength = Infinity;
    for (const door of lockedDoors(world)) {
      const length = routeLength(world, door);
      if (length < bestLength) {
        bestLength = length;
        best = door;
      }
    }
    if (best) return best;
  }
  let best = null;
  let bestLength = Infinity;
  for (const shard of world.shards) {
    if (shard.taken) continue;
    const length = routeLength(world, shard);
    if (length < bestLength) {
      bestLength = length;
      best = shard;
    }
  }
  if (best) return best;
  return world.exit;
}

/** One autopilot step: when Pip stands still, aim him at his next target. */
function autopilot(world, preferDoor) {
  if (world.player.target || world.player.route.length > 0) return;
  const target = pickTarget(world, preferDoor);
  const route = routeTo(world, target);
  if (route) setRoute(world.player, route);
}

/** Run the real rules forward for `seconds` of game time, or until `stop` says so. */
function simulate(world, seconds, stop, preferDoor) {
  const input = blankInput();
  const steps = Math.ceil(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    autopilot(world, preferDoor);
    world.update(STEP, input);
    if (stop && stop(world)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title over level 1. play: mid-run on level 2, map half filled.
 * key: level 3, Pip holding a key one step from a locked thorn gate.
 * win: level 1 cleared, the level-win panel up.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.startRun();
    world.nextLevel();
    simulate(world, 20, (w) => w.levelShards >= 2 && w.timeLeft < w.level.seconds - 15);
    return SCREEN_PLAY;
  }
  if (name === 'key') {
    world.startRun();
    world.nextLevel();
    world.nextLevel();
    simulate(world, 90, (w) => {
      if (w.keysHeld === 0) return false;
      const door = lockedDoors(w)[0];
      if (!door) return false;
      const cell = playerCell(w.player);
      return Math.abs(cell.x - door.x) + Math.abs(cell.y - door.y) === 1;
    }, true);
    return SCREEN_PLAY;
  }
  if (name === 'win') {
    world.startRun();
    simulate(world, 120, (w) => w.screen === SCREEN_LEVEL_WIN);
    return world.screen;
  }
  world.screen = SCREEN_TITLE;
  return SCREEN_TITLE;
}
