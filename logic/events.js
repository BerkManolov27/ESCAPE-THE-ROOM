function setStatus(text, type = 'info') {
  const box = document.getElementById('status-message');
  if (!box) return;
  box.textContent = text;
  box.classList.remove('solved', 'error');
  if (type === 'solved') box.classList.add('solved');
  if (type === 'error') box.classList.add('error');
}

function openSafeModal() {
  const modal = document.getElementById('puzzle-modal');
  const title = document.getElementById('puzzle-title');
  const content = document.getElementById('puzzle-content');
  const form = document.getElementById('puzzle-form');
  const input = document.getElementById('puzzle-input');

  gameState.activePuzzleId = 'safe_box';
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  title.textContent = 'Сейф с кодов панел';
  content.textContent = 'Въведи трицифрения код, събран от уликите в стаята.';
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
    wall_clock: 'Колелце / ↑ ↓',
    desk_lamp: 'Колелце за яркост',
    globe: 'Кликни, за да завъртиш',
    music_box: 'Клавиши 1 → 3 → 2',
    safe_box: 'Кликни, за да въведеш кода'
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
  key.textContent = ['wall_clock', 'desk_lamp', 'globe', 'music_box'].includes(target.userData.puzzleId)
    ? 'E'
    : 'E / CLICK';
  const label = document.createElement('span');
  label.textContent = ` ${target.userData.title} · ${interactionHint(target)}`;
  prompt.append(key, label);
}

function interactWithTarget(target) {
  if (!target) return;

  const puzzleId = target.userData.puzzleId;
  if (puzzleId === 'safe_box') {
    const check = canInteractWithPuzzle(puzzleId);
    if (!check.allowed) {
      gameState.attempts += 1;
      setStatus(check.message, 'error');
    } else {
      openSafeModal();
    }
    return;
  }

  if (puzzleId === 'wall_clock' || puzzleId === 'music_box') {
    setStatus(`${target.userData.title}: ${interactionHint(target)}`, 'info');
    return;
  }

  const payload = puzzleId === 'globe' ? { deltaAngle: 0.72 } : {};
  const result = evaluatePuzzleInteraction(puzzleId, payload);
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

  // Wheel adjusts the currently targeted mechanism.
  window.addEventListener(
    'wheel',
    (event) => {
      if (!gameState.started || gameState.escaped || gameState.activePuzzleId) return;

      const targeted = getTargetedObject();
      if (!targeted) return;

      if (targeted.userData.puzzleId === 'wall_clock') {
        const step = event.deltaY > 0 ? 5 : -5;
        const res = evaluatePuzzleInteraction('wall_clock', { minuteDelta: step });
        setStatus(res.message, res.type);
        renderUI();
      } else if (targeted.userData.puzzleId === 'desk_lamp') {
        const delta = event.deltaY < 0 ? 0.2 : -0.2;
        const res = evaluatePuzzleInteraction('desk_lamp', { wheelDelta: delta });
        setStatus(res.message, res.type);
        renderUI();
      } else if (targeted.userData.puzzleId === 'globe') {
        const deltaAngle = event.deltaY > 0 ? 0.32 : -0.32;
        const res = evaluatePuzzleInteraction('globe', { deltaAngle });
        setStatus(res.message, res.type);
        renderUI();
      }
    },
    { passive: true }
  );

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

    // Последователност за музикалната кутия (1 -> 3 -> 2)
    if (['Digit1', 'Digit2', 'Digit3'].includes(event.code)) {
      const targeted = getTargetedObject();
      if (targeted && targeted.userData.puzzleId === 'music_box') {
        const res = evaluatePuzzleInteraction('music_box', { keyCode: event.code });
        setStatus(res.message, res.type);
        renderUI();
      }
    }

    // Стрелки за часовата стрелка на стенен часовник
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      const targeted = getTargetedObject();
      if (targeted && targeted.userData.puzzleId === 'wall_clock') {
        event.preventDefault();
        const hourDelta = event.code === 'ArrowUp' ? 1 : -1;
        const res = evaluatePuzzleInteraction('wall_clock', { hourDelta });
        setStatus(res.message, res.type);
        renderUI();
      }
    }
  });

  window.addEventListener('keyup', (event) => {
    gameState.keysPressed[event.code] = false;
    gameState.player.holdAlt = event.altKey;
    gameState.player.holdKeyE = Boolean(gameState.keysPressed['KeyE']);
  });

  // Mouse motion looks around; globe rotation uses clicks or the wheel.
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

    // Проверка за задържан поглед върху картината „Затъмнението“
    const targeted = getTargetedObject();
    if (targeted && targeted.userData.puzzleId === 'painting') {
      if (!gameState.pointerHoverStart) {
        gameState.pointerHoverStart = performance.now();
      } else if (
        performance.now() - gameState.pointerHoverStart >= 1500 &&
        !gameState.puzzles.paintingRevealed
      ) {
        const res = evaluatePuzzleInteraction('painting');
        setStatus(res.message, res.type);
        renderUI();
      }
    } else {
      gameState.pointerHoverStart = null;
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
    if (gameState.activePuzzleId !== 'safe_box') return;

    const res = evaluatePuzzleInteraction('safe_box', { code: puzzleInput.value });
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
