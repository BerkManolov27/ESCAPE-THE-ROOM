let lastFrameTime = 0;

function initGame() {
  const container = document.getElementById('scene-container');
  initScene(container);
  registerGameEvents();
  renderUI();
  setStatus('Натисни „Започни играта“, за да влезеш в обсерваторията.');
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
  if (sceneContext.clockMinuteHand) {
    sceneContext.clockMinuteHand.rotation.z = -(gameState.clockState.minute / 60) * Math.PI * 2;
  }
  if (sceneContext.clockHourHand) {
    sceneContext.clockHourHand.rotation.z =
      -((gameState.clockState.hour + gameState.clockState.minute / 60) / 12) * Math.PI * 2;
  }
  if (sceneContext.globeMesh) sceneContext.globeMesh.rotation.y = 0;
  if (sceneContext.globeWire) sceneContext.globeWire.rotation.y = 0;
  if (sceneContext.lampLight) sceneContext.lampLight.intensity = gameState.lampIntensity;

  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  closePuzzleModal();

  const canvas = sceneContext.renderer && sceneContext.renderer.domElement;
  if (canvas) {
    lockPointer(canvas);
  }

  renderUI();
  setStatus('Изследвай стаята (W A S D + мишка). Открий уликите и отключи вратата.');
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

  if (gameState.escaped) {
    renderUI();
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
  if (clueCount) clueCount.textContent = String(gameState.clues.length);

  inventoryList.innerHTML = '';
  if (gameState.inventory.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.textContent = 'Няма събрани предмети';
    inventoryList.appendChild(emptyLi);
  } else {
    gameState.inventory.forEach((item) => {
      const li = document.createElement('li');
      li.dataset.itemId = item.id;
      li.textContent = item.label;
      inventoryList.appendChild(li);
    });
  }

  cluesList.innerHTML = '';
  gameState.clues.forEach((clue, index) => {
    const li = document.createElement('li');
    li.dataset.clueIndex = String(index);
    li.textContent = clue;
    cluesList.appendChild(li);
  });

  if (gameState.escaped) {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    const solvedCount = Object.values(gameState.puzzles).filter(Boolean).length;
    endSummary.textContent = `Време: ${gameState.elapsedSeconds} сек | Решени механизми: ${solvedCount} | Неуспешни опити: ${gameState.attempts}`;
    endScreen.classList.remove('hidden');
  } else {
    endScreen.classList.add('hidden');
  }
}

window.addEventListener('DOMContentLoaded', initGame);
