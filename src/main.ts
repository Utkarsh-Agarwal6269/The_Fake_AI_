import * as THREE from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { FirstPersonController } from './controls';
import { createFacilityScene } from './scene';

type QualityPreset = {
  label: string;
  pixelScale: number;
  shadows: boolean;
  bloomStrength: number;
};

const presets: Record<string, QualityPreset> = {
  '1': { label: '[1] Android / Low', pixelScale: 0.65, shadows: false, bloomStrength: 0.12 },
  '2': { label: '[2] Laptop Balanced', pixelScale: 0.85, shadows: true, bloomStrength: 0.22 },
  '3': { label: '[3] PC Ultra', pixelScale: 1, shadows: true, bloomStrength: 0.4 },
};

function getRequiredElement(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`The game UI is missing required element: ${selector}`);
  return element;
}

const game = getRequiredElement('#game');
const fpsElement = getRequiredElement('#fps');
const frameTimeElement = getRequiredElement('#frame-time');
const rendererNameElement = getRequiredElement('#renderer-name');
const qualityNameElement = getRequiredElement('#quality-name');
const pointerOverlay = getRequiredElement('#pointer-overlay');

const facility = createFacilityScene(window.innerWidth / window.innerHeight);
const controller = new FirstPersonController(facility.camera, game, {
  minX: -5.5,
  maxX: 5.5,
  minZ: -16,
  maxZ: 16,
});
let renderer: THREE.WebGPURenderer;
let renderPipeline: THREE.RenderPipeline;
let activePreset = presets['2'];
let frameCount = 0;
let sampleElapsed = 0;
let previousFrameTime = performance.now();
let skipWarmupFrame = true;
let bloomPass: ReturnType<typeof bloom> | undefined;

function applyPreset(key: string): void {
  const preset = presets[key];
  if (!preset || !renderer) return;
  activePreset = preset;
  qualityNameElement.textContent = preset.label;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * preset.pixelScale);
  renderer.shadowMap.enabled = preset.shadows;
  if (bloomPass) bloomPass.strength.value = preset.bloomStrength;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}

let renderPipelineScenePass: ReturnType<typeof pass>;

async function start(): Promise<void> {
  renderer = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance' });
  try {
    await renderer.init();
  } catch (webGpuError) {
    console.warn('WebGPU initialization failed; trying the WebGL 2 backend.', webGpuError);
    renderer = new THREE.WebGPURenderer({ antialias: false, forceWebGL: true, powerPreference: 'high-performance' });
    await renderer.init();
  }
  rendererNameElement.textContent = 'isWebGLBackend' in renderer.backend ? 'WebGL 2 Fallback' : 'WebGPU';

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * activePreset.pixelScale);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = activePreset.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  game.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '3D facility viewport');

  renderPipeline = new THREE.RenderPipeline(renderer);
  renderPipelineScenePass = pass(facility.scene, facility.camera);
  const sceneColor = renderPipelineScenePass.getTextureNode('output');
  bloomPass = bloom(sceneColor, activePreset.bloomStrength, 0.22, 0.82);
  renderPipeline.outputNode = sceneColor.add(bloomPass);

  const timer = new THREE.Timer();
  timer.connect(document);
  const animate = (): void => {
    timer.update();
    const delta = Math.min(timer.getDelta(), 0.05);
    controller.update(delta);
    facility.update(delta);
    renderPipeline.render();

    if (skipWarmupFrame) {
      skipWarmupFrame = false;
      previousFrameTime = performance.now();
      requestAnimationFrame(animate);
      return;
    }

    frameCount += 1;
    sampleElapsed += performance.now() - previousFrameTime;
    previousFrameTime = performance.now();
    if (sampleElapsed >= 500) {
      const averageFrameTime = sampleElapsed / frameCount;
      fpsElement.textContent = Math.round(1000 / averageFrameTime).toString();
      frameTimeElement.textContent = averageFrameTime.toFixed(1);
      frameCount = 0;
      sampleElapsed = 0;
    }
    requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
}

pointerOverlay.addEventListener('click', () => controller.lockPointer());
game.addEventListener('click', (event) => {
  if (event.target === renderer?.domElement) controller.lockPointer();
});
window.addEventListener('keydown', (event) => {
  if (event.key === '1' || event.key === '2' || event.key === '3') applyPreset(event.key);
});
window.addEventListener('resize', () => {
  facility.camera.aspect = window.innerWidth / window.innerHeight;
  facility.camera.updateProjectionMatrix();
  if (renderer) {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    applyPreset(Object.keys(presets).find((key) => presets[key] === activePreset) ?? '2');
  }
});

void start().catch((error: unknown) => {
  rendererNameElement.textContent = 'Unavailable';
  pointerOverlay.textContent = 'RENDERER INITIALIZATION FAILED';
  console.error('Unable to initialize the game renderer.', error);
});
