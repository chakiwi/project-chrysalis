import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';

interface ModularWallProps {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  /** Tự động hạ thấp mesh tường ở góc nhìn 3/4 để không che khuất nhân vật bên trong */
  cutawayInLowAngle?: boolean;
  withCollider?: boolean;
}

export function ModularWall({
  position,
  size,
  color = '#74797d',
  cutawayInLowAngle = false,
  withCollider = true,
}: ModularWallProps) {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const [w, h, d] = size;

  const isCutaway = cutawayInLowAngle && cameraMode === 'low_angle';
  const bottomWorldY = position[1] - h / 2;
  const hideCompletely = isCutaway && bottomWorldY >= 0.76;
  const cutHeight = 0.72;
  const displayH = isCutaway ? Math.min(h, cutHeight) : h;
  const displayLocalY = isCutaway ? -h / 2 + displayH / 2 : 0;

  return (
    <group position={position}>
      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[w / 2, h / 2, d / 2]} />
        </RigidBody>
      )}
      {!hideCompletely && (
        <>
          <mesh position={[0, displayLocalY, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, displayH, d]} />
            <meshStandardMaterial color={color} roughness={0.92} />
          </mesh>
          {/* Nẹp mặt cắt tường gọn gàng khi hạ thấp ở góc 3/4 */}
          {isCutaway && (
            <mesh position={[0, -h / 2 + displayH + 0.012, 0]}>
              <boxGeometry args={[w + 0.016, 0.026, d + 0.02]} />
              <meshStandardMaterial color="#34383d" roughness={0.85} />
            </mesh>
          )}
          {/* Len chân tường tối màu tạo chiều sâu kiến trúc */}
          {bottomWorldY < 0.2 && (
            <mesh position={[0, -h / 2 + 0.08, 0]}>
              <boxGeometry args={[w + 0.01, 0.16, d + 0.014]} />
              <meshStandardMaterial color="#3c4045" roughness={0.88} />
            </mesh>
          )}
        </>
      )}
    </group>
  );
}

/**
 * Nhóm ẩn tự động khi chuyển sang góc nhìn 3/4 (low_angle):
 * Dùng cho mái hiên mặt tiền, biển hiệu trên cao, dầm trần, đèn treo trần & biển phân khu.
 */
export function UpperCutawayGroup({ children }: { children: React.ReactNode }) {
  const cameraMode = useGameStore((s) => s.cameraMode);
  return <group visible={cameraMode !== 'low_angle'}>{children}</group>;
}

/**
 * Hệ thống Trần Nhà thông minh: Hiện kín 100% ở góc nhìn FPS, tự ẩn khi sang góc 3/4 (~40°).
 */
export function ModularCeiling({
  position,
  size,
}: {
  position: [number, number, number];
  size: [number, number];
}) {
  const cameraMode = useGameStore((s) => s.cameraMode);
  if (cameraMode === 'low_angle') return null;

  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[size[0], 0.16, size[1]]} />
        <meshStandardMaterial color="#585d63" roughness={0.92} />
      </mesh>
    </group>
  );
}

interface HingedRoomDoorProps {
  fixtureId: string;
  label: string;
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  color?: string;
  isGlass?: boolean;
  swingSign?: 1 | -1;
  lockedMessage?: string;
}

export function HingedRoomDoor({
  fixtureId,
  label,
  position,
  rotationY = 0,
  width = 1.05,
  height = 2.18,
  color = '#6e523d',
  isGlass = false,
  swingSign = 1,
  lockedMessage,
}: HingedRoomDoorProps) {
  const isOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const doorBodyRef = useRef<RapierRigidBody>(null);
  const currentAngle = useRef(0);

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const hingeWorld = useMemo(() => {
    const localHinge = new THREE.Vector3(-width / 2, 0, 0).applyAxisAngle(
      THREE.Object3D.DEFAULT_UP,
      rotationY
    );
    return new THREE.Vector3(
      position[0] + localHinge.x,
      position[1],
      position[2] + localHinge.z
    );
  }, [position, rotationY, width]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = !lockedMessage && isOpen ? swingSign * Math.PI * 0.56 : 0;
    currentAngle.current = THREE.MathUtils.damp(currentAngle.current, target, 8.5, dt);

    if (doorBodyRef.current) {
      const q = new THREE.Quaternion().setFromAxisAngle(
        THREE.Object3D.DEFAULT_UP,
        rotationY + currentAngle.current
      );
      doorBodyRef.current.setNextKinematicTranslation({
        x: hingeWorld.x,
        y: hingeWorld.y,
        z: hingeWorld.z,
      });
      doorBodyRef.current.setNextKinematicRotation({
        x: q.x,
        y: q.y,
        z: q.z,
        w: q.w,
      });
    }
  });

  const isHovered = hoveredId === fixtureId;
  const actionHint = lockedMessage
    ? `Nhấn [E] kiểm tra ${label} (Đang khóa)`
    : `Nhấn [E] để ${isOpen ? 'đóng' : 'mở'} ${label}`;

  return (
    <group>
      {/* Khung bao cửa tĩnh */}
      <group position={position} rotation={[0, rotationY, 0]}>
        <mesh position={[-width / 2 - 0.04, height / 2, 0]}>
          <boxGeometry args={[0.08, height + 0.08, 0.22]} />
          <meshStandardMaterial map={woodTex} color="#3d332b" roughness={0.88} />
        </mesh>
        <mesh position={[width / 2 + 0.04, height / 2, 0]}>
          <boxGeometry args={[0.08, height + 0.08, 0.22]} />
          <meshStandardMaterial map={woodTex} color="#3d332b" roughness={0.88} />
        </mesh>
        <mesh position={[0, height + 0.04, 0]}>
          <boxGeometry args={[width + 0.16, 0.08, 0.22]} />
          <meshStandardMaterial map={woodTex} color="#3d332b" roughness={0.88} />
        </mesh>
      </group>

      {/* Cánh cửa xoay bản lề có va chạm thật */}
      <RigidBody
        ref={doorBodyRef}
        type="kinematicPosition"
        position={[hingeWorld.x, hingeWorld.y, hingeWorld.z]}
        colliders={false}
      >
        <CuboidCollider
          args={[width / 2, height / 2, 0.045]}
          position={[width / 2, height / 2, 0]}
        />
        <group
          position={[width / 2, height / 2, 0]}
          userData={{
            interactTarget: {
              id: fixtureId,
              label,
              actionHint,
              kind: 'toggle_fixture',
              payload: lockedMessage
                ? { fixtureId, lockedMessage }
                : { fixtureId },
            },
          }}
        >
          {isGlass ? (
            <>
              {/* Khung nhôm cửa kính mặt tiền */}
              <mesh castShadow>
                <boxGeometry args={[width, height, 0.06]} />
                <meshStandardMaterial
                  color="#9cc2d1"
                  transparent
                  opacity={0.34}
                  roughness={0.25}
                  emissive={isHovered ? '#5c4626' : '#000000'}
                  emissiveIntensity={isHovered ? 0.5 : 0}
                />
              </mesh>
              <mesh position={[0, -height * 0.36, 0]}>
                <boxGeometry args={[width, height * 0.24, 0.07]} />
                <meshStandardMaterial map={metalTex} color="#3f464d" roughness={0.7} metalness={0.4} />
              </mesh>
            </>
          ) : (
            <mesh castShadow receiveShadow>
              <boxGeometry args={[width, height, 0.08]} />
              <meshStandardMaterial
                map={lockedMessage ? metalTex : woodTex}
                color={color}
                roughness={lockedMessage ? 0.72 : 0.86}
                metalness={lockedMessage ? 0.38 : 0.05}
                emissive={isHovered ? '#5c4626' : '#000000'}
                emissiveIntensity={isHovered ? 0.5 : 0}
              />
            </mesh>
          )}

          {/* Tay nắm hai mặt */}
          <mesh position={[width * 0.37, -0.04, 0]}>
            <boxGeometry args={[0.11, 0.04, 0.16]} />
            <meshStandardMaterial map={metalTex} color="#c2b08a" roughness={0.5} metalness={0.55} />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
}

/**
 * Cửa Kính Trượt Đôi Tự Động / Bán Tự Động (Dùng cho mặt tiền Siêu Thị Mini 24H)
 */
export function SlidingGlassDoubleDoor({
  fixtureId,
  label = 'Cửa Kính Trượt Đôi Siêu Thị',
  position,
  width = 2.2,
  height = 2.32,
}: {
  fixtureId: string;
  label?: string;
  position: [number, number, number];
  width?: number;
  height?: number;
}) {
  const isOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const isHovered = useGameStore((s) => s.hoveredTarget?.id === fixtureId);
  const cameraMode = useGameStore((s) => s.cameraMode);

  const leftLeafRef = useRef<RapierRigidBody>(null);
  const rightLeafRef = useRef<RapierRigidBody>(null);
  const slideOffset = useRef(0);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const leafW = width / 2;
  const maxSlide = leafW * 0.88;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = isOpen ? maxSlide : 0;
    slideOffset.current = THREE.MathUtils.damp(slideOffset.current, target, 8.5, dt);

    if (leftLeafRef.current) {
      leftLeafRef.current.setNextKinematicTranslation({
        x: position[0] - leafW / 2 - slideOffset.current,
        y: position[1],
        z: position[2],
      });
    }
    if (rightLeafRef.current) {
      rightLeafRef.current.setNextKinematicTranslation({
        x: position[0] + leafW / 2 + slideOffset.current,
        y: position[1],
        z: position[2],
      });
    }
  });

  const interactMeta = {
    interactTarget: {
      id: fixtureId,
      label,
      actionHint: `Nhấn [E] để ${isOpen ? 'đóng' : 'trượt mở'} ${label}`,
      kind: 'toggle_fixture' as const,
      payload: { fixtureId },
    },
  };

  const displayH = cameraMode === 'low_angle' ? 0.72 : height;

  return (
    <group>
      {/* Hộp ray cảm biến trượt phía trên (ẩn khi cutaway 3/4) */}
      <group position={position} visible={cameraMode !== 'low_angle'}>
        <mesh position={[0, height + 0.08, 0]}>
          <boxGeometry args={[width * 1.85, 0.16, 0.18]} />
          <meshStandardMaterial map={metalTex} color="#2c3540" roughness={0.68} metalness={0.45} />
        </mesh>
        <mesh position={[0, height + 0.08, 0.095]}>
          <boxGeometry args={[0.24, 0.06, 0.02]} />
          <meshStandardMaterial
            color="#1e242b"
            emissive={isOpen ? '#34d399' : '#38bdf8'}
            emissiveIntensity={1.2}
          />
        </mesh>
      </group>

      {/* Cánh trượt trái */}
      <RigidBody
        ref={leftLeafRef}
        type="kinematicPosition"
        position={[position[0] - leafW / 2, position[1], position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[leafW / 2, height / 2, 0.04]} position={[0, height / 2, 0]} />
        <group position={[0, displayH / 2, 0]} userData={interactMeta}>
          <mesh>
            <boxGeometry args={[leafW - 0.02, displayH, 0.05]} />
            <meshStandardMaterial
              color="#a4d2e6"
              transparent
              opacity={0.34}
              roughness={0.22}
              emissive={isHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isHovered ? 0.55 : 0}
            />
          </mesh>
          {/* Nẹp chân inox + dải decal ngang chống va kính */}
          <mesh position={[0, -displayH / 2 + 0.07, 0]}>
            <boxGeometry args={[leafW - 0.01, 0.14, 0.06]} />
            <meshStandardMaterial map={metalTex} color="#3b444f" roughness={0.65} metalness={0.48} />
          </mesh>
          {cameraMode !== 'low_angle' && (
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[leafW - 0.04, 0.11, 0.056]} />
              <meshStandardMaterial color="#1957a8" roughness={0.7} />
            </mesh>
          )}
        </group>
      </RigidBody>

      {/* Cánh trượt phải */}
      <RigidBody
        ref={rightLeafRef}
        type="kinematicPosition"
        position={[position[0] + leafW / 2, position[1], position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[leafW / 2, height / 2, 0.04]} position={[0, height / 2, 0]} />
        <group position={[0, displayH / 2, 0]} userData={interactMeta}>
          <mesh>
            <boxGeometry args={[leafW - 0.02, displayH, 0.05]} />
            <meshStandardMaterial
              color="#a4d2e6"
              transparent
              opacity={0.34}
              roughness={0.22}
              emissive={isHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isHovered ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[0, -displayH / 2 + 0.07, 0]}>
            <boxGeometry args={[leafW - 0.01, 0.14, 0.06]} />
            <meshStandardMaterial map={metalTex} color="#3b444f" roughness={0.65} metalness={0.48} />
          </mesh>
          {cameraMode !== 'low_angle' && (
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[leafW - 0.04, 0.11, 0.056]} />
              <meshStandardMaterial color="#eb6b1c" roughness={0.7} />
            </mesh>
          )}
        </group>
      </RigidBody>
    </group>
  );
}
