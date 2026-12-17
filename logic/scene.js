const sceneContext = {
  scene: null,
  camera: null,
  renderer: null,
  roomLight: null,
  lampLight: null,
  interactiveObjects: [],
  colliders: [],
  clockMinuteHand: null,
  clockHourHand: null,
  globeMesh: null,
  exitDoorMesh: null,
  dust: null,
  dustPositions: null,
  dustBasePositions: null,
  dustPhases: null,
  lampShade: null,
  floorZoneCenter: { x: -2.2, z: -1.6, radius: 1.35 }
};

function makeCanvasTexture(draw, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  draw(canvas.getContext('2d'), canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = Math.min(8, sceneContext.renderer?.capabilities.getMaxAnisotropy() || 1);
  return texture;
}

function createFloorTexture() {
  return makeCanvasTexture((ctx, width, height) => {
    const wood = ['#594532', '#604a35', '#53402f', '#68513a'];
    for (let row = 0; row < 8; row += 1) {
      const plankHeight = height / 8;
      const offset = row % 2 ? width / 2 : 0;
      for (let col = -1; col < 2; col += 1) {
        const x = col * (width / 2) + offset;
        ctx.fillStyle = wood[(row + col + 8) % wood.length];
        ctx.fillRect(x, row * plankHeight, width / 2, plankHeight);
        ctx.strokeStyle = 'rgba(27, 18, 12, 0.35)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, row * plankHeight, width / 2, plankHeight);
        for (let grain = 0; grain < 9; grain += 1) {
          const y = row * plankHeight + 8 + grain * 7;
          ctx.beginPath();
          ctx.moveTo(x + 5, y);
          ctx.bezierCurveTo(x + 55, y - 4, x + 120, y + 3, x + width / 2 - 5, y - 1);
          ctx.strokeStyle = `rgba(27, 18, 12, ${0.08 + grain * 0.006})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
  }, 2, 2);
}

function createWalnutTexture() {
  return makeCanvasTexture((ctx, width, height) => {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#805a36');
    gradient.addColorStop(0.48, '#593b25');
    gradient.addColorStop(1, '#795336');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    for (let line = 0; line < 70; line += 1) {
      const y = (line / 70) * height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(width * 0.3, y + Math.sin(line) * 11, width * 0.7, y - Math.cos(line) * 9, width, y);
      ctx.strokeStyle = line % 4 === 0 ? 'rgba(28,16,10,0.18)' : 'rgba(232,190,129,0.07)';
      ctx.lineWidth = line % 4 === 0 ? 2 : 1;
      ctx.stroke();
    }
  }, 1, 1);
}

function createPlasterTexture() {
  return makeCanvasTexture((ctx, width, height) => {
    ctx.fillStyle = '#737f94';
    ctx.fillRect(0, 0, width, height);
    for (let speck = 0; speck < 2800; speck += 1) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const light = Math.random() > 0.5;
      ctx.fillStyle = light ? 'rgba(220,229,240,0.07)' : 'rgba(22,31,45,0.07)';
      ctx.fillRect(x, y, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
  }, 2, 1);
}

function createGlobeTexture() {
  return makeCanvasTexture((ctx, width, height) => {
    const ocean = ctx.createLinearGradient(0, 0, 0, height);
    ocean.addColorStop(0, '#236c94');
    ocean.addColorStop(0.52, '#174d79');
    ocean.addColorStop(1, '#123b62');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(177, 225, 233, 0.24)';
    ctx.lineWidth = 2;
    for (let latitude = 1; latitude < 8; latitude += 1) {
      const y = (latitude / 8) * height;
      ctx.beginPath();
      ctx.ellipse(width / 2, y, width / 2, Math.max(5, Math.sin(Math.PI * latitude / 8) * 15), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let longitude = 0; longitude < 8; longitude += 1) {
      const x = (longitude / 8) * width;
      ctx.beginPath();
      ctx.ellipse(x, height / 2, Math.max(5, Math.sin(Math.PI * longitude / 8) * 15), height / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const land = '#6e9a62';
    const coast = '#b69b5d';
    const continents = [
      [[48, 80], [95, 55], [125, 70], [142, 105], [119, 133], [128, 164], [99, 183], [83, 159], [60, 151], [45, 122]],
      [[132, 186], [162, 193], [176, 225], [164, 271], [148, 302], [131, 279], [127, 243], [111, 218]],
      [[252, 81], [282, 65], [316, 74], [342, 96], [329, 125], [303, 134], [291, 166], [270, 149], [249, 121]],
      [[286, 165], [326, 165], [355, 197], [349, 240], [327, 267], [305, 247], [292, 217], [275, 194]],
      [[408, 92], [447, 83], [466, 115], [450, 151], [419, 157], [401, 132]]
    ];
    for (const points of continents) {
      ctx.beginPath();
      points.forEach(([x, y], index) => {
        if (index === 0) ctx.moveTo(x * width / 512, y * height / 320);
        else ctx.lineTo(x * width / 512, y * height / 320);
      });
      ctx.closePath();
      ctx.fillStyle = land;
      ctx.fill();
      ctx.strokeStyle = coast;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }, 1, 1);
}

function createDust() {
  const count = 90;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = (Math.random() - 0.5) * 8;
    positions[index * 3 + 1] = 0.25 + Math.random() * 3;
    positions[index * 3 + 2] = (Math.random() - 0.5) * 8;
    phases[index] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffe6b2,
    size: 0.025,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    sizeAttenuation: true
  });
  sceneContext.dust = new THREE.Points(geometry, material);
  sceneContext.dustPositions = positions;
  sceneContext.dustBasePositions = positions.slice();
  sceneContext.dustPhases = phases;
  sceneContext.scene.add(sceneContext.dust);
}

function updateSceneEffects(timeSeconds) {
  if (sceneContext.dust) {
    for (let index = 0; index < sceneContext.dustPhases.length; index += 1) {
      const phase = sceneContext.dustPhases[index];
      const offset = index * 3;
      const base = sceneContext.dustBasePositions;
      sceneContext.dustPositions[offset] = base[offset] + Math.sin(timeSeconds * 0.42 + phase) * 0.08;
      sceneContext.dustPositions[offset + 1] = 0.25 + ((base[offset + 1] - 0.25 + timeSeconds * 0.045) % 3.1);
    }
    sceneContext.dust.geometry.attributes.position.needsUpdate = true;
  }

  if (sceneContext.lampLight) {
    sceneContext.lampLight.intensity = gameState.lampIntensity + Math.sin(timeSeconds * 2.2) * 0.035;
  }
  if (sceneContext.lampShade) {
    sceneContext.lampShade.material.emissiveIntensity = 0.25 + gameState.lampIntensity * 0.42;
  }
}

function initScene(containerElement) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x263449);
  scene.fog = new THREE.Fog(0x263449, 10, 24);

  const width = containerElement.clientWidth || window.innerWidth;
  const height = containerElement.clientHeight || window.innerHeight;

  const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 40);
  camera.rotation.order = 'YXZ';
  camera.position.set(gameState.player.x, gameState.player.y, gameState.player.z);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  containerElement.innerHTML = '';
  containerElement.appendChild(renderer.domElement);

  const ambientLight = new THREE.AmbientLight(0xb9c9e6, 1.25);
  scene.add(ambientLight);

  const hemisphereLight = new THREE.HemisphereLight(0xcfe3ff, 0x6a5848, 1.15);
  scene.add(hemisphereLight);

  const roomLight = new THREE.PointLight(0xffdfba, 2.4, 18);
  roomLight.position.set(0, 3.1, 0);
  scene.add(roomLight);

  const keyLight = new THREE.DirectionalLight(0xffe6c1, 1.7);
  keyLight.position.set(-3.5, 6, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const fillLight = new THREE.PointLight(0x9fc8ff, 1.25, 11);
  fillLight.position.set(-2.8, 2.4, 1.8);
  scene.add(fillLight);

  const warmFillLight = new THREE.PointLight(0xffc58a, 1.15, 11);
  warmFillLight.position.set(2.5, 2.3, -1.4);
  scene.add(warmFillLight);

  const lampLight = new THREE.PointLight(0xffb74d, gameState.lampIntensity, 9);
  lampLight.position.set(3.45, 1.34, -2.7);
  scene.add(lampLight);

  sceneContext.scene = scene;
  sceneContext.camera = camera;
  sceneContext.renderer = renderer;
  sceneContext.roomLight = roomLight;
  sceneContext.lampLight = lampLight;

  buildRoomObjects();
}

function registerInteractive(mesh, id, title, hint) {
  mesh.userData.puzzleId = id;
  mesh.userData.title = title;
  mesh.userData.hint = hint;
  sceneContext.interactiveObjects.push(mesh);
  return mesh;
}

function addBoxCollider(minX, maxX, minZ, maxZ) {
  sceneContext.colliders.push({ minX, maxX, minZ, maxZ });
}

function addDetailBox(scene, size, position, material, rotationY = 0) {
  const detail = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  detail.position.set(...position);
  detail.rotation.y = rotationY;
  scene.add(detail);
  return detail;
}

function addCylinderBetween(scene, start, end, radius, material, radialSegments = 16) {
  const from = new THREE.Vector3(...start);
  const to = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(to, from);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, direction.length(), radialSegments),
    material
  );
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  scene.add(mesh);
  return mesh;
}

function addTextSprite(scene, text, position, size, color = '#533c25') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = color;
  context.font = 'bold 82px Georgia';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 64, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.position.set(...position);
  sprite.scale.set(size, size, 1);
  scene.add(sprite);
  return sprite;
}

function addRoomDetails() {
  const { scene } = sceneContext;
  const walnut = new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.62 });
  const darkWalnut = new THREE.MeshStandardMaterial({ color: 0x4c3626, roughness: 0.72 });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xd4a84e,
    metalness: 0.72,
    roughness: 0.28
  });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf2d89b, roughness: 0.48 });

  // Fine inlaid floor seams and a central observatory rug give the room scale.
  addDetailBox(scene, [3.15, 0.025, 2.45], [0, 0.025, 0.85], darkWalnut);
  addDetailBox(scene, [3.02, 0.012, 2.32], [0, 0.045, 0.85], walnut);
  addDetailBox(scene, [2.78, 0.015, 0.045], [0, 0.055, -0.27], brass);
  addDetailBox(scene, [2.78, 0.015, 0.045], [0, 0.055, 1.97], brass);
  addDetailBox(scene, [0.045, 0.015, 2.2], [-1.36, 0.055, 0.85], brass);
  addDetailBox(scene, [0.045, 0.015, 2.2], [1.36, 0.055, 0.85], brass);

  // Warm architectural trim frames the slate walls.
  for (const z of [-4.29, 4.29]) {
    addDetailBox(scene, [8.55, 0.12, 0.08], [0, 0.25, z], walnut);
    addDetailBox(scene, [8.55, 0.08, 0.08], [0, 3.35, z], walnut);
  }
  for (const x of [-4.29, 4.29]) {
    addDetailBox(scene, [0.08, 0.12, 8.55], [x, 0.25, 0], walnut);
    addDetailBox(scene, [0.08, 0.08, 8.55], [x, 3.35, 0], walnut);
  }

  // A proper paneled door with a brass handle and glowing keyhole.
  addDetailBox(scene, [1.62, 2.62, 0.12], [0, 1.3, -4.15], darkWalnut);
  addDetailBox(scene, [1.42, 2.42, 0.09], [0, 1.3, -4.07], walnut);
  addDetailBox(scene, [1.1, 0.08, 0.035], [0, 2.2, -4.015], brass);
  addDetailBox(scene, [0.08, 1.75, 0.035], [-0.56, 1.28, -4.015], brass);
  addDetailBox(scene, [0.08, 1.75, 0.035], [0.56, 1.28, -4.015], brass);
  const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), brass);
  doorHandle.position.set(0.48, 1.05, -3.99);
  scene.add(doorHandle);
  const doorFrame = new THREE.MeshStandardMaterial({ color: 0xb7853c, metalness: 0.55, roughness: 0.34 });
  addDetailBox(scene, [0.13, 2.6, 0.12], [-0.82, 1.3, -4.16], doorFrame);
  addDetailBox(scene, [0.13, 2.6, 0.12], [0.82, 1.3, -4.16], doorFrame);
  addDetailBox(scene, [1.77, 0.14, 0.12], [0, 2.58, -4.16], doorFrame);

  // Make the bookcase read as furniture, with shelves and a row of spines.
  addDetailBox(scene, [0.08, 2.25, 2.02], [-3.48, 1.24, 0.6], darkWalnut);
  for (const y of [0.42, 1.0, 1.58, 2.15]) {
    addDetailBox(scene, [0.78, 0.07, 2.02], [-3.47, y, 0.6], walnut);
  }
  const bookColors = [0x9d3c32, 0x315c63, 0xb48743, 0x414477, 0x6a4832, 0x4c755a];
  for (let index = 0; index < 18; index += 1) {
    const height = 0.28 + (index % 3) * 0.045;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, height, 0.12),
      new THREE.MeshStandardMaterial({ color: bookColors[index % bookColors.length], roughness: 0.8 })
    );
    book.position.set(-3.48, 0.6 + height / 2, -0.2 + index * 0.09);
    scene.add(book);
  }

  // A gold bezel and readable marks detail the clock face.
  const clockRing = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.045, 10, 48), brass);
  clockRing.position.set(-2.1, 2.2, -4.245);
  scene.add(clockRing);
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(index % 3 === 0 ? 0.045 : 0.025, index % 3 === 0 ? 0.12 : 0.07, 0.018),
      darkWalnut
    );
    tick.position.set(-2.1 + Math.sin(angle) * 0.43, 2.2 + Math.cos(angle) * 0.43, -4.235);
    tick.rotation.z = -angle;
    scene.add(tick);
    const number = index === 0 ? '12' : String(index);
    addTextSprite(
      scene,
      number,
      [-2.1 + Math.sin(angle) * 0.34, 2.2 + Math.cos(angle) * 0.34, -4.185],
      index % 3 === 0 ? 0.14 : 0.12
    );
  }
  const clockCenter = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), brass);
  clockCenter.position.set(-2.1, 2.2, -4.16);
  scene.add(clockCenter);

  // Framed star-map painting and a small orbit emblem.
  addDetailBox(scene, [1.52, 1.17, 0.08], [2.1, 2.1, -4.19], brass);
  addDetailBox(scene, [1.38, 1.03, 0.09], [2.1, 2.1, -4.13], darkWalnut);
  const star = new THREE.Mesh(
    new THREE.TorusGeometry(0.29, 0.025, 8, 36),
    new THREE.MeshStandardMaterial({ color: 0xf5c86a, emissive: 0x5c3510, roughness: 0.42 })
  );
  star.position.set(2.1, 2.1, -4.06);
  scene.add(star);
  const starCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe6a3, emissive: 0x76501b })
  );
  starCore.position.set(2.1, 2.1, -4.04);
  scene.add(starCore);
  for (const [x, y, radius] of [
    [1.73, 2.34, 0.035], [2.41, 2.37, 0.04], [1.86, 1.88, 0.027],
    [2.31, 1.82, 0.032], [2.1, 2.55, 0.026]
  ]) {
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xffde9a, emissive: 0x704419 })
    );
    planet.position.set(x, y, -4.035);
    scene.add(planet);
  }

  // Globe pedestal and meridian ring.
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.12, 24), walnut);
  pedestal.position.set(1.5, 0.72, 0.5);
  scene.add(pedestal);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.28, 16), brass);
  stem.position.set(1.5, 0.84, 0.5);
  scene.add(stem);
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.022, 8, 40), brass);
  meridian.position.set(1.5, 0.95, 0.5);
  meridian.rotation.x = Math.PI / 2;
  scene.add(meridian);
  const globeWire = new THREE.Mesh(
    new THREE.SphereGeometry(0.386, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x7dc7d4, wireframe: true, transparent: true, opacity: 0.38 })
  );
  globeWire.position.copy(sceneContext.globeMesh.position);
  scene.add(globeWire);
  sceneContext.globeWire = globeWire;

  // Brass-and-walnut telescope on a tripod makes the room feel like an observatory.
  const tripodHead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), darkWalnut);
  tripodHead.position.set(-0.7, 1.12, -1.65);
  scene.add(tripodHead);
  for (const foot of [[-1.42, 0.06, -2.35], [0.0, 0.06, -2.55], [-0.62, 0.06, -0.75]]) {
    addCylinderBetween(scene, [-0.7, 1.11, -1.65], foot, 0.035, brass, 10);
    const footPad = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), darkWalnut);
    footPad.position.set(...foot);
    scene.add(footPad);
  }
  const telescopeStart = [-0.7, 1.28, -1.65];
  const telescopeEnd = [-1.52, 2.15, -3.32];
  const telescopeTube = new THREE.MeshStandardMaterial({ color: 0x354250, metalness: 0.72, roughness: 0.26 });
  const telescopeBrass = new THREE.MeshStandardMaterial({ color: 0xd8ad5d, metalness: 0.78, roughness: 0.22 });
  const tube = addCylinderBetween(scene, telescopeStart, telescopeEnd, 0.13, telescopeTube, 24);
  const tubeAxis = new THREE.Vector3().subVectors(new THREE.Vector3(...telescopeEnd), new THREE.Vector3(...telescopeStart)).normalize();
  for (const fraction of [0.08, 0.2, 0.78, 0.94]) {
    const point = new THREE.Vector3(...telescopeStart).lerp(new THREE.Vector3(...telescopeEnd), fraction);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 24), telescopeBrass);
    ring.position.copy(point);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tubeAxis);
    scene.add(ring);
  }
  const objectiveLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.105, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x75b9dc, roughness: 0.12, metalness: 0.18, clearcoat: 1, transparent: true, opacity: 0.85 })
  );
  objectiveLens.position.copy(new THREE.Vector3(...telescopeEnd).addScaledVector(tubeAxis, 0.078));
  objectiveLens.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tubeAxis);
  scene.add(objectiveLens);

  // A small armillary sculpture hangs from the ceiling medallion.
  const armillaryCenter = new THREE.Vector3(0, 3.03, 0);
  for (const tilt of [[0, 0, 0.35], [Math.PI / 2, 0.2, 0], [0.6, 0.8, 0]]) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.018, 8, 48), brass);
    orbit.position.copy(armillaryCenter);
    orbit.rotation.set(...tilt);
    scene.add(orbit);
  }

  // Desk hardware, lamp shade, bulb and a visible brass safe dial.
  for (const z of [-2.88, -1.32]) {
    for (const x of [3.12, 4.08]) {
      addDetailBox(scene, [0.12, 0.7, 0.12], [x, 0.42, z], darkWalnut);
    }
  }
  const drawerPull = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), brass);
  drawerPull.position.set(2.83, 0.68, -2.1);
  scene.add(drawerPull);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.07, 20), brass);
  lampBase.position.set(3.45, 1.005, -2.7);
  scene.add(lampBase);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.35, 12), brass);
  lampStem.position.set(3.45, 1.17, -2.7);
  scene.add(lampStem);
  const lightBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.035, 1.2, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd586, transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false })
  );
  lightBeam.position.set(3.45, 0.73, -2.7);
  scene.add(lightBeam);
  const safeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 24), brass);
  safeDial.rotation.z = Math.PI / 2;
  safeDial.position.set(3.48, 0.42, 1.6);
  scene.add(safeDial);
  const safeCenter = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), darkWalnut);
  safeCenter.position.set(3.43, 0.42, 1.6);
  scene.add(safeCenter);

  // A compact room accent light in the center of the ceiling.
  addDetailBox(scene, [0.4, 0.08, 0.4], [0, 3.43, 0], darkWalnut);
  const ceilingGlow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), ivory);
  ceilingGlow.position.set(0, 3.31, 0);
  scene.add(ceilingGlow);

  createDust();
}

function buildRoomObjects() {
  const { scene } = sceneContext;
  sceneContext.interactiveObjects = [];
  sceneContext.colliders = [];

  // Под и таван
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(9, 0.2, 9),
    new THREE.MeshStandardMaterial({ map: createFloorTexture(), roughness: 0.86 })
  );
  floor.position.set(0, -0.1, 0);
  scene.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(9, 0.2, 9),
    new THREE.MeshStandardMaterial({ color: 0x343b4b, roughness: 0.8 })
  );
  ceiling.position.set(0, 3.6, 0);
  scene.add(ceiling);

  // Стени и колайдери
  const wallMat = new THREE.MeshStandardMaterial({ map: createPlasterTexture(), roughness: 0.82 });
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(9, 3.6, 0.3), wallMat);
  northWall.position.set(0, 1.8, -4.5);
  scene.add(northWall);
  addBoxCollider(-4.5, 4.5, -4.7, -4.35);

  const southWall = new THREE.Mesh(new THREE.BoxGeometry(9, 3.6, 0.3), wallMat);
  southWall.position.set(0, 1.8, 4.5);
  scene.add(southWall);
  addBoxCollider(-4.5, 4.5, 4.35, 4.7);

  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 9), wallMat);
  westWall.position.set(-4.5, 1.8, 0);
  scene.add(westWall);
  addBoxCollider(-4.7, -4.35, -4.5, 4.5);

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 9), wallMat);
  eastWall.position.set(4.5, 1.8, 0);
  scene.add(eastWall);
  addBoxCollider(4.35, 4.7, -4.5, 4.5);

  // 1. Изходна врата (северна стена)
  const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.4, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, metalness: 0.3, roughness: 0.6 })
  );
  exitDoor.position.set(0, 1.2, -4.32);
  scene.add(exitDoor);
  sceneContext.exitDoorMesh = exitDoor;
  registerInteractive(exitDoor, 'exit_door', 'Изходна врата', 'Изисква решени ключови загадки');

  // 2. Библиотека + Куха книга (западна стена)
  const bookcase = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 2.5, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21 })
  );
  bookcase.position.set(-3.95, 1.25, 0.6);
  scene.add(bookcase);
  addBoxCollider(-4.35, -3.55, -0.5, 1.7);

  const hollowBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.32, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xb45309 })
  );
  hollowBook.position.set(-3.52, 1.35, 0.6);
  scene.add(hollowBook);
  registerInteractive(hollowBook, 'hollow_book', 'Кухата книга', 'Задръж Alt + двоен клик');

  // 3 & 4. Бюро с горно и долно чекмедже (източна стена)
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.16, 2.4),
    new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.56 })
  );
  desk.position.set(3.6, 0.89, -2.1);
  scene.add(desk);
  addBoxCollider(3.0, 4.2, -3.2, -1.0);

  const topDrawer = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.16, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
  );
  topDrawer.position.set(2.98, 0.68, -2.1);
  scene.add(topDrawer);
  registerInteractive(topDrawer, 'top_drawer', 'Горно чекмедже', 'Отваря се с ляв клик');

  const bottomDrawer = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.16, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x784c22 })
  );
  bottomDrawer.position.set(2.98, 0.36, -2.1);
  scene.add(bottomDrawer);
  registerInteractive(bottomDrawer, 'bottom_drawer', 'Тайно долно чекмедже', 'Десен клик (contextmenu)');

  // 5. Стенен часовник (северна стена, вляво)
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: 0xf3f4f6 })
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(-2.1, 2.2, -4.32);
  scene.add(clockFace);

  const minuteHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.42, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x111827 })
  );
  minuteHand.position.set(-2.1, 2.2, -4.24);
  scene.add(minuteHand);
  sceneContext.clockMinuteHand = minuteHand;

  const hourHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.28, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xdc2626 })
  );
  hourHand.position.set(-2.1, 2.2, -4.22);
  hourHand.rotation.z = -(gameState.clockState.hour / 12) * Math.PI * 2;
  scene.add(hourHand);
  sceneContext.clockHourHand = hourHand;

  registerInteractive(clockFace, 'wall_clock', 'Стенен часовник', 'Колело (wheel) за минути, стрелки за час');

  // 6. Картина „Затъмнението“ (северна стена, вдясно)
  const painting = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.95, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x312e81 })
  );
  painting.position.set(2.1, 2.1, -4.32);
  scene.add(painting);
  registerInteractive(painting, 'painting', 'Картина „Затъмнението“', 'Задръж погледа/курсора с лупа');

  // 7. Тайник на пода (визуален маркер в зоната)
  const floorCache = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.05, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x4b5563 })
  );
  floorCache.position.set(
    sceneContext.floorZoneCenter.x,
    0.03,
    sceneContext.floorZoneCenter.z
  );
  scene.add(floorCache);
  registerInteractive(floorCache, 'floor_cache', 'Подова плоча с тайник', 'В зоната: задръж E + завърти колелото');

  // 8. Настолна лампа (върху бюрото)
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.18, 0.25, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf8c65c, emissive: 0x6b3f0b, side: THREE.DoubleSide })
  );
  lamp.position.set(3.45, 1.36, -2.7);
  scene.add(lamp);
  sceneContext.lampShade = lamp;
  registerInteractive(lamp, 'desk_lamp', 'Настолна лампа', 'Регулирай светлината с колелото');

  // 9. Глобус на стойка (централно-дясно)
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 40, 28),
    new THREE.MeshPhysicalMaterial({ map: createGlobeTexture(), roughness: 0.56, metalness: 0.12, clearcoat: 0.32, clearcoatRoughness: 0.3 })
  );
  globe.position.set(1.5, 0.95, 0.5);
  scene.add(globe);
  sceneContext.globeMesh = globe;
  addBoxCollider(1.1, 1.9, 0.1, 0.9);
  registerInteractive(globe, 'globe', 'Астрономически глобус', 'Плъзни с pointerdown/pointermove');

  // 10. Музикална кутия (на малка масичка)
  const musicStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.12, 0.9),
    new THREE.MeshStandardMaterial({ map: createWalnutTexture(), roughness: 0.58 })
  );
  musicStand.position.set(-1.6, 0.65, 2.2);
  scene.add(musicStand);
  const musicLegMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3525 });
  for (const x of [-1.96, -1.24]) {
    for (const z of [1.84, 2.56]) {
      addDetailBox(scene, [0.09, 0.64, 0.09], [x, 0.33, z], musicLegMaterial);
    }
  }
  addBoxCollider(-2.0, -1.2, 1.8, 2.6);

  const musicBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.22, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x9f1239 })
  );
  musicBox.position.set(-1.6, 0.81, 2.2);
  scene.add(musicBox);
  registerInteractive(musicBox, 'music_box', 'Музикална кутия', 'Натисни клавиши 1 -> 3 -> 2');

  const musicInlay = new THREE.MeshStandardMaterial({ color: 0xe2bf78, metalness: 0.72, roughness: 0.26 });
  addDetailBox(scene, [0.28, 0.014, 0.25], [-1.6, 0.928, 2.2], musicInlay);
  const musicRosette = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 8, 24), musicInlay);
  musicRosette.position.set(-1.6, 0.943, 2.2);
  scene.add(musicRosette);
  const musicKey = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 20), musicInlay);
  musicKey.position.set(-1.34, 0.82, 2.2);
  musicKey.rotation.y = Math.PI / 2;
  scene.add(musicKey);

  // 11. Сейф с кодов панел (източна стена)
  const safeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.75, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.7, roughness: 0.3 })
  );
  safeMesh.position.set(3.85, 0.375, 1.6);
  scene.add(safeMesh);
  addBoxCollider(3.5, 4.25, 1.25, 1.95);
  registerInteractive(safeMesh, 'safe_box', 'Сейф с комбинация', 'Изисква тежест и код от 3 цифри');

  addRoomDetails();
  scene.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });
}

function resolveCollisions(currentPos, nextPos, playerRadius) {
  let x = nextPos.x;
  let z = nextPos.z;

  const hitsBox = (cx, cz) =>
    sceneContext.colliders.some((box) => {
      const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
      const dx = cx - closestX;
      const dz = cz - closestZ;
      return dx * dx + dz * dz < playerRadius * playerRadius;
    });

  if (hitsBox(x, currentPos.z)) {
    x = currentPos.x;
  }
  if (hitsBox(x, z)) {
    z = currentPos.z;
  }

  const fz = sceneContext.floorZoneCenter;
  const distToFloorZone = Math.hypot(x - fz.x, z - fz.z);
  gameState.player.inFloorZone = distToFloorZone <= fz.radius;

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
