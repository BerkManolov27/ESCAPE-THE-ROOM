const sceneContext = {
  scene: null,
  camera: null,
  renderer: null,
  interactiveObjects: [],
  colliders: [],
  dust: null,
  dustPositions: null,
  dustBasePositions: null,
  dustPhases: null
};

function initScene(containerElement) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030916);
  scene.fog = new THREE.Fog(0x07111f, 13, 30);

  const width = containerElement.clientWidth || window.innerWidth;
  const height = containerElement.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 50);
  camera.rotation.order = 'YXZ';
  camera.position.set(gameState.player.x, gameState.player.y, gameState.player.z);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  containerElement.innerHTML = '';
  containerElement.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0x9dc8ff, 0x111927, 1.5));
  const stationLight = new THREE.PointLight(0x8bcaff, 2.4, 18);
  stationLight.position.set(0, 3.1, 0);
  scene.add(stationLight);
  const blueLight = new THREE.PointLight(0x1b8cff, 1.8, 10);
  blueLight.position.set(-3.3, 2.1, 0.5);
  scene.add(blueLight);
  const amberLight = new THREE.PointLight(0xff9f43, 1.2, 8);
  amberLight.position.set(3.2, 1.8, -2.6);
  scene.add(amberLight);

  sceneContext.scene = scene;
  sceneContext.camera = camera;
  sceneContext.renderer = renderer;
  buildRoomObjects();
}

function addBox(scene, dimensions, position, material, rotationY = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dimensions), material);
  mesh.position.set(...position);
  mesh.rotation.y = rotationY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function registerInteractive(mesh, id, title, hint) {
  mesh.userData.puzzleId = id;
  mesh.userData.title = title;
  mesh.userData.hint = hint;
  sceneContext.interactiveObjects.push(mesh);
  return mesh;
}

function addStationLabel(text, position, color = '#b9e8ff') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(4, 15, 29, 0.94)';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = color;
  context.lineWidth = 5;
  context.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  context.fillStyle = color;
  context.font = 'bold 42px Arial';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.26),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })
  );
  label.position.set(...position);
  sceneContext.scene.add(label);
  return label;
}

function makeTerminal(id, title, hint, position, facing, accent) {
  const { scene } = sceneContext;
  const shellMaterial = new THREE.MeshStandardMaterial({ color: 0x172b3b, metalness: 0.78, roughness: 0.3 });
  const screenMaterial = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.72,
    metalness: 0.15,
    roughness: 0.25
  });
  const shell = new THREE.Group();
  shell.position.set(...position);
  shell.rotation.y = facing;
  const casing = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.95, 0.18), shellMaterial);
  casing.castShadow = true;
  shell.add(casing);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.53, 0.035), screenMaterial);
  screen.position.set(0, 0.12, 0.11);
  shell.add(screen);
  for (let index = 0; index < 3; index += 1) {
    const indicator = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 10, 8),
      new THREE.MeshBasicMaterial({ color: index === 0 ? accent : 0x547080 })
    );
    indicator.position.set(-0.25 + index * 0.25, -0.27, 0.12);
    shell.add(indicator);
  }
  scene.add(shell);
  const interactive = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.95, 0.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }));
  interactive.position.copy(shell.position);
  interactive.rotation.y = facing;
  scene.add(interactive);
  registerInteractive(interactive, id, title, hint);
  const forward = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
  const labelPosition = shell.position.clone().add(forward.multiplyScalar(0.13));
  labelPosition.y += 0.45;
  const label = addStationLabel(title.toUpperCase(), [labelPosition.x, labelPosition.y, labelPosition.z], `#${new THREE.Color(accent).getHexString()}`);
  label.rotation.y = facing;
}

function createStars() {
  const count = 180;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = (Math.random() - 0.5) * 8;
    positions[index * 3 + 1] = Math.random() * 3.1;
    positions[index * 3 + 2] = (Math.random() - 0.5) * 8;
    phases[index] = Math.random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0x9fd8ff, size: 0.025, transparent: true, opacity: 0.44, depthWrite: false
  }));
  sceneContext.scene.add(stars);
  sceneContext.dust = stars;
  sceneContext.dustPositions = positions;
  sceneContext.dustBasePositions = positions.slice();
  sceneContext.dustPhases = phases;
}

function updateSceneEffects(timeSeconds) {
  if (!sceneContext.dust) return;
  for (let index = 0; index < sceneContext.dustPhases.length; index += 1) {
    const offset = index * 3;
    sceneContext.dustPositions[offset] = sceneContext.dustBasePositions[offset] +
      Math.sin(timeSeconds * 0.25 + sceneContext.dustPhases[index]) * 0.025;
  }
  sceneContext.dust.geometry.attributes.position.needsUpdate = true;
}

function buildRoomObjects() {
  const { scene } = sceneContext;
  sceneContext.interactiveObjects = [];
  sceneContext.colliders = [];

  const hull = new THREE.MeshStandardMaterial({ color: 0x26384b, metalness: 0.72, roughness: 0.38 });
  const wall = new THREE.MeshStandardMaterial({ color: 0x101f30, metalness: 0.62, roughness: 0.46 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x38536b, metalness: 0.82, roughness: 0.28 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x2a9dd8, emissive: 0x075788, emissiveIntensity: 1.1 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xffaa52, emissive: 0x9b3b06, emissiveIntensity: 0.9 });

  addBox(scene, [9, 0.2, 9], [0, -0.1, 0], hull);
  addBox(scene, [9, 0.2, 9], [0, 3.6, 0], wall);
  addBox(scene, [9, 3.6, 0.3], [0, 1.8, -4.5], wall);
  addBox(scene, [9, 3.6, 0.3], [0, 1.8, 4.5], wall);
  addBox(scene, [0.3, 3.6, 9], [-4.5, 1.8, 0], wall);
  addBox(scene, [0.3, 3.6, 9], [4.5, 1.8, 0], wall);
  sceneContext.colliders.push(
    { minX: -4.5, maxX: 4.5, minZ: -4.7, maxZ: -4.35 },
    { minX: -4.5, maxX: 4.5, minZ: 4.35, maxZ: 4.7 },
    { minX: -4.7, maxX: -4.35, minZ: -4.5, maxZ: 4.5 },
    { minX: 4.35, maxX: 4.7, minZ: -4.5, maxZ: 4.5 }
  );

  // Pressure-hull ribs and illuminated deck guidance.
  for (const z of [-3.75, -1.9, 0, 1.9, 3.75]) {
    addBox(scene, [0.055, 3.32, 0.12], [-4.28, 1.8, z], trim);
    addBox(scene, [0.055, 3.32, 0.12], [4.28, 1.8, z], trim);
  }
  addBox(scene, [0.12, 0.025, 5.2], [-0.8, 0.025, 0.1], cyan);
  addBox(scene, [0.12, 0.025, 5.2], [0.8, 0.025, 0.1], cyan);

  // A viewport and the last open escape pod, framed at the far end of the module.
  addBox(scene, [3.15, 1.15, 0.09], [0, 2.38, -4.31], trim);
  addBox(scene, [2.95, 0.95, 0.08], [0, 2.38, -4.245], new THREE.MeshBasicMaterial({ color: 0x04152c }));
  const stars = new THREE.Points(
    (() => {
      const positions = new Float32Array(75 * 3);
      for (let index = 0; index < 75; index += 1) {
        positions[index * 3] = (Math.random() - 0.5) * 2.8;
        positions[index * 3 + 1] = (Math.random() - 0.5) * 0.8;
        positions[index * 3 + 2] = 0;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      return geometry;
    })(),
    new THREE.PointsMaterial({ color: 0x9edfff, size: 0.025 })
  );
  stars.position.set(0, 2.38, -4.19);
  scene.add(stars);

  const podDoor = addBox(scene, [1.65, 2.35, 0.22], [0, 1.3, -4.2], hull);
  addBox(scene, [1.35, 2.05, 0.08], [0, 1.3, -4.06], trim);
  addBox(scene, [0.035, 1.72, 0.025], [0, 1.3, -4.005], cyan);
  addBox(scene, [0.28, 0.08, 0.06], [0, 2.16, -4.0], amber);
  registerInteractive(podDoor, 'floor_hatch', 'Панел за старт на капсулата', 'Намери трите системни записа и въведи кода');
  addStationLabel('КАПСУЛА 01 · ЕВАКУАЦИЯ', [0, 2.76, -4.04], '#ffb452');

  // Three service terminals hide one digit each in their subsystem logs.
  makeTerminal('oxygen_terminal', 'Жизнена поддръжка', 'Запис за първата цифра на кода', [-4.05, 1.55, -1.65], Math.PI / 2, 0x46d5ca);
  makeTerminal('power_terminal', 'Енергиен контур', 'Запис за втората цифра на кода', [4.05, 1.55, -1.65], -Math.PI / 2, 0xffb452);
  makeTerminal('nav_terminal', 'Орбитална навигация', 'Запис за третата цифра на кода', [-2.15, 1.55, -3.72], Math.PI, 0x77aaff);

  // Wall-mounted service lights make the chamber read as an inhabited station.
  for (const [x, z, material] of [[-3.85, 2.75, cyan], [3.85, 2.75, amber], [-3.85, -3.3, cyan], [3.85, -3.3, amber]]) {
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), material);
    beacon.position.set(x, 2.9, z);
    scene.add(beacon);
  }
  createStars();
}

function resolveCollisions(currentPos, nextPos, playerRadius) {
  let x = nextPos.x;
  let z = nextPos.z;
  const hitsBox = (cx, cz) => sceneContext.colliders.some((box) => {
    const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
    const dx = cx - closestX;
    const dz = cz - closestZ;
    return dx * dx + dz * dz < playerRadius * playerRadius;
  });
  if (hitsBox(x, currentPos.z)) x = currentPos.x;
  if (hitsBox(x, z)) z = currentPos.z;
  return { x, z };
}

function getTargetedObject(maxDistance = 4.2) {
  const { camera, interactiveObjects } = sceneContext;
  if (!camera || !interactiveObjects.length) return null;
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  raycaster.far = maxDistance;
  const hits = raycaster.intersectObjects(interactiveObjects, false);
  return hits.length > 0 ? hits[0].object : null;
}
