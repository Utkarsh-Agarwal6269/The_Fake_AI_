import * as THREE from 'three/webgpu';

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class FirstPersonController {
  readonly camera: THREE.PerspectiveCamera;
  readonly domElement: HTMLElement;
  private readonly bounds: RoomBounds;
  private readonly keys = new Set<string>();
  private yaw = 0;
  private pitch = 0;
  private crouched = false;
  private crouchAmount = 0;
  private bobTime = 0;
  private readonly eyeHeight = 1.65;
  private readonly moveDirection = new THREE.Vector3();
  private readonly forward = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly position = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement, bounds: RoomBounds) {
    this.camera = camera;
    this.domElement = domElement;
    this.bounds = bounds;

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  lockPointer(): void {
    void this.domElement.requestPointerLock();
  }

  update(delta: number): void {
    const forwardInput = Number(this.keys.has('KeyW') || this.keys.has('ArrowUp'))
      - Number(this.keys.has('KeyS') || this.keys.has('ArrowDown'));
    const sideInput = Number(this.keys.has('KeyD') || this.keys.has('ArrowRight'))
      - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft'));
    this.moveDirection.set(sideInput, 0, forwardInput);
    if (this.moveDirection.lengthSq() > 0) this.moveDirection.normalize();

    const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 6.2 : 3.4;
    this.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.position.copy(this.camera.position);
    this.position.addScaledVector(this.forward, this.moveDirection.z * speed * delta);
    this.position.addScaledVector(this.right, this.moveDirection.x * speed * delta);
    const radius = 0.35;
    this.position.x = THREE.MathUtils.clamp(this.position.x, this.bounds.minX + radius, this.bounds.maxX - radius);
    this.position.z = THREE.MathUtils.clamp(this.position.z, this.bounds.minZ + radius, this.bounds.maxZ - radius);

    const moving = this.moveDirection.lengthSq() > 0;
    if (moving) this.bobTime += delta * speed * 1.6;
    this.crouchAmount = THREE.MathUtils.damp(this.crouchAmount, this.crouched ? 0.62 : 0, 8, delta);
    const bob = moving ? Math.sin(this.bobTime * 2) * 0.035 : 0;
    this.camera.position.set(this.position.x, this.eyeHeight - this.crouchAmount + bob, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    this.keys.add(event.code);
    if (event.code === 'KeyC' && !event.repeat) this.crouched = !this.crouched;
    if (event.code.startsWith('Arrow')) event.preventDefault();
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (document.pointerLockElement !== this.domElement) return;
    this.yaw -= event.movementX * 0.002;
    this.pitch = THREE.MathUtils.clamp(this.pitch - event.movementY * 0.002, -Math.PI / 2 + 0.04, Math.PI / 2 - 0.04);
  };

  private readonly onPointerLockChange = (): void => {
    document.body.classList.toggle('pointer-locked', document.pointerLockElement === this.domElement);
  };
}
