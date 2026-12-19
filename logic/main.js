let lastFrameTime = 0;

function initGame() {
  const container = document.getElementById('scene-container');
  initScene(container);
  registerGameEvents();
  renderUI();
  setStatus('Press “Enter the ship” to begin the escape protocol.');
  lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function startOrRestartGame() {
  resetGameState();
  gameState.started = true;
  gameState.startTime = performance.now();

  if (sceneContext.camera) {
    sceneContext.camera.position.set(gameState.player.x, gameState.player.y, gameState.player.z);
    sceneContext.camera.rotation.set(0, 0, 0);
  }
  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  closePuzzleModal();

  const canvas = sceneContext.renderer && sceneContext.renderer.domElement;
  if (canvas) {
    lockPointer(canvas);
  }

  renderUI();
  setStatus('Sit at the flight computer, restore the ship systems, then run to the escape pod.');
}

function gameLoop(timestamp) {
  const deltaSeconds = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
  lastFrameTime = timestamp;

  updatePlayerMovement(deltaSeconds);
  updateSceneEffects(timestamp / 1000);
  updateInteractionPrompt();

  if (gameState.started && !gameState.escaped && gameState.startTime) {
    gameState.elapsedSeconds = Math.floor((timestamp - gameState.startTime) / 1000);
  }

  if (sceneContext.renderer && sceneContext.scene && sceneContext.camera) {
    sceneContext.renderer.render(sceneContext.scene, sceneContext.camera);
  }

  requestAnimationFrame(gameLoop);
}

function renderUI() {
  const inventoryList = document.getElementById('inventory-list');
  const cluesList = document.getElementById('clues-list');
  const endScreen = document.getElementById('end-screen');
  const endSummary = document.getElementById('end-summary');

  const inventoryCount = document.getElementById('inventory-count');
  const clueCount = document.getElementById('clue-count');
  if (inventoryCount) inventoryCount.textContent = String(gameState.inventory.length);
  inventoryList.innerHTML = '';
  if (gameState.inventory.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.textContent = 'No systems restored';
    inventoryList.appendChild(emptyLi);
  } else {
    gameState.inventory.forEach((item) => {
      const li = document.createElement('li');
      li.dataset.itemId = item.id;
      li.textContent = item.label;
      inventoryList.appendChild(li);
    });
  }

  const objectives = [
    { label: 'Restore the power relay', complete: gameState.puzzles.slideSolved },
    { label: 'Calibrate navigation', complete: gameState.puzzles.computerSolved },
    { label: 'Reach the escape pod', complete: gameState.escaped }
  ];
  cluesList.innerHTML = '';
  objectives.forEach((objective, index) => {
    const li = document.createElement('li');
    li.dataset.clueIndex = String(index);
    li.textContent = `${objective.complete ? '✓' : '○'} ${objective.label}`;
    cluesList.appendChild(li);
  });
  if (clueCount) {
    clueCount.textContent = `${objectives.filter((objective) => objective.complete).length}/${objectives.length}`;
  }

  if (gameState.escaped) {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    const solvedCount = objectives.filter((objective) => objective.complete).length;
    endSummary.textContent = `Time: ${gameState.elapsedSeconds}s | Objectives complete: ${solvedCount}/3 | Failed attempts: ${gameState.attempts}`;
    endScreen.classList.remove('hidden');
  } else {
    endScreen.classList.add('hidden');
  }
}

window.addEventListener('DOMContentLoaded', initGame);
