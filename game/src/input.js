// Keyboard and mouse input for Lantern Maze.
// One job: turn key presses and clicks into intents the world can use.
// Arrow keys and WASD queue a step; a click on the maze queues a walk
// target. The game never reads the DOM anywhere else.
const KEY_DIRECTIONS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export function createInput(canvas) {
  const input = {
    /** The latest queued step direction, or null. Consumed by the world. */
    direction: null,
    /** The latest clicked maze cell, or null. Consumed by the world. */
    clickCell: null,
    /** True on the frame a confirm key (Enter/Space) was pressed. */
    confirmPressed: false,
    /** True on the frame M was pressed (mute toggle). */
    mutePressed: false,
    /** Translate a client point into a maze cell, set by main.js. */
    pointToCell: null,
  };

  window.addEventListener('keydown', (event) => {
    const direction = KEY_DIRECTIONS[event.code];
    if (direction) {
      input.direction = direction;
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      input.confirmPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyM') input.mutePressed = true;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (!input.pointToCell) return;
    const cell = input.pointToCell(event.clientX, event.clientY);
    if (cell) input.clickCell = cell;
  });

  return input;
}
