// Lumen Tether — keyboard and mouse input.
//
// One object holds everything the loop reads each frame: a movement vector
// from WASD or the arrow keys, a queued pulse (Space or mouse click), and
// the mouse position for the pulse ring. Keys are tracked as a set so
// diagonal movement and holding a key across frames just work.
export function createInput() {
  return {
    keys: new Set(),
    mouseX: 640,
    mouseY: 360,
    pulseQueued: false,
    // Edge-triggered actions the loop consumes once per frame.
    startQueued: false,
    restartQueued: false,
    pauseQueued: false,
    muteQueued: false,
  };
}

// Movement vector from the held keys, normalised to length 1 at most.
export function moveVector(input) {
  const k = input.keys;
  let x = 0;
  let y = 0;
  if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
  if (k.has('KeyW') || k.has('ArrowUp')) y -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

// Attach listeners to the window; the canvas never needs focus itself.
export function attachInput(input) {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'Space') input.pulseQueued = true;
    if (event.code === 'Enter') input.startQueued = true;
    if (event.code === 'KeyR') input.restartQueued = true;
    if (event.code === 'KeyP') input.pauseQueued = true;
    if (event.code === 'KeyM') input.muteQueued = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
  window.addEventListener('mousemove', (event) => {
    const rect = document.getElementById('game').getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  });
  window.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.pulseQueued = true;
    input.startQueued = true;
  });
}
