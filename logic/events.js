function setStatus(text, type = 'info') {
  const box = document.getElementById('status-message');
  if (!box) return;
  box.textContent = text;
  box.classList.remove('solved', 'error');
  if (type === 'solved') box.classList.add('solved');
  if (type === 'error') box.classList.add('error');
}

function openFlightComputerModal() {
  const modal = document.getElementById('puzzle-modal');
  const title = document.getElementById('puzzle-title');
  const content = document.getElementById('puzzle-content');
  gameState.activePuzzleId = 'flight_computer';
  gameState.player.x = 0;
  gameState.player.y = 1.25;
  gameState.player.z = 1.75;
  gameState.player.yaw = 0;
  gameState.player.pitch = 0;
  gameState.player.velocityX = 0;
  gameState.player.velocityZ = 0;
  sceneContext.camera.position.set(gameState.player.x, gameState.player.y, gameState.player.z);
  sceneContext.camera.rotation.set(0, 0, 0);
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  title.textContent = 'Flight computer';
  content.replaceChildren();
  buildComputerPuzzle(content);
  modal.classList.remove('hidden');
}

function closePuzzleModal() {
  const modal = document.getElementById('puzzle-modal');
  modal.classList.add('hidden');
  gameState.activePuzzleId = null;
  gameState.player.y = 1.65;
  if (sceneContext.camera) sceneContext.camera.position.y = gameState.player.y;

  const canvas = sceneContext.renderer && sceneContext.renderer.domElement;
  if (canvas && gameState.started && !gameState.escaped) {
    lockPointer(canvas);
  }
}

function buildComputerPuzzle(container) {
  if (gameState.puzzles.computerSolved) {
    const complete = document.createElement('p');
    complete.className = 'puzzle-intro';
    complete.textContent = 'All flight systems are online. The escape pod is ready at the far end of the ship.';
    container.appendChild(complete);
    return;
  }

  if (gameState.puzzles.slideSolved) {
    buildAlignmentPuzzle(container);
    return;
  }

  buildSlidingPuzzle(container);
}

function buildSlidingPuzzle(container) {
  const intro = document.createElement('p');
  intro.className = 'puzzle-intro';
  intro.textContent = 'Restore the power relay. Slide the tiles into sequence to reconnect the ship systems.';

  const meta = document.createElement('div');
  meta.className = 'puzzle-meta';
  meta.innerHTML = '<span><b class="live-dot"></b> MANUAL CONTROL</span><span id="slide-moves">MOVES 0</span>';

  const board = document.createElement('div');
  board.className = 'slide-board';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Sliding tile puzzle');

  const solved = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  const tiles = solved.slice();
  let blankIndex = 8;
  let moves = 0;
  const neighbours = (index) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    return [
      row > 0 ? index - 3 : -1,
      row < 2 ? index + 3 : -1,
      col > 0 ? index - 1 : -1,
      col < 2 ? index + 1 : -1
    ].filter((value) => value >= 0);
  };

  // Start from a guaranteed-solvable state by applying legal moves from solved.
  let previous = -1;
  for (let step = 0; step < 34; step += 1) {
    const options = neighbours(blankIndex).filter((value) => value !== previous);
    const choice = options[Math.floor(Math.random() * options.length)];
    [tiles[blankIndex], tiles[choice]] = [tiles[choice], tiles[blankIndex]];
    previous = blankIndex;
    blankIndex = choice;
  }

  const renderBoard = () => {
    board.replaceChildren();
    tiles.forEach((value, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = value === 0 ? 'slide-tile empty' : 'slide-tile';
      tile.dataset.index = String(index);
      tile.setAttribute('aria-label', value === 0 ? 'Empty bay' : `Tile ${value}`);
      if (value !== 0) {
        tile.innerHTML = `<span>${value}</span><small>${['SYS', 'NAV', 'PWR', 'LIFE', 'POD', 'COM', 'AIR', 'CORE'][value - 1]}</small>`;
      }
      board.appendChild(tile);
    });
  };

  board.addEventListener('click', (event) => {
    const tile = event.target.closest('.slide-tile');
    if (!tile) return;
    const index = Number(tile.dataset.index);
    if (!neighbours(blankIndex).includes(index)) return;
    [tiles[blankIndex], tiles[index]] = [tiles[index], tiles[blankIndex]];
    blankIndex = index;
    moves += 1;
    const movesEl = document.getElementById('slide-moves');
    if (movesEl) movesEl.textContent = `MOVES ${moves}`;
    renderBoard();
    if (tiles.every((value, tileIndex) => value === solved[tileIndex])) {
      const result = evaluatePuzzleInteraction('flight_computer', { stage: 'slide' });
      setStatus(result.message, result.type);
      renderUI();
      if (result.ok) {
        container.replaceChildren();
        buildComputerPuzzle(container);
      }
    }
  });

  const hint = document.createElement('div');
  hint.className = 'puzzle-hint';
  hint.innerHTML = '<span class="hint-line"></span><span>SLIDE ADJACENT TILES INTO ORDER</span><span class="hint-line"></span>';
  container.append(intro, meta, board, hint);
  renderBoard();
}

function buildAlignmentPuzzle(container) {
  const intro = document.createElement('p');
  intro.className = 'puzzle-intro';
  intro.textContent = 'Calibrate the navigation array. Drag the control until the signal locks at 72, then confirm.';

  const meta = document.createElement('div');
  meta.className = 'puzzle-meta';
  meta.innerHTML = '<span><b class="live-dot"></b> NAVIGATION CALIBRATION</span><span id="alignment-readout">SIGNAL 50</span>';

  const track = document.createElement('div');
  track.className = 'alignment-control';
  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = '100';
  range.value = '50';
  range.setAttribute('aria-label', 'Navigation signal alignment');
  range.className = 'alignment-range';
  range.addEventListener('input', () => {
    const readout = document.getElementById('alignment-readout');
    if (readout) readout.textContent = `SIGNAL ${range.value}`;
    track.style.setProperty('--signal-position', `${range.value}%`);
  });
  track.style.setProperty('--signal-position', `${range.value}%`);
  track.appendChild(range);

  const confirm = document.createElement('button');
  confirm.type = 'button';
  confirm.className = 'puzzle-confirm';
  confirm.textContent = 'Lock navigation signal';
  confirm.addEventListener('click', () => {
    const result = evaluatePuzzleInteraction('flight_computer', {
      stage: 'alignment',
      value: range.value
    });
    setStatus(result.message, result.type);
    renderUI();
    if (result.ok) {
      container.replaceChildren();
      const complete = document.createElement('p');
      complete.className = 'puzzle-intro';
      complete.textContent = 'Navigation calibrated. Leave the pilot seat and run to the escape pod.';
      const leave = document.createElement('button');
      leave.type = 'button';
      leave.className = 'puzzle-confirm';
      leave.textContent = 'Leave the computer';
      leave.addEventListener('click', closePuzzleModal);
      container.append(complete, leave);
    }
  });

  const hint = document.createElement('div');
  hint.className = 'puzzle-hint';
  hint.innerHTML = '<span class="hint-line"></span><span>DRAG TO TARGET 72</span><span class="hint-line"></span>';
  container.append(intro, meta, track, confirm, hint);
}

function interactionHint(target) {
  if (!target) return '';

  const hints = {
    flight_computer: 'Sit down and restore the ship systems',
    floor_hatch: 'Enter the escape pod'
  };

  return hints[target.userData.puzzleId] || 'Click or press E';
}

function updateInteractionPrompt() {
  const prompt = document.getElementById('interaction-prompt');
  const crosshair = document.getElementById('crosshair');
  if (!prompt || !crosshair) return;

  const target = gameState.started && !gameState.escaped && !gameState.activePuzzleId
    ? getTargetedObject()
    : null;
  prompt.replaceChildren();
  prompt.classList.toggle('visible', Boolean(target));
  crosshair.classList.toggle('active', Boolean(target));
  if (!target) return;

  const key = document.createElement('kbd');
  key.textContent = 'E / CLICK';
  const label = document.createElement('span');
  label.textContent = ` ${target.userData.title} · ${interactionHint(target)}`;
  prompt.append(key, label);
}

function interactWithTarget(target) {
  if (!target) return;

  const puzzleId = target.userData.puzzleId;
  if (puzzleId === 'floor_hatch') {
    const check = canInteractWithPuzzle(puzzleId);
    if (!check.allowed) {
      gameState.attempts += 1;
      setStatus(check.message, 'error');
    } else {
      const result = evaluatePuzzleInteraction('floor_hatch');
      setStatus(result.message, result.type);
      renderUI();
    }
    return;
  }

  if (puzzleId === 'flight_computer') {
    openFlightComputerModal();
    return;
  }

  const result = evaluatePuzzleInteraction(puzzleId);
  setStatus(result.message, result.type);
  renderUI();
}

function registerGameEvents() {
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const closeModalBtn = document.getElementById('close-puzzle-btn');
  const canvas = sceneContext.renderer.domElement;
  let lastLookX = null;
  let lastLookY = null;

  // 1. Click върху старт бутон и 3D сцена
  startBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    startOrRestartGame();
  });

  restartBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    startOrRestartGame();
  });

  closeModalBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    closePuzzleModal();
  });

  canvas.addEventListener('click', (event) => {
    if (!gameState.started || gameState.escaped) return;

    if (document.pointerLockElement !== canvas && event.target === canvas) {
      lockPointer(canvas);
    }

    interactWithTarget(getTargetedObject());
  });

  // Keep the browser context menu from interrupting the room controls.
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
  canvas.addEventListener('pointerleave', () => {
    lastLookX = null;
    lastLookY = null;
  });

  // 5 & 6. Keyboard events: keydown и keyup
  window.addEventListener('keydown', (event) => {
    gameState.keysPressed[event.code] = true;
    gameState.player.holdAlt = event.altKey;
    gameState.player.holdKeyE = Boolean(gameState.keysPressed['KeyE']);

    if (!gameState.started || gameState.escaped) return;

    if (gameState.activePuzzleId) {
      if (event.code === 'Escape') {
        closePuzzleModal();
      }
      return;
    }

    if (event.code === 'KeyE' && !event.repeat) {
      interactWithTarget(getTargetedObject());
      return;
    }

  });

  window.addEventListener('keyup', (event) => {
    gameState.keysPressed[event.code] = false;
    gameState.player.holdAlt = event.altKey;
    gameState.player.holdKeyE = Boolean(gameState.keysPressed['KeyE']);
  });

  // Mouse motion looks around the station.
  window.addEventListener('pointermove', (event) => {
    if (!gameState.started || gameState.escaped || gameState.activePuzzleId) return;

    if (document.pointerLockElement === canvas) {
      updateCameraRotation(event.movementX || 0, event.movementY || 0);
      lastLookX = null;
      lastLookY = null;
    } else if (event.target === canvas) {
      if (lastLookX !== null && lastLookY !== null) {
        updateCameraRotation(event.clientX - lastLookX, event.clientY - lastLookY);
      }
      lastLookX = event.clientX;
      lastLookY = event.clientY;
    } else {
      lastLookX = null;
      lastLookY = null;
    }

  });

  // 13 & 14. Document / Window events: pointerlockchange и resize
  document.addEventListener('pointerlockchange', () => {
    lastLookX = null;
    lastLookY = null;
    const isLocked = document.pointerLockElement === canvas;
    if (gameState.started && !isLocked && !gameState.activePuzzleId && !gameState.escaped) {
      setStatus('Pointer released (ESC). Click the deck to resume camera control.', 'info');
    }
  });

  window.addEventListener('resize', () => {
    if (!sceneContext.camera || !sceneContext.renderer) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    sceneContext.camera.aspect = width / height;
    sceneContext.camera.updateProjectionMatrix();
    sceneContext.renderer.setSize(width, height);
  });

  setupPropagationDemo();
  setupEventDelegation();
}

function setupPropagationDemo() {
  const modal = document.getElementById('puzzle-modal');
  const card = document.getElementById('puzzle-card');

  // Capturing фаза: прихваща събитието на път надолу към вътрешните елементи
  modal.addEventListener(
    'click',
    (event) => {
      if (event.target === modal) {
        closePuzzleModal();
      }
    },
    { capture: true }
  );

  // Bubbling фаза: клик вътре в картата не затваря модалния прозорец
  card.addEventListener(
    'click',
    (event) => {
      event.stopPropagation();
    },
    { capture: false }
  );
}

function setupEventDelegation() {
  const cluesList = document.getElementById('clues-list');
  const inventoryList = document.getElementById('inventory-list');

  cluesList.addEventListener('click', (event) => {
    const itemEl = event.target.closest('li');
    if (!itemEl || !cluesList.contains(itemEl)) return;
    setStatus(`Mission objective: ${itemEl.textContent}`, 'info');
  });

  inventoryList.addEventListener('click', (event) => {
    const itemEl = event.target.closest('li');
    if (!itemEl || !inventoryList.contains(itemEl)) return;
    setStatus(`System restored: ${itemEl.textContent}`, 'info');
  });
}
