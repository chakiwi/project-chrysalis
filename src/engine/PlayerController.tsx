import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { playerRuntime, resolveInteractTarget } from './interactionRegistry';
import { useKeyboardControls } from './useKeyboardControls';
import { usePointerControls } from './usePointerControls';
import { PlayerVisualRig } from './PlayerVisualRig';

const WALK_SPEED = 4.3;
const SPRINT_SPEED = 6.8;
const JUMP_VELOCITY = 5.4;

export function PlayerController() {
  const bodyRef = useRef<RapierRigidBody>(null);
  const fpsHandRef = useRef<THREE.Group>(null);
  const avatarRef = useRef<THREE.Group>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);

  const { camera, gl } = useThree();
  const keysRef = useKeyboardControls();
  const { lookAngles, mouseNdc } = usePointerControls(gl.domElement);

  const headBobClock = useRef(0);
  const fpsCounter = useRef({ frames: 0, lastTime: performance.now() });
  const raycastClock = useRef(0);
  const lastHoveredKey = useRef<string>('');
  const jumpCooldown = useRef(0);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const aimPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.9), []);
  const tempVecA = useMemo(() => new THREE.Vector3(), []);
  const tempVecB = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const body = bodyRef.current;
    if (!body) return;

    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();

    fpsCounter.current.frames += 1;
    const now = performance.now();
    if (now - fpsCounter.current.lastTime >= 400) {
      store.setFps(
        Math.round((fpsCounter.current.frames * 1000) / (now - fpsCounter.current.lastTime))
      );
      fpsCounter.current.frames = 0;
      fpsCounter.current.lastTime = now;
    }

    const pos = body.translation();
    const linvel = body.linvel();
    playerRuntime.position.set(pos.x, pos.y, pos.z);

    // 1. Vật lý di chuyển WASD + Shift + Space
    const k = keysRef.current;
    const inputZ = (k.backward ? 1 : 0) - (k.forward ? 1 : 0);
    const inputX = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const hasMove = inputX !== 0 || inputZ !== 0;
    const speed = k.sprint ? SPRINT_SPEED : WALK_SPEED;

    const refYaw =
      store.cameraMode === 'fps' ? lookAngles.current.yaw : lookAngles.current.orbitAzimuth;
    const moveVec = tempVecA.set(inputX, 0, inputZ);
    if (hasMove) {
      moveVec.normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, refYaw).multiplyScalar(speed);
    }

    let nextVy = linvel.y;
    jumpCooldown.current = Math.max(0, jumpCooldown.current - dt);
    const isGrounded = pos.y < 0.25 && Math.abs(linvel.y) < 0.25;
    if (k.jump && isGrounded && jumpCooldown.current <= 0) {
      nextVy = JUMP_VELOCITY;
      jumpCooldown.current = 0.32;
    }

    body.setLinvel({ x: moveVec.x, y: nextVy, z: moveVec.z }, true);
    playerRuntime.isMoving = hasMove && isGrounded;
    playerRuntime.isSprinting = k.sprint && hasMove;

    // 2. Cập nhật Camera A/B + Đèn pin
    const perspCam = camera as THREE.PerspectiveCamera;

    if (store.cameraMode === 'fps') {
      if (perspCam.fov !== 68) {
        perspCam.fov = 68;
        perspCam.updateProjectionMatrix();
      }

      headBobClock.current = playerRuntime.isMoving
        ? headBobClock.current + dt * (k.sprint ? 13.5 : 9.2)
        : THREE.MathUtils.lerp(headBobClock.current, 0, dt * 6);
      const bobY = playerRuntime.isMoving ? Math.sin(headBobClock.current) * 0.038 : 0;
      const bobX = playerRuntime.isMoving ? Math.cos(headBobClock.current * 0.5) * 0.022 : 0;

      perspCam.quaternion.setFromEuler(
        new THREE.Euler(lookAngles.current.pitch, lookAngles.current.yaw, 0, 'YXZ')
      );
      perspCam.position.set(pos.x + bobX, pos.y + 1.56 + bobY, pos.z);

      const lookDir = tempVecB.set(0, 0, -1).applyQuaternion(perspCam.quaternion).normalize();
      if (Math.abs(lookDir.x) + Math.abs(lookDir.z) > 0.001) {
        playerRuntime.forward.set(lookDir.x, 0, lookDir.z).normalize();
      }
      playerRuntime.throwDirection.copy(lookDir).add(new THREE.Vector3(0, 0.1, 0)).normalize();
      playerRuntime.holdPoint.copy(perspCam.position).addScaledVector(lookDir, 1.45);
      playerRuntime.holdPoint.y = Math.max(0.45, playerRuntime.holdPoint.y - 0.12);

      if (fpsHandRef.current) {
        fpsHandRef.current.visible = true;
        fpsHandRef.current.position.copy(perspCam.position);
        fpsHandRef.current.quaternion.copy(perspCam.quaternion);
        fpsHandRef.current.translateX(0.27 + bobX * 0.4);
        fpsHandRef.current.translateY(-0.24 - Math.abs(bobY) * 0.4);
        fpsHandRef.current.translateZ(-0.44);
      }

      if (spotLightRef.current) {
        spotLightRef.current.position
          .copy(perspCam.position)
          .add(new THREE.Vector3(0.2, -0.15, 0).applyQuaternion(perspCam.quaternion));
        spotTarget.position.copy(perspCam.position).addScaledVector(lookDir, 8);
        spotTarget.updateMatrixWorld();
      }
    } else {
      if (perspCam.fov !== 46) {
        perspCam.fov = 46;
        perspCam.updateProjectionMatrix();
      }
      if (fpsHandRef.current) fpsHandRef.current.visible = false;

      const az = lookAngles.current.orbitAzimuth;
      const desiredCamPos = tempVecB.set(
        pos.x + Math.sin(az) * 6.6,
        pos.y + 5.55,
        pos.z + Math.cos(az) * 6.6
      );
      perspCam.position.lerp(desiredCamPos, 1 - Math.exp(-12 * dt));
      perspCam.lookAt(pos.x, pos.y + 0.85, pos.z);

      raycaster.setFromCamera(mouseNdc.current, perspCam);
      const aimHit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(aimPlane, aimHit)) {
        const dx = aimHit.x - pos.x;
        const dz = aimHit.z - pos.z;
        if (dx * dx + dz * dz > 0.04) {
          const targetYaw = Math.atan2(dx, dz);
          playerRuntime.bodyYaw = targetYaw;
          playerRuntime.forward.set(Math.sin(targetYaw), 0, Math.cos(targetYaw)).normalize();
        }
      }

      playerRuntime.throwDirection
        .copy(playerRuntime.forward)
        .add(new THREE.Vector3(0, 0.22, 0))
        .normalize();
      playerRuntime.holdPoint
        .set(pos.x, pos.y + 1.05, pos.z)
        .addScaledVector(playerRuntime.forward, 1.15);

      if (avatarRef.current) {
        avatarRef.current.position.set(pos.x, pos.y, pos.z);
        avatarRef.current.rotation.y = playerRuntime.bodyYaw;
      }

      if (spotLightRef.current) {
        spotLightRef.current.position
          .set(pos.x, pos.y + 1.12, pos.z)
          .addScaledVector(playerRuntime.forward, 0.35);
        spotTarget.position
          .set(pos.x, pos.y + 0.72, pos.z)
          .addScaledVector(playerRuntime.forward, 7.5);
        spotTarget.updateMatrixWorld();
      }
    }

    // 3. Quét vật thể tương tác ở tần suất 20Hz và CHỈ quét nhánh interactablesRoot (cực nhẹ CPU)
    raycastClock.current += dt;
    if (raycastClock.current < 0.05 || !playerRuntime.interactablesRoot) return;
    raycastClock.current = 0;

    if (store.cameraMode === 'fps') {
      raycaster.setFromCamera(new THREE.Vector2(0, 0), perspCam);
      raycaster.far = 3.1;
    } else {
      raycaster.setFromCamera(mouseNdc.current, perspCam);
      raycaster.far = 18;
    }

    const targets = playerRuntime.interactablesRoot.children;
    const hits = raycaster.intersectObjects(targets, true);
    let detected = null;
    for (const hit of hits) {
      const candidate = resolveInteractTarget(hit.object);
      if (!candidate || (candidate.kind === 'pickup_dynamic' && candidate.id === store.heldDynamicId)) {
        continue;
      }
      if (hit.point.distanceTo(tempVecA.set(pos.x, pos.y + 1.0, pos.z)) <= 3.35) {
        detected = candidate;
        break;
      }
    }

    if (!detected && store.cameraMode === 'low_angle') {
      raycaster.set(tempVecA.set(pos.x, pos.y + 0.95, pos.z), playerRuntime.forward);
      raycaster.far = 2.25;
      for (const hit of raycaster.intersectObjects(targets, true)) {
        const candidate = resolveInteractTarget(hit.object);
        if (candidate && candidate.id !== store.heldDynamicId) {
          detected = candidate;
          break;
        }
      }
    }

    const nextKey = detected ? `${detected.id}:${detected.actionHint}` : '';
    if (nextKey !== lastHoveredKey.current) {
      lastHoveredKey.current = nextKey;
      store.setHoveredTarget(detected);
    }
  });

  return (
    <>
      <RigidBody
        ref={bodyRef}
        colliders={false}
        type="dynamic"
        position={[0, 0.5, 5.2]}
        enabledRotations={[false, false, false]}
        linearDamping={4.5}
        mass={65}
      >
        <CapsuleCollider args={[0.5, 0.34]} position={[0, 0.84, 0]} />
      </RigidBody>

      <PlayerVisualRig
        spotLightRef={spotLightRef}
        spotTarget={spotTarget}
        fpsHandRef={fpsHandRef}
        avatarRef={avatarRef}
      />
    </>
  );
}
