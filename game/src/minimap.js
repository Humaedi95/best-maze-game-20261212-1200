// The fog-of-war map for Lantern Maze.
// One job: remember which cells Pip has seen, and draw the minimap that
// fills in as he explores. Knows nothing about the rules.
import { LIGHT_RADIUS, PALETTE } from './config.js';

export function createExplored(cols, rows) {
  return new Uint8Array(cols * rows);
}

function indexOf(cols, x, y) {
  return y * cols + x;
}

/** Reveal the cells around (x, y) inside Pip's lantern light. */
export function revealAround(explored, cols, rows, x, y) {
  for (let dy = -LIGHT_RADIUS; dy <= LIGHT_RADIUS; dy += 1) {
    for (let dx = -LIGHT_RADIUS; dx <= LIGHT_RADIUS; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > LIGHT_RADIUS) continue;
      explored[indexOf(cols, nx, ny)] = 1;
    }
  }
}

export function exploredCount(explored) {
  let count = 0;
  for (let i = 0; i < explored.length; i += 1) count += explored[i];
  return count;
}

/**
 * Draw the minimap: explored floor as pale dots, walls as dark gaps, the
 * exit as a cyan glow, Pip as an orange dot. Unexplored stays blank.
 * `items` is { exit, shards, keys, doors } in cell coordinates.
 */
export function drawMinimap(ctx, explored, walls, cols, rows, items, playerCell, x, y, size) {
  const cell = size / Math.max(cols, rows);
  const w = cols * cell;
  const h = rows * cell;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 6, 16, 0.78)';
  ctx.strokeStyle = 'rgba(244, 234, 216, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(x - 6, y - 6, w + 12, h + 12);
  ctx.fill();
  ctx.stroke();
  for (let cy = 0; cy < rows; cy += 1) {
    for (let cx = 0; cx < cols; cx += 1) {
      if (!explored[indexOf(cols, cx, cy)]) continue;
      if (walls[indexOf(cols, cx, cy)] === 1) continue;
      ctx.fillStyle = 'rgba(220, 205, 255, 0.55)';
      ctx.fillRect(x + cx * cell, y + cy * cell, Math.max(1, cell - 0.5), Math.max(1, cell - 0.5));
    }
  }
  const dot = (cellPos, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (cellPos.x + 0.5) * cell, y + (cellPos.y + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const shard of items.shards) {
    if (explored[indexOf(cols, shard.x, shard.y)]) dot(shard, PALETTE.shard, Math.max(1.5, cell * 0.22));
  }
  for (const door of items.doors) {
    if (door.open) continue;
    dot(door, PALETTE.door, Math.max(2, cell * 0.32));
  }
  dot(items.exit, PALETTE.exitGlow, Math.max(2.5, cell * 0.4));
  dot(playerCell, PALETTE.player, Math.max(2.5, cell * 0.42));
  ctx.restore();
}
