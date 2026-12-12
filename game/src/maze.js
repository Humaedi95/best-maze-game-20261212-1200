// Maze carving and pathfinding for Lantern Maze.
// One job: turn a seed into a perfect maze (one route between any two cells)
// and find routes through it. Knows nothing about drawing or rules.
import { shuffled } from './random.js';

/** The four compass steps, as [dx, dy]. */
export const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function keyOf(x, y) {
  return `${x},${y}`;
}

/**
 * Carve a maze of `cols` x `rows` cells (both odd) with a recursive
 * backtracker. Returns walls as a Uint8Array, 1 = wall, 0 = open floor.
 * The outer border stays walled; cell (1,1) is the start corner and
 * (cols-2, rows-2) the far corner where the exit goes.
 */
export function generateMaze(cols, rows, rng) {
  const walls = new Uint8Array(cols * rows).fill(1);
  const at = (x, y) => y * cols + x;
  const stack = [[1, 1]];
  walls[at(1, 1)] = 0;
  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRECTIONS) {
      const nx = cx + dx * 2;
      const ny = cy + dy * 2;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && walls[at(nx, ny)] === 1) {
        options.push([nx, ny, cx + dx, cy + dy]);
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = shuffled(rng, options)[0];
    walls[at(pick[2], pick[3])] = 0;
    walls[at(pick[0], pick[1])] = 0;
    stack.push([pick[0], pick[1]]);
  }
  return walls;
}

export function isWall(walls, cols, x, y) {
  if (x < 0 || y < 0 || x >= cols) return true;
  const rows = walls.length / cols;
  if (y >= rows) return true;
  return walls[y * cols + x] === 1;
}

/**
 * Breadth-first route from `from` to `to` over open cells, or null when no
 * route exists. `blocked` is an optional Set of "x,y" keys treated as walls
 * (used to keep a key on the reachable side of a locked door).
 * Returns the list of cells after `from`, up to and including `to`.
 */
export function findPath(walls, cols, from, to, blocked) {
  const rows = walls.length / cols;
  const startKey = keyOf(from.x, from.y);
  const goalKey = keyOf(to.x, to.y);
  if (startKey === goalKey) return [];
  const cameFrom = new Map([[startKey, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const [dx, dy] of DIRECTIONS) {
      const nx = cell.x + dx;
      const ny = cell.y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (walls[ny * cols + nx] === 1) continue;
      const key = keyOf(nx, ny);
      if (blocked && blocked.has(key)) continue;
      if (cameFrom.has(key)) continue;
      cameFrom.set(key, cell);
      if (key === goalKey) {
        const path = [{ x: nx, y: ny }];
        let cursor = cell;
        while (cursor !== null && !(cursor.x === from.x && cursor.y === from.y)) {
          path.unshift(cursor);
          cursor = cameFrom.get(keyOf(cursor.x, cursor.y));
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/** Every open cell of the maze, as {x, y} objects. */
export function openCells(walls, cols) {
  const rows = walls.length / cols;
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (walls[y * cols + x] === 0) cells.push({ x, y });
    }
  }
  return cells;
}
