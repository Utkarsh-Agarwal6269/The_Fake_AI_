import * as THREE from 'three/webgpu';
import { facilityTextures } from './textures';

export interface FacilityScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (delta: number) => void;
}

function createWallMaterial(): THREE.MeshStandardMaterial {
  const map = facilityTextures.concreteColor;
  map.repeat.set(2, 4);
  const bumpMap = facilityTextures.concreteBump;
  bumpMap.repeat.set(2, 4);
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.055,
    roughness: 0.92,
    metalness: 0.04,
  });
}

function createSteelMaterial(): THREE.MeshStandardMaterial {
  facilityTextures.steelBump.repeat.set(1, 2);
  return new THREE.MeshStandardMaterial({
    color: 0x7d8b94,
    metalness: 0.82,
    roughness: 0.34,
    bumpMap: facilityTextures.steelBump,
    bumpScale: 0.018,
  });
}

function makeClockTexture(): { texture: THREE.CanvasTexture; draw: (text: string) => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the terminal display canvas.');

  const draw = (text: string): void => {
    context.fillStyle = '#071219';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = '#194252';
    context.lineWidth = 8;
    context.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
    context.fillStyle = '#50e4f2';
    context.font = '600 48px monospace';
    context.fillText('SECTOR 01 // RECEPTION', 64, 112);
    context.fillStyle = '#97aeb6';
    context.font = '24px monospace';
    context.fillText('FACILITY ACCESS NODE', 66, 160);
    context.fillStyle = '#bafaff';
    context.font = '104px monospace';
    context.fillText(text, 64, 330);
    context.fillStyle = '#50e4f2';
    context.fillRect(64, 380, 280, 5);
  };
  draw('09:00:59');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, draw };
}

export function createFacilityScene(aspect: number): FacilityScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070b);
  scene.fog = new THREE.Fog(0x080c11, 20, 52);

  const camera = new THREE.PerspectiveCamera(72, aspect, 0.08, 100);
  camera.position.set(0, 1.65, 13);

  const wallMaterial = createWallMaterial();
  const steelMaterial = createSteelMaterial();
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: facilityTextures.epoxyColor,
    roughnessMap: facilityTextures.epoxyRoughness,
    roughness: 0.24,
    metalness: 0.36,
  });
  facilityTextures.epoxyColor.repeat.set(4, 8);
  facilityTextures.epoxyRoughness.repeat.set(4, 8);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 32), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 32),
    new THREE.MeshStandardMaterial({ color: 0x171d22, roughness: 0.88, metalness: 0.16 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.2;
  ceiling.receiveShadow = true;
  scene.add(ceiling);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 32), wallMaterial);
  leftWall.position.set(-5.5, 2.1, 0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  scene.add(leftWall);

  const rightWall = leftWall.clone();
  rightWall.position.x = 5.5;
  scene.add(rightWall);

  const farWall = new THREE.Mesh(new THREE.BoxGeometry(11, 4.2, 0.35), wallMaterial);
  farWall.position.set(0, 2.1, -16);
  farWall.receiveShadow = true;
  farWall.castShadow = true;
  scene.add(farWall);

  for (const z of [-11, -3, 5, 12]) {
    for (const x of [-4.25, 4.25]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.1, 0.72), steelMaterial);
      pillar.position.set(x, 2.05, z);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      scene.add(pillar);
    }
  }

  const stripMaterial = new THREE.MeshStandardMaterial({
    color: 0xc9f9ff,
    emissive: 0x7addeb,
    emissiveIntensity: 3.2,
    roughness: 0.3,
  });
  for (const z of [-12, -6, 0, 6, 12]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 3.3), stripMaterial);
    strip.position.set(0, 4.08, z);
    scene.add(strip);
  }

  scene.add(new THREE.HemisphereLight(0x9bbdce, 0x11151a, 1.05));
  const ambient = new THREE.AmbientLight(0x25313c, 0.24);
  scene.add(ambient);
  for (const z of [-9, 0, 9]) {
    const light = new THREE.PointLight(0xb4f5ff, 34, 15, 2);
    light.position.set(0, 3.55, z);
    light.castShadow = true;
    light.shadow.mapSize.set(512, 512);
    light.shadow.camera.near = 0.5;
    light.shadow.camera.far = 18;
    light.shadow.bias = -0.0004;
    scene.add(light);
  }

  const monolith = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.1, 1.35), steelMaterial);
  monolith.position.set(0, 1.55, -7);
  monolith.castShadow = true;
  monolith.receiveShadow = true;
  scene.add(monolith);

  const coreMaterial = new THREE.MeshStandardMaterial({
    color: 0x6df7ff,
    emissive: 0x00bcd4,
    emissiveIntensity: 4.2,
    metalness: 0.42,
    roughness: 0.17,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 1), coreMaterial);
  core.position.set(0, 2.6, -7);
  core.castShadow = true;
  scene.add(core);

  const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0x39ddea,
    emissive: 0x0799b0,
    emissiveIntensity: 2,
    metalness: 0.8,
    roughness: 0.22,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.025, 8, 80), ringMaterial);
  ring.position.copy(core.position);
  ring.rotation.x = Math.PI / 2.7;
  scene.add(ring);

  const terminal = new THREE.Group();
  terminal.position.set(5.24, 2.15, 2.4);
  terminal.rotation.y = -Math.PI / 2;
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.12, 0.13),
    new THREE.MeshStandardMaterial({ color: 0x101b20, metalness: 0.78, roughness: 0.38 }),
  );
  terminal.add(bezel);
  const { texture: clockTexture, draw } = makeClockTexture();
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 0.91),
    new THREE.MeshBasicMaterial({ map: clockTexture, toneMapped: false }),
  );
  display.position.z = 0.071;
  terminal.add(display);
  scene.add(terminal);

  let secondsRemaining = 59;
  let clockElapsed = 0;
  const update = (delta: number): void => {
    core.rotation.y += delta * 0.72;
    core.rotation.x += delta * 0.28;
    ring.rotation.z += delta * 0.4;
    clockElapsed += delta;
    if (clockElapsed >= 1) {
      const ticks = Math.floor(clockElapsed);
      clockElapsed -= ticks;
      secondsRemaining = (secondsRemaining - ticks + 60) % 60;
      draw(`09:00:${secondsRemaining.toString().padStart(2, '0')}`);
      clockTexture.needsUpdate = true;
    }
  };

  return { scene, camera, update };
}
