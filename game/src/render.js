// Drawing for Lantern Maze: the maze, Pip, the HUD and every screen.
// One job: turn the world's state into pixels on the canvas. It decides
// no rules and keeps no state of its own.
import { PALETTE, TILE } from './config.js';
import { drawMinimap, exploredCount } from './minimap.js';
import { SCREEN_LEVEL_WIN, SCREEN_OVER, SCREEN_PLAY, SCREEN_RUN_WIN, SCREEN_TITLE, levelScoreOf, scoreOf } from './world.js';
import { playerCell } from './player.js';

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function mazeOffset(canvas, cols, rows) {
  const mazeWidth = cols * TILE;
  const mazeHeight = rows * TILE;
  return {
    x: Math.round((canvas.width - mazeWidth) / 2),
    y: Math.round((canvas.height - mazeHeight) / 2) + 14,
  };
}

function drawMazeWalls(ctx, world, offset, time) {
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      const px = offset.x + x * TILE;
      const py = offset.y + y * TILE;
      const wall = world.walls[y * world.cols + x] === 1;
      if (wall) {
        ctx.fillStyle = PALETTE.wall;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = PALETTE.wallTop;
        ctx.fillRect(px, py, TILE, 4);
        continue;
      }
      ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floor : PALETTE.floorAlt;
      ctx.fillRect(px, py, TILE, TILE);
    }
  }
  void time;
}

function drawExitGate(ctx, world, offset, time) {
  const pulse = 0.7 + 0.3 * Math.sin(time * 3);
  const cx = offset.x + (world.exit.x + 0.5) * TILE;
  const cy = offset.y + (world.exit.y + 0.5) * TILE;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, TILE * (0.9 + 0.25 * pulse));
  glow.addColorStop(0, 'rgba(127, 231, 255, 0.85)');
  glow.addColorStop(1, 'rgba(127, 231, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - TILE, cy - TILE, TILE * 2, TILE * 2);
  ctx.strokeStyle = PALETTE.exitGlow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, TILE * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.exitCore;
  ctx.beginPath();
  ctx.arc(cx, cy, TILE * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.exitGlow;
  ctx.font = `bold ${Math.round(TILE * 0.42)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', cx, cy - TILE * 0.62);
}

function drawShard(ctx, shard, offset, time, index) {
  const bob = Math.sin(time * 2.4 + index) * 2;
  const cx = offset.x + (shard.x + 0.5) * TILE;
  const cy = offset.y + (shard.y + 0.5) * TILE + bob;
  ctx.fillStyle = PALETTE.shard;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  ctx.fillStyle = '#fff3d6';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-3, -3, 6, 6);
  ctx.restore();
}

function drawKeyItem(ctx, item, offset) {
  const cx = offset.x + (item.x + 0.5) * TILE;
  const cy = offset.y + (item.y + 0.5) * TILE;
  ctx.strokeStyle = PALETTE.key;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx - 3, cy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 3, cy);
  ctx.lineTo(cx + 11, cy);
  ctx.moveTo(cx + 8, cy);
  ctx.lineTo(cx + 8, cy + 5);
  ctx.moveTo(cx + 11, cy);
  ctx.lineTo(cx + 11, cy + 5);
  ctx.stroke();
}

function drawDoor(ctx, door, offset) {
  if (door.open) return;
  const px = offset.x + door.x * TILE;
  const py = offset.y + door.y * TILE;
  ctx.fillStyle = '#4a2a7a';
  ctx.fillRect(px + 3, py + 2, TILE - 6, TILE - 4);
  ctx.strokeStyle = PALETTE.door;
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 3, py + 2, TILE - 6, TILE - 4);
  ctx.fillStyle = PALETTE.door;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrap(ctx, trap, offset, time) {
  if (!trap.armed) return;
  const cx = offset.x + (trap.x + 0.5) * TILE;
  const cy = offset.y + (trap.y + 0.5) * TILE;
  const spike = 0.8 + 0.2 * Math.sin(time * 5 + trap.x);
  ctx.strokeStyle = PALETTE.trap;
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 3, cy + Math.sin(angle) * 3);
    ctx.lineTo(cx + Math.cos(angle) * 11 * spike, cy + Math.sin(angle) * 11 * spike);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.trap;
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawPip(ctx, world, offset, time) {
  const cx = offset.x + (world.player.x + 0.5) * TILE;
  const cy = offset.y + (world.player.y + 0.5) * TILE;
  const bob = Math.sin(time * 6) * 1.5;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, TILE * 1.1);
  glow.addColorStop(0, 'rgba(255, 157, 60, 0.5)');
  glow.addColorStop(1, 'rgba(255, 157, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - TILE, cy - TILE, TILE * 2, TILE * 2);
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, TILE * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerDark;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 8 + bob);
  ctx.lineTo(cx - 13, cy - 17 + bob);
  ctx.lineTo(cx - 4, cy - 11 + bob);
  ctx.closePath();
  ctx.moveTo(cx + 9, cy - 8 + bob);
  ctx.lineTo(cx + 13, cy - 17 + bob);
  ctx.lineTo(cx + 4, cy - 11 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1c1026';
  ctx.beginPath();
  ctx.arc(cx - 4, cy - 2 + bob, 2, 0, Math.PI * 2);
  ctx.arc(cx + 4, cy - 2 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawFog(ctx, world, offset) {
  ctx.fillStyle = PALETTE.fog;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.explored[y * world.cols + x] === 1) continue;
      ctx.fillRect(offset.x + x * TILE, offset.y + y * TILE, TILE, TILE);
    }
  }
}

function drawHud(ctx, canvas, world) {
  const level = world.level;
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Level ${world.levelIndex + 1}/5 · ${level.name}`, 18, 26);
  const timeText = formatTime(world.timeLeft);
  ctx.fillStyle = world.timeLeft <= 10 ? PALETTE.danger : PALETTE.hud;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`⏱ ${timeText}`, canvas.width / 2, 26);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  const flames = '🔥'.repeat(Math.max(0, world.flames));
  ctx.fillText(`◆ ${world.shardsTotal}   👣 ${world.steps}   🔑 ${world.keysHeld}   ${flames}`, canvas.width - 18, 26);
  if (world.message && world.messageTime > 0) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, canvas.width / 2, 56);
  }
}

function drawPanel(ctx, canvas, title, lines, accent) {
  const w = 560;
  const h = 120 + lines.length * 34;
  const x = (canvas.width - w) / 2;
  const y = (canvas.height - h) / 2;
  ctx.fillStyle = 'rgba(10, 7, 18, 0.88)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, y + 52);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '20px sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2, y + 104 + i * 34);
  });
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px sans-serif';
  ctx.fillText('Press Enter or click to continue', canvas.width / 2, y + h - 26);
}

export function drawTitleScreen(ctx, canvas, world, time) {
  drawMazeWalls(ctx, world, mazeOffset(canvas, world.cols, world.rows), time);
  drawExitGate(ctx, world, mazeOffset(canvas, world.cols, world.rows), time);
  ctx.fillStyle = 'rgba(10, 7, 18, 0.55)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PALETTE.shard;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🔥 LANTERN MAZE', canvas.width / 2, canvas.height / 2 - 130);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '22px sans-serif';
  ctx.fillText("Pip's Ember Run — guide the little lantern fox out of the dark", canvas.width / 2, canvas.height / 2 - 84);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '19px sans-serif';
  const lines = [
    'WASD / arrow keys to walk · click a corridor to walk there',
    'Collect ember shards ◆ · grab brass keys 🔑 to open thorn gates',
    'Thorn traps cost a flame and 5 seconds · the map fills in as you explore',
    'Reach the glowing EXIT gate before the lantern burns out',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2, canvas.height / 2 - 34 + i * 30);
  });
  ctx.fillStyle = PALETTE.good;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press Enter or click to play · 5 levels · M mutes sound', canvas.width / 2, canvas.height / 2 + 108);
}

export function render(ctx, canvas, world, time) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PALETTE.page;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (world.screen === SCREEN_TITLE) {
    drawTitleScreen(ctx, canvas, world, time);
    return;
  }
  const offset = mazeOffset(canvas, world.cols, world.rows);
  drawMazeWalls(ctx, world, offset, time);
  drawExitGate(ctx, world, offset, time);
  world.shards.forEach((shard, i) => {
    if (!shard.taken) drawShard(ctx, shard, offset, time, i);
  });
  world.keys.forEach((item) => {
    if (!item.taken) drawKeyItem(ctx, item, offset);
  });
  world.doors.forEach((door) => drawDoor(ctx, door, offset));
  world.traps.forEach((trap) => drawTrap(ctx, trap, offset, time));
  drawPip(ctx, world, offset, time);
  drawFog(ctx, world, offset);
  if (world.stunFlash > 0) {
    ctx.fillStyle = `rgba(255, 93, 115, ${world.stunFlash * 0.35})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  drawHud(ctx, canvas, world);
  const mapSize = 168;
  drawMinimap(
    ctx,
    world.explored,
    world.walls,
    world.cols,
    world.rows,
    { exit: world.exit, shards: world.shards.filter((s) => !s.taken), keys: world.keys, doors: world.doors },
    playerCell(world.player),
    canvas.width - mapSize - 18,
    canvas.height - mapSize - 18,
    mapSize,
  );
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const seen = exploredCount(world.explored);
  const total = world.cols * world.rows;
  ctx.fillText(`MAP ${Math.round((seen / total) * 100)}% explored`, canvas.width - 18, canvas.height - mapSize - 32);

  if (world.screen === SCREEN_LEVEL_WIN) {
    drawPanel(ctx, canvas, 'Level Clear!', [
      `${world.level.name} — ${formatTime(world.level.seconds - world.timeLeft)} · ${world.levelSteps} steps · ${world.levelShards} shards`,
      `Level score ${levelScoreOf(world)} · Total ${scoreOf(world)}`,
      `Next: ${world.levelIndex + 2 <= 5 ? `Level ${world.levelIndex + 2}` : 'the Moon Gate'}`,
    ], PALETTE.good);
  } else if (world.screen === SCREEN_RUN_WIN) {
    drawPanel(ctx, canvas, '🏆 You Escaped the Maze!', [
      `All 5 levels cleared · ${world.steps} steps · ${world.shardsTotal} ember shards`,
      `Final score ${scoreOf(world)}`,
      'Pip the lantern fox is free — thanks for playing!',
    ], PALETTE.exitGlow);
  } else if (world.screen === SCREEN_OVER) {
    drawPanel(ctx, canvas, 'The Lantern Went Out', [
      world.loseReason || 'Out of time!',
      `Level ${world.levelIndex + 1} · ${world.steps} steps · ${world.shardsTotal} shards`,
      'Press Enter to try this level again',
    ], PALETTE.danger);
  }
  void SCREEN_PLAY;
}
