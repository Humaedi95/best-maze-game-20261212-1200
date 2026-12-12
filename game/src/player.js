// Pip, the lantern fox: smooth grid movement for Lantern Maze.
// One job: walk. Pip glides cell to cell, follows a clicked route, and
// reports each step he takes. He knows nothing about shards or doors.
import { WALK_CELLS_PER_SECOND } from './config.js';
import { isWall } from './maze.js';

export function createPlayer(x, y) {
  return {
    /** Current cell, as floats while gliding between cells. */
    x,
    y,
    /** The cell Pip is walking toward, or null when standing still. */
    target: null,
    /** Queued route from a mouse click, cells after the current one. */
    route: [],
    /** Seconds left of the post-trap stun; 0 when Pip can walk. */
    stun: 0,
  };
}

function cellOf(player) {
  return { x: Math.round(player.x), y: Math.round(player.y) };
}

/** Is `cell` a floor Pip may enter (open, or a door he has the key for)? */
function enterable(walls, cols, cell, canPassDoor, doorAt) {
  if (isWall(walls, cols, cell.x, cell.y)) return false;
  const door = doorAt(cell.x, cell.y);
  if (door && !door.open && !canPassDoor) return false;
  return true;
}

/**
 * Advance Pip by `dt` seconds. `want` is a step direction [dx, dy] or null,
 * `canPassDoor` says whether a locked door may be entered this step.
 * Returns the number of cells Pip finished entering this frame (0 or 1).
 */
export function updatePlayer(player, dt, walls, cols, want, canPassDoor, doorAt) {
  if (player.stun > 0) {
    player.stun = Math.max(0, player.stun - dt);
    return 0;
  }
  if (!player.target) {
    const cell = cellOf(player);
    let next = null;
    if (player.route.length > 0) {
      const step = player.route[0];
      if (enterable(walls, cols, step, canPassDoor, doorAt)) next = step;
      else player.route = [];
    } else if (want) {
      const step = { x: cell.x + want[0], y: cell.y + want[1] };
      if (enterable(walls, cols, step, canPassDoor, doorAt)) next = step;
    }
    if (next) player.target = next;
  }
  if (!player.target) return 0;
  const speed = WALK_CELLS_PER_SECOND * dt;
  const dx = player.target.x - player.x;
  const dy = player.target.y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= speed) {
    player.x = player.target.x;
    player.y = player.target.y;
    player.target = null;
    if (player.route.length > 0) player.route.shift();
    return 1;
  }
  player.x += (dx / distance) * speed;
  player.y += (dy / distance) * speed;
  return 0;
}

/** Queue a mouse-click route (cells after Pip's current cell). */
export function setRoute(player, route) {
  player.route = route ? route.slice() : [];
  player.target = null;
}

export function playerCell(player) {
  return cellOf(player);
}
