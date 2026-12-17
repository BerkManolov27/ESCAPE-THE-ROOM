function createInitialState() {
  return {
    started: false,
    escaped: false,
    attempts: 0,
    startTime: null,
    elapsedSeconds: 0,
    activePuzzleId: null,
    player: {
      x: 0,
      y: 1.65,
      z: 4.35,
      yaw: 0,
      pitch: 0,
      radius: 0.42,
      velocityX: 0,
      velocityZ: 0,
      bobPhase: 0,
      cameraBob: 0
    },
    keysPressed: {},
    inventory: [],
    clues: [],
    puzzles: {
      oxygenLog: false,
      powerLog: false,
      navLog: false,
      hatchUnlocked: false
    },
    hatchCode: '549'
  };
}

let gameState = createInitialState();

function resetGameState() {
  gameState = createInitialState();
  return gameState;
}

function addInventoryItem(itemId, itemLabel) {
  if (gameState.inventory.some((item) => item.id === itemId)) return false;
  gameState.inventory.push({ id: itemId, label: itemLabel });
  return true;
}

function markPuzzleSolved(puzzleKey, clueText) {
  gameState.puzzles[puzzleKey] = true;
  if (clueText && !gameState.clues.includes(clueText)) gameState.clues.push(clueText);
}
