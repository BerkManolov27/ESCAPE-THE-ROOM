function canInteractWithPuzzle(puzzleId) {
  if (puzzleId === 'floor_hatch') {
    const recordsFound = ['oxygenLog', 'powerLog', 'navLog'].every((key) => gameState.puzzles[key]);
    return recordsFound
      ? { allowed: true }
      : { allowed: false, message: 'Люкът е без захранване. Намери трите телеметрични записа на станцията.' };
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

    if (String(payload.code || '').trim() !== gameState.hatchCode) {
      gameState.attempts += 1;
      return { ok: false, type: 'error', message: 'Грешен код. Подреди отговорите: O₂ → енергиен контур → орбита.' };
    }

    gameState.puzzles.hatchUnlocked = true;
    gameState.escaped = true;
    return { ok: true, type: 'solved', message: 'Люкът се отваря! Скачаш в спасителната капсула и напускаш станцията.' };
  }

  const records = {
    oxygen_terminal: {
      key: 'oxygenLog',
      item: ['oxygen_record', 'Кислороден запис'],
      clue: 'ЖИВОТОПОДДРЪЖКА · O₂ резерв: 2 + 3 = ? · Първа цифра на кода.',
      message: 'Намерена е телеметрията на кислородната система.'
    },
    power_terminal: {
      key: 'powerLog',
      item: ['power_record', 'Запис от енергийния контур'],
      clue: 'ЕНЕРГИЕН КОНТУР · Сплитане на бобината: 8 ÷ 2 = ? · Втора цифра на кода.',
      message: 'Намерена е телеметрията на енергийния контур.'
    },
    nav_terminal: {
      key: 'navLog',
      item: ['nav_record', 'Орбитален навигационен запис'],
      clue: 'НАВИГАЦИЯ · Последният орбитален вектор е 3² = ? · Трета цифра на кода.',
      message: 'Намерена е телеметрията на навигационния модул.'
    }
  };

  const record = records[puzzleId];
  if (!record) {
    gameState.attempts += 1;
    return { ok: false, type: 'error', message: 'Този обект не отговаря.' };
  }

  if (gameState.puzzles[record.key]) {
    return { ok: true, type: 'info', message: 'Записът вече е добавен към корабния дневник.' };
  }

  addInventoryItem(record.item[0], record.item[1]);
  markPuzzleSolved(record.key, record.clue);
  const allFound = ['oxygenLog', 'powerLog', 'navLog'].every((key) => gameState.puzzles[key]);
  return {
    ok: true,
    type: 'solved',
    message: allFound ? `${record.message} Всички записи са събрани — кодът за люка вече може да бъде въведен.` : record.message
  };
}
