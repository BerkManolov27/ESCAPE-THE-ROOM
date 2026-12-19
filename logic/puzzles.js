function canInteractWithPuzzle(puzzleId) {
  if (puzzleId === 'floor_hatch') {
    return gameState.puzzles.computerSolved
      ? { allowed: true }
      : { allowed: false, message: 'Launch authorization is missing. Solve both flight-computer puzzles first.' };
  }
  return { allowed: true };
}

function evaluatePuzzleInteraction(puzzleId, payload = {}) {
  if (puzzleId === 'floor_hatch') {
    const access = canInteractWithPuzzle(puzzleId);
    if (!access.allowed) {
      gameState.attempts += 1;
      return { ok: false, type: 'error', message: access.message };
    }

    gameState.puzzles.hatchUnlocked = true;
    gameState.escaped = true;
    return { ok: true, type: 'solved', message: 'Escape pod launched. You are clear of the ship.' };
  }

  if (puzzleId !== 'flight_computer') {
    gameState.attempts += 1;
    return { ok: false, type: 'error', message: 'This ship system is not responding.' };
  }

  if (payload.stage === 'slide') {
    gameState.puzzles.slideSolved = true;
    addInventoryItem('power_relay', 'Power relay');
    markPuzzleSolved('slideSolved', 'Power relay restored at the flight computer.');
    return { ok: true, type: 'solved', message: 'Power relay aligned. Continue with the navigation calibration.' };
  }

  if (payload.stage === 'alignment' && gameState.puzzles.slideSolved && Number(payload.value) === 72) {
    gameState.puzzles.alignmentSolved = true;
    gameState.puzzles.computerSolved = true;
    addInventoryItem('navigation_array', 'Navigation array');
    markPuzzleSolved('alignmentSolved', 'Navigation array calibrated at the flight computer.');
    return { ok: true, type: 'solved', message: 'Navigation calibrated. Leave the computer and reach the escape pod.' };
  }

  gameState.attempts += 1;
  return { ok: false, type: 'error', message: 'Calibration rejected. Match the target before confirming.' };
}
