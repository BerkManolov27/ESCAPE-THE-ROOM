function lockPointer(targetElement) {
  if (!targetElement || document.pointerLockElement === targetElement) return;
  if (targetElement.requestPointerLock) {
    // Pointer lock can be rejected by browsers when the user has not granted
    // permission yet. Keep the game usable in that case and let the next
    // click try again.
    try {
      const request = targetElement.requestPointerLock();
      if (request && typeof request.catch === 'function') {
        request.catch(() => {});
      }
    } catch (error) {
      // Some browsers throw synchronously when pointer lock is unavailable.
    }
  }
}

function updateCameraRotation(movementX, movementY) {
  const sensitivity = 0.0025;
  const maxPitch = Math.PI / 2 - 0.08;

  gameState.player.yaw -= movementX * sensitivity;
  gameState.player.pitch -= movementY * sensitivity;
  gameState.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, gameState.player.pitch));

  if (sceneContext.camera) {
    sceneContext.camera.rotation.y = gameState.player.yaw;
    sceneContext.camera.rotation.x = gameState.player.pitch;
  }
}

function updatePlayerMovement(deltaSeconds) {
  const player = gameState.player;
  if (!gameState.started || gameState.escaped || gameState.activePuzzleId) {
    player.velocityX = 0;
    player.velocityZ = 0;
    player.cameraBob *= 0.8;
    return;
  }

  const speed = gameState.keysPressed['ShiftLeft'] || gameState.keysPressed['ShiftRight'] ? 5.2 : 3.2;
  const forwardInput =
    (gameState.keysPressed['KeyW'] ? 1 : 0) - (gameState.keysPressed['KeyS'] ? 1 : 0);
  const rightInput =
    (gameState.keysPressed['KeyD'] ? 1 : 0) - (gameState.keysPressed['KeyA'] ? 1 : 0);

  const sinYaw = Math.sin(player.yaw);
  const cosYaw = Math.cos(player.yaw);

  let targetX = -sinYaw * forwardInput + cosYaw * rightInput;
  let targetZ = -cosYaw * forwardInput - sinYaw * rightInput;

  const length = Math.hypot(targetX, targetZ);
  if (length > 0) {
    targetX = (targetX / length) * speed;
    targetZ = (targetZ / length) * speed;
  }

  // Magnetic boots keep movement controlled in the station's low gravity.
  const response = 1 - Math.exp(-9 * deltaSeconds);
  player.velocityX += (targetX - player.velocityX) * response;
  player.velocityZ += (targetZ - player.velocityZ) * response;
  if (Math.abs(player.velocityX) < 0.012) player.velocityX = 0;
  if (Math.abs(player.velocityZ) < 0.012) player.velocityZ = 0;

  const currentPos = { x: player.x, z: player.z };
  const resolved = resolveCollisions(
    currentPos,
    { x: currentPos.x + player.velocityX * deltaSeconds, z: currentPos.z + player.velocityZ * deltaSeconds },
    player.radius
  );

  if (resolved.x === player.x && Math.abs(player.velocityX) > 0.012) player.velocityX = 0;
  if (resolved.z === player.z && Math.abs(player.velocityZ) > 0.012) player.velocityZ = 0;
  player.x = resolved.x;
  player.z = resolved.z;

  const horizontalSpeed = Math.hypot(player.velocityX, player.velocityZ);
  if (horizontalSpeed > 0.1) player.bobPhase += deltaSeconds * (speed > 4 ? 12 : 8);
  const bobTarget = horizontalSpeed > 0.1 ? Math.min(horizontalSpeed / speed, 1) : 0;
  player.cameraBob += (bobTarget - player.cameraBob) * (1 - Math.exp(-8 * deltaSeconds));

  if (sceneContext.camera) {
    sceneContext.camera.position.x = player.x;
    sceneContext.camera.position.y = player.y + Math.sin(player.bobPhase) * 0.018 * player.cameraBob;
    sceneContext.camera.position.z = player.z;
  }
}
