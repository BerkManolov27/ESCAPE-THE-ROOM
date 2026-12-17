function setStatus(text, type = 'info') {
  const box = document.getElementById('status-message');
  if (!box) return;
  box.textContent = text;
  box.classList.remove('solved', 'error');
  if (type === 'solved') box.classList.add('solved');
  if (type === 'error') box.classList.add('error');
}

function openEscapePodModal() {
  const modal = document.getElementById('puzzle-modal');
  const title = document.getElementById('puzzle-title');
  const content = document.getElementById('puzzle-content');
  const form = document.getElementById('puzzle-form');
  const input = document.getElementById('puzzle-input');

  gameState.activePuzzleId = 'floor_hatch';
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  title.textContent = 'Последователност за капсулата';
  content.textContent = 'Събери записите за кислорода, реактора и навигацията. Подреди цифрите в този ред, за да активираш капсулата.';
  form.classList.remove('hidden');
  input.value = '';
  modal.classList.remove('hidden');
  input.focus();
}

function closePuzzleModal() {
  const modal = document.getElementById('puzzle-modal');
  const form = document.getElementById('puzzle-form');
  modal.classList.add('hidden');
  form.classList.add('hidden');
  gameState.activePuzzleId = null;

  const canvas = sceneContext.renderer && sceneContext.renderer.domElement;
  if (canvas && gameState.started && !gameState.escaped) {
    lockPointer(canvas);
  }
}

function interactionHint(target) {
  if (!target) return '';

  const hints = {
    floor_hatch: 'Въведи кода за старт',
    oxygen_terminal: 'Прочети телеметрията за кислорода',
    power_terminal: 'Прочети данните за реактора',
    nav_terminal: 'Прочети орбиталния дневник'
  };

  return hints[target.userData.puzzleId] || 'Кликни или натисни E';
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
      openEscapePodModal();
    }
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
  const puzzleForm = document.getElementById('puzzle-form');
  const puzzleInput = document.getElementById('puzzle-input');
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

  // 10, 11, 12. Form events: input, change, submit
  puzzleInput.addEventListener('input', (event) => {
    event.target.value = event.target.value.replace(/[^0-9]/g, '').slice(0, 3);
  });

  puzzleInput.addEventListener('change', (event) => {
    if (event.target.value.length === 3) {
      setStatus('Въведени са 3 цифри. Натисни „Потвърди“.', 'info');
    }
  });

  puzzleForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (gameState.activePuzzleId !== 'floor_hatch') return;

    const res = evaluatePuzzleInteraction('floor_hatch', { code: puzzleInput.value });
    setStatus(res.message, res.type);
    renderUI();

    if (res.ok) {
      closePuzzleModal();
    }
  });

  // 13 & 14. Document / Window events: pointerlockchange и resize
  document.addEventListener('pointerlockchange', () => {
    lastLookX = null;
    lastLookY = null;
    const isLocked = document.pointerLockElement === canvas;
    if (gameState.started && !isLocked && !gameState.activePuzzleId && !gameState.escaped) {
      setStatus('Курсорът е освободен (ESC). Кликни върху сцената за връщане на камерата.', 'info');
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
    setStatus(`Улика: ${itemEl.textContent}`, 'info');
  });

  inventoryList.addEventListener('click', (event) => {
    const itemEl = event.target.closest('li');
    if (!itemEl || !inventoryList.contains(itemEl)) return;
    setStatus(`Предмет в инвентара: ${itemEl.textContent}`, 'info');
  });
}
