import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { StaticChunk } from '../../../engine/WorldChunkManager';
import { playerRuntime } from '../../../engine/interactionRegistry';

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
  return (
    <group visible={cameraMode !== 'low_angle'} userData={{ noBatch: true }}>
      {children}
    </group>
  );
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
  twoWay?: boolean;
  outerBlockedByFixtureId?: string;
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
  twoWay = true,
  outerBlockedByFixtureId,
  lockedMessage,
}: HingedRoomDoorProps) {
  const isOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const outerClear = useSceneLootStore((s) =>
    outerBlockedByFixtureId ? Boolean(s.fixtures[outerBlockedByFixtureId]) : true
  );
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const doorBodyRef = useRef<RapierRigidBody>(null);
  const currentAngle = useRef(0);
  const activeSwingSign = useRef<1 | -1>(swingSign);
  const prevOpenRef = useRef(isOpen);
  const tempQuat = useMemo(() => new THREE.Quaternion(), []);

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

    // Khi vừa bấm [E] mở cửa: tự nhận diện phía người chơi đang đứng để đẩy cánh mở ra xa (2 chiều)
    if (isOpen && !prevOpenRef.current) {
      if (twoWay) {
        const dx = playerRuntime.position.x - position[0];
        const dz = playerRuntime.position.z - position[2];
        // Vector pháp tuyến +Z cục bộ của khung cửa trong không gian thế giới: (sin(rotY), 0, cos(rotY))
        const sideDot = dx * Math.sin(rotationY) + dz * Math.cos(rotationY);
        let chosenSign: 1 | -1 = Math.abs(sideDot) > 0.04 ? (sideDot >= 0 ? 1 : -1) : swingSign;
        // Nếu phía ngoài (+Z cục bộ, ứng với chosenSign = -1) đang bị cửa cuốn hạ đóng chắn thì tự gạt mở vào trong
        if (chosenSign === -1 && !outerClear) {
          chosenSign = 1;
        }
        activeSwingSign.current = chosenSign;
      } else {
        activeSwingSign.current = swingSign;
      }
    }
    prevOpenRef.current = isOpen;

    // Nếu cửa đang mở ra ngoài mà người chơi hạ cửa cuốn chắn phía trước -> tự thu xoay vào trong tránh xuyên lưới
    if (isOpen && activeSwingSign.current === -1 && !outerClear) {
      activeSwingSign.current = 1;
    }

    const target = !lockedMessage && isOpen ? activeSwingSign.current * Math.PI * 0.56 : 0;
    currentAngle.current = THREE.MathUtils.damp(currentAngle.current, target, 8.5, dt);

    if (doorBodyRef.current) {
      const q = tempQuat.setFromAxisAngle(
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
    : `Nhấn [E] để ${isOpen ? 'đóng' : 'đẩy mở'} ${label}`;

  const doorEmissive = isHovered ? '#5c4626' : '#000000';
  const doorEmissiveInt = isHovered ? 0.5 : 0;
  const jambColor = isGlass ? '#383f47' : '#3d332b';
  const jambTrimColor = isGlass ? '#2c3239' : '#332922';
  const hingeYs = [height * 0.16, height * 0.5, height * 0.84];

  return (
    <group>
      {/* Khung bao cửa giật cấp 2 mặt + nẹp ngưỡng cửa + 3 trụ bản lề */}
      <StaticChunk>
      <group position={position} rotation={[0, rotationY, 0]}>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * (width / 2 + 0.04), height / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.08, height + 0.08, 0.22]} />
              <meshStandardMaterial
                map={isGlass ? metalTex : woodTex}
                color={jambColor}
                roughness={isGlass ? 0.72 : 0.88}
                metalness={isGlass ? 0.38 : 0.04}
              />
            </mesh>
            {[-0.118, 0.118].map((mz, idx) => (
              <mesh key={idx} position={[side * 0.014, 0, mz]}>
                <boxGeometry args={[0.095, height + 0.1, 0.018]} />
                <meshStandardMaterial
                  map={isGlass ? metalTex : woodTex}
                  color={jambTrimColor}
                  roughness={isGlass ? 0.74 : 0.9}
                  metalness={isGlass ? 0.36 : 0.04}
                />
              </mesh>
            ))}
          </group>
        ))}
        {/* Đà ngang đỉnh khuôn + chỉ nẹp 2 mặt */}
        <mesh position={[0, height + 0.04, 0]}>
          <boxGeometry args={[width + 0.16, 0.08, 0.22]} />
          <meshStandardMaterial
            map={isGlass ? metalTex : woodTex}
            color={jambColor}
            roughness={isGlass ? 0.72 : 0.88}
            metalness={isGlass ? 0.38 : 0.04}
          />
        </mesh>
        {[-0.118, 0.118].map((mz, idx) => (
          <mesh key={idx} position={[0, height + 0.048, mz]}>
            <boxGeometry args={[width + 0.22, 0.095, 0.018]} />
            <meshStandardMaterial
              map={isGlass ? metalTex : woodTex}
              color={jambTrimColor}
              roughness={isGlass ? 0.74 : 0.9}
              metalness={isGlass ? 0.36 : 0.04}
            />
          </mesh>
        ))}
        {/* Nẹp ngưỡng cửa kim loại sát sàn */}
        <mesh position={[0, 0.007, 0]} receiveShadow>
          <boxGeometry args={[width + 0.02, 0.014, 0.2]} />
          <meshStandardMaterial map={metalTex} color="#586068" roughness={0.62} metalness={0.45} />
        </mesh>
        {/* 3 Trụ bản lề thép */}
        {hingeYs.map((hy, idx) => (
          <mesh key={idx} position={[-width / 2 - 0.002, hy, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.09, 8]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.56} metalness={0.52} />
          </mesh>
        ))}
      </group>
      </StaticChunk>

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
              {/* Tấm kính cửa mặt tiền đặt âm giữa khung nhôm 4 cạnh */}
              <mesh castShadow>
                <boxGeometry args={[width - 0.1, height - 0.14, 0.032]} />
                <meshStandardMaterial
                  color="#9cc2d1"
                  transparent
                  opacity={0.32}
                  roughness={0.24}
                  emissive={doorEmissive}
                  emissiveIntensity={doorEmissiveInt}
                />
              </mesh>
              {/* Khung nhôm đứng trái/phải */}
              {[-width / 2 + 0.032, width / 2 - 0.032].map((sx, idx) => (
                <mesh key={idx} position={[sx, 0, 0]}>
                  <boxGeometry args={[0.064, height, 0.068]} />
                  <meshStandardMaterial
                    map={metalTex}
                    color="#3f464d"
                    roughness={0.68}
                    metalness={0.42}
                    emissive={doorEmissive}
                    emissiveIntensity={doorEmissiveInt * 0.7}
                  />
                </mesh>
              ))}
              {/* Đố ngang trên, đố giữa tay đẩy & chân cửa kín */}
              <mesh position={[0, height / 2 - 0.035, 0]}>
                <boxGeometry args={[width, 0.07, 0.068]} />
                <meshStandardMaterial map={metalTex} color="#3f464d" roughness={0.68} metalness={0.42} />
              </mesh>
              <mesh position={[0, -0.02, 0]}>
                <boxGeometry args={[width - 0.08, 0.07, 0.064]} />
                <meshStandardMaterial map={metalTex} color="#49515a" roughness={0.64} metalness={0.44} />
              </mesh>
              <mesh position={[0, -height * 0.38, 0]}>
                <boxGeometry args={[width, height * 0.24, 0.072]} />
                <meshStandardMaterial map={metalTex} color="#3b4249" roughness={0.7} metalness={0.42} />
              </mesh>
            </>
          ) : (
            <>
              {/* Lõi cánh cửa gỗ / cửa thép khóa */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[width, height, 0.076]} />
                <meshStandardMaterial
                  map={lockedMessage ? metalTex : woodTex}
                  color={color}
                  roughness={lockedMessage ? 0.72 : 0.86}
                  metalness={lockedMessage ? 0.38 : 0.05}
                  emissive={doorEmissive}
                  emissiveIntensity={doorEmissiveInt}
                />
              </mesh>
              {/* Khung đố cửa nổi 2 mặt (tạo chiều sâu pano âm) */}
              {[-width * 0.41, width * 0.41].map((sx, idx) => (
                <mesh key={idx} position={[sx, 0, 0]}>
                  <boxGeometry args={[width * 0.16, height - 0.02, 0.092]} />
                  <meshStandardMaterial
                    map={lockedMessage ? metalTex : woodTex}
                    color={lockedMessage ? '#3e454d' : '#574131'}
                    roughness={lockedMessage ? 0.7 : 0.87}
                    metalness={lockedMessage ? 0.4 : 0.04}
                    emissive={doorEmissive}
                    emissiveIntensity={doorEmissiveInt * 0.75}
                  />
                </mesh>
              ))}
              {[
                [height * 0.44, height * 0.11],
                [-0.02, height * 0.1],
                [-height * 0.42, height * 0.14],
              ].map(([ry, rh], idx) => (
                <mesh key={idx} position={[0, ry, 0]}>
                  <boxGeometry args={[width * 0.72, rh, 0.092]} />
                  <meshStandardMaterial
                    map={lockedMessage ? metalTex : woodTex}
                    color={lockedMessage ? '#3e454d' : '#574131'}
                    roughness={lockedMessage ? 0.7 : 0.87}
                    metalness={lockedMessage ? 0.4 : 0.04}
                  />
                </mesh>
              ))}
              {/* Tấm thép chống va đạp sát chân cửa */}
              <mesh position={[0, -height / 2 + 0.085, 0]}>
                <boxGeometry args={[width - 0.03, 0.14, 0.096]} />
                <meshStandardMaterial map={metalTex} color="#4c535b" roughness={0.62} metalness={0.46} />
              </mesh>
            </>
          )}

          {/* 3 Lá bản lề ốp mép trái cánh */}
          {hingeYs.map((hy, idx) => (
            <mesh key={idx} position={[-width / 2 + 0.024, hy - height / 2, 0]}>
              <boxGeometry args={[0.044, 0.08, 0.09]} />
              <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.58} metalness={0.5} />
            </mesh>
          ))}

          {/* Cụm ổ khóa + tay nắm gạt kim loại chi tiết 2 mặt */}
          <group position={[width * 0.37, -0.04, 0]}>
            <mesh>
              <boxGeometry args={[0.052, 0.21, 0.098]} />
              <meshStandardMaterial map={metalTex} color="#4b525a" roughness={0.56} metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.106, 10]} />
              <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.52} metalness={0.54} />
            </mesh>
            {[-1, 1].map((side) => (
              <group key={side} position={[0, 0.032, side * 0.054]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.013, 0.014, 0.036, 10]} />
                  <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.52} metalness={0.54} />
                </mesh>
                <mesh position={[-0.052, 0, side * 0.022]}>
                  <boxGeometry args={[0.13, 0.022, 0.018]} />
                  <meshStandardMaterial map={metalTex} color="#c2b08a" roughness={0.5} metalness={0.55} />
                </mesh>
              </group>
            ))}
          </group>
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

  const renderLeaf = (stripeColor: string, isLeft: boolean) => (
    <group position={[0, displayH / 2, 0]} userData={interactMeta}>
      {/* Tấm kính cường lực */}
      <mesh>
        <boxGeometry args={[leafW - 0.08, displayH - 0.14, 0.032]} />
        <meshStandardMaterial
          color="#a4d2e6"
          transparent
          opacity={0.32}
          roughness={0.22}
          emissive={isHovered ? '#5c4626' : '#000000'}
          emissiveIntensity={isHovered ? 0.55 : 0}
        />
      </mesh>
      {/* Khung nhôm đứng 2 biên cánh */}
      {[-(leafW / 2 - 0.028), leafW / 2 - 0.028].map((sx, idx) => (
        <mesh key={idx} position={[sx, 0, 0]}>
          <boxGeometry args={[0.052, displayH, 0.058]} />
          <meshStandardMaterial map={metalTex} color="#3b444f" roughness={0.64} metalness={0.48} />
        </mesh>
      ))}
      {/* Nẹp đỉnh cánh */}
      <mesh position={[0, displayH / 2 - 0.028, 0]}>
        <boxGeometry args={[leafW - 0.01, 0.056, 0.058]} />
        <meshStandardMaterial map={metalTex} color="#3b444f" roughness={0.64} metalness={0.48} />
      </mesh>
      {/* Nẹp chân inox + dải decal ngang chống va kính */}
      <mesh position={[0, -displayH / 2 + 0.07, 0]}>
        <boxGeometry args={[leafW - 0.01, 0.14, 0.062]} />
        <meshStandardMaterial map={metalTex} color="#3b444f" roughness={0.64} metalness={0.48} />
      </mesh>
      {cameraMode !== 'low_angle' && (
        <>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[leafW - 0.08, 0.11, 0.044]} />
            <meshStandardMaterial color={stripeColor} roughness={0.72} />
          </mesh>
          {/* Thanh tay nắm inox dọc sát mép giữa 2 cánh */}
          <mesh position={[isLeft ? leafW / 2 - 0.08 : -(leafW / 2 - 0.08), -0.02, 0.052]}>
            <cylinderGeometry args={[0.012, 0.012, 0.44, 8]} />
            <meshStandardMaterial map={metalTex} color="#c2cbd4" roughness={0.5} metalness={0.55} />
          </mesh>
        </>
      )}
    </group>
  );

  return (
    <group>
      {/* Hộp ray cảm biến trượt phía trên (ẩn khi cutaway 3/4) */}
      <group position={position} visible={cameraMode !== 'low_angle'}>
        <mesh position={[0, height + 0.08, 0]}>
          <boxGeometry args={[width * 1.85, 0.16, 0.18]} />
          <meshStandardMaterial map={metalTex} color="#2c3540" roughness={0.68} metalness={0.45} />
        </mesh>
        {/* Viền gờ nhôm hộp ray */}
        <mesh position={[0, height + 0.005, 0]}>
          <boxGeometry args={[width * 1.86, 0.022, 0.195]} />
          <meshStandardMaterial map={metalTex} color="#4b5563" roughness={0.6} metalness={0.5} />
        </mesh>
        {/* Mắt cảm biến hồng ngoại + đèn báo trạng thái */}
        <mesh position={[0, height + 0.08, 0.095]}>
          <boxGeometry args={[0.28, 0.065, 0.024]} />
          <meshStandardMaterial color="#1b2026" roughness={0.78} />
        </mesh>
        <mesh position={[0, height + 0.08, 0.109]}>
          <boxGeometry args={[0.18, 0.024, 0.006]} />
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
        {renderLeaf('#1957a8', true)}
      </RigidBody>

      {/* Cánh trượt phải */}
      <RigidBody
        ref={rightLeafRef}
        type="kinematicPosition"
        position={[position[0] + leafW / 2, position[1], position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[leafW / 2, height / 2, 0.04]} position={[0, height / 2, 0]} />
        {renderLeaf('#eb6b1c', false)}
      </RigidBody>
    </group>
  );
}
