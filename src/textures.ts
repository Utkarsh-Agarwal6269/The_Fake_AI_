import * as THREE from 'three/webgpu';

const SIZE = 512;

function makeCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  return canvas;
}

function noise(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function canvasTexture(canvas: HTMLCanvasElement, color = false): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function concreteColor(): THREE.CanvasTexture {
  const canvas = makeCanvas();
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the concrete texture canvas.');

  context.fillStyle = '#777a79';
  context.fillRect(0, 0, SIZE, SIZE);
  const random = noise(811);
  for (let i = 0; i < 18000; i += 1) {
    const value = Math.floor(75 + random() * 100);
    context.fillStyle = `rgba(${value},${value + 1},${value},${0.04 + random() * 0.12})`;
    context.fillRect(random() * SIZE, random() * SIZE, 1 + random() * 5, 1 + random() * 3);
  }
  for (let y = 0; y < SIZE; y += 64) {
    context.fillStyle = 'rgba(20,25,28,0.12)';
    context.fillRect(0, y, SIZE, 2);
  }
  return canvasTexture(canvas, true);
}

function concreteBump(): THREE.CanvasTexture {
  const canvas = makeCanvas();
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the concrete bump canvas.');

  context.fillStyle = '#808080';
  context.fillRect(0, 0, SIZE, SIZE);
  const random = noise(913);
  for (let i = 0; i < 22000; i += 1) {
    const shade = Math.floor(80 + random() * 110);
    context.fillStyle = `rgba(${shade},${shade},${shade},0.18)`;
    context.fillRect(random() * SIZE, random() * SIZE, 1 + random() * 4, 1 + random() * 3);
  }
  return canvasTexture(canvas);
}

function epoxyColor(): THREE.CanvasTexture {
  const canvas = makeCanvas();
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the epoxy texture canvas.');

  const gradient = context.createLinearGradient(0, 0, SIZE, SIZE);
  gradient.addColorStop(0, '#222a32');
  gradient.addColorStop(0.5, '#141b23');
  gradient.addColorStop(1, '#252b32');
  context.fillStyle = gradient;
  context.fillRect(0, 0, SIZE, SIZE);

  const random = noise(1201);
  for (let i = 0; i < 9000; i += 1) {
    context.fillStyle = `rgba(185,205,216,${random() * 0.055})`;
    context.fillRect(random() * SIZE, random() * SIZE, 2 + random() * 28, 1);
  }
  return canvasTexture(canvas, true);
}

function epoxyRoughness(): THREE.CanvasTexture {
  const canvas = makeCanvas();
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the epoxy roughness canvas.');

  context.fillStyle = '#282828';
  context.fillRect(0, 0, SIZE, SIZE);
  const random = noise(1459);
  for (let i = 0; i < 12000; i += 1) {
    const shade = Math.floor(28 + random() * 82);
    context.fillStyle = `rgba(${shade},${shade},${shade},0.42)`;
    context.fillRect(random() * SIZE, random() * SIZE, 3 + random() * 35, 1);
  }
  return canvasTexture(canvas);
}

function steelBump(): THREE.CanvasTexture {
  const canvas = makeCanvas();
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the steel bump canvas.');

  context.fillStyle = '#808080';
  context.fillRect(0, 0, SIZE, SIZE);
  const random = noise(1783);
  for (let y = 0; y < SIZE; y += 2) {
    const shade = Math.floor(115 + random() * 26);
    context.fillStyle = `rgba(${shade},${shade},${shade},0.36)`;
    context.fillRect(0, y, SIZE, 1);
  }
  return canvasTexture(canvas);
}

export const facilityTextures = {
  concreteColor: concreteColor(),
  concreteBump: concreteBump(),
  epoxyColor: epoxyColor(),
  epoxyRoughness: epoxyRoughness(),
  steelBump: steelBump(),
};
