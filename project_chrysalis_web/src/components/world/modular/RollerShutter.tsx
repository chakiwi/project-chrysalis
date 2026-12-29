import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';

interface RollerShutterProps {
  fixtureId?: string;
  position: [number, number, number];
  width?: number;
  height?: number;
  switchOffsetZ?: number;
  switchSide?: 'left' | 'right';
  label?: string;
  switchLabel?: string;
}

const SLAT_COUNT = 15;

/**
 * Cửa cuốn sắt mặt tiền cơ chế cuộn thật vào lô kỹ thuật:
 * - Các thanh nan rút tuần tự vào trong hộp lô cuốn (không bay xuyên lên mái nhà).
 * - Trục lô tròn bên trong hộp quay và phồng nhẹ theo lượng lá cửa cuộn vào.
 * - Hệ 2 tấm collider lồng nhau (telescoping) tụ gọn vào hộp kỹ thuật khi mở.
 */
export function RollerShutter({
  fixtureId = 'roller_shutter',
  position,
  width = 3.8,
  height = 2.55,
  switchOffsetZ = -0.14,
  switchSide = 'right',
  label = 'Cửa Cuốn Sắt Mặt Tiền',
  switchLabel = 'Công Tắc Cửa Cuốn Mặt Tiền',
}: RollerShutterProps) {
  const isOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);

  const lowerColliderRef = useRef<RapierRigidBody>(null);
  const upperColliderRef = useRef<RapierRigidBody>(null);
  const bottomBarRef = useRef<THREE.Mesh>(null);
  const coilDrumRef = useRef<THREE.Mesh>(null);
  const slatsGroupRef = useRef<THREE.Group>(null);

  // openRatio: 0 = đóng kín sát nền, 1 = cuộn gọn vào hộp lô ở độ cao 2.34m
  const openRatio = useRef(isOpen ? 1 : 0);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const maxLift = height - 0.21;
  const slatStep = (height - 0.08) / SLAT_COUNT;
  const plateHalfH = 0.56; // 2 tấm collider cao 1.12m lồng gọn trong khoảng tường trên cửa (2.34m -> 3.46m)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    openRatio.current = THREE.MathUtils.damp(openRatio.current, isOpen ? 1 : 0, 5.2, dt);
    const p = openRatio.current;
    const bottomY = p * maxLift;

    // 1. Thanh đáy vàng đi lên đến sát mép dưới hộp lô cuốn rồi dừng
    if (bottomBarRef.current) {
      bottomBarRef.current.position.y = bottomY + 0.04;
    }

    // 2. Từng nan cửa đi lên theo thanh đáy; chạm tới miệng hộp lô (height - 0.06) thì cuộn ẩn vào trong lô!
    if (slatsGroupRef.current) {
      const children = slatsGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const slat = children[i];
        const yPos = bottomY + 0.1 + i * slatStep;
        slat.position.y = yPos;
        slat.visible = yPos < height - 0.04;
      }
    }

    // 3. Lô cuốn bên trong hộp kỹ thuật xoay tròn và dày thêm khi cuộn lá cửa vào
    if (coilDrumRef.current) {
      coilDrumRef.current.rotation.x = p * Math.PI * 5;
      const radiusScale = 0.72 + p * 0.42;
      coilDrumRef.current.scale.set(1, radiusScale, radiusScale);
    }

    // 4. Collider vật lý 2 tấm lồng nhau (không vượt quá đỉnh tường mặt tiền)
    if (lowerColliderRef.current) {
      const lowCenterY = THREE.MathUtils.lerp(plateHalfH, height - 0.2 + plateHalfH, p);
      lowerColliderRef.current.setNextKinematicTranslation({
        x: position[0],
        y: position[1] + lowCenterY,
        z: position[2],
      });
    }
    if (upperColliderRef.current) {
      const highCenterY = THREE.MathUtils.lerp(
        plateHalfH * 2.8,
        height - 0.2 + plateHalfH,
        p
      );
      upperColliderRef.current.setNextKinematicTranslation({
        x: position[0],
        y: position[1] + highCenterY,
        z: position[2],
      });
    }
  });

  const switchId = `${fixtureId}_switch`;
  const switchX = switchSide === 'left' ? -(width / 2 + 0.22) : width / 2 + 0.22;
  const isHovered = hoveredId === fixtureId || hoveredId === switchId;
  const interactData = {
    interactTarget: {
      id: fixtureId,
      label,
      actionHint: `Nhấn [E] để ${isOpen ? 'hạ đóng' : 'cuộn mở'} ${label}`,
      kind: 'toggle_fixture' as const,
      payload: { fixtureId },
    },
  };

  return (
    <group>
      <group position={position}>
        {/* Hai thanh ray chữ U dẫn hướng hai bên */}
        <mesh position={[-width / 2 - 0.05, height / 2, 0]} castShadow>
          <boxGeometry args={[0.1, height + 0.12, 0.14]} />
          <meshStandardMaterial map={metalTex} color="#353a40" roughness={0.75} metalness={0.4} />
        </mesh>
        <mesh position={[width / 2 + 0.05, height / 2, 0]} castShadow>
          <boxGeometry args={[0.1, height + 0.12, 0.14]} />
          <meshStandardMaterial map={metalTex} color="#353a40" roughness={0.75} metalness={0.4} />
        </mesh>

        {/* Hộp kỹ thuật chứa lô cuốn phía trên (che kín phần lá cửa cuộn tròn) */}
        <mesh position={[0, height + 0.17, 0.03]} castShadow>
          <boxGeometry args={[width + 0.24, 0.36, 0.36]} />
          <meshStandardMaterial map={metalTex} color="#3e454d" roughness={0.74} metalness={0.4} />
        </mesh>
        {/* Cuộn lô tròn xoay bên trong khe hộp kỹ thuật */}
        <mesh
          ref={coilDrumRef}
          position={[0, height + 0.14, 0.02]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.13, 0.13, width - 0.06, 14]} />
          <meshStandardMaterial map={metalTex} color="#586069" roughness={0.68} metalness={0.45} />
        </mesh>

        {/* Các nan lá cửa cuốn rút tuần tự vào hộp lô */}
        <group ref={slatsGroupRef} userData={interactData}>
          {Array.from({ length: SLAT_COUNT }).map((_, idx) => (
            <mesh key={idx} position={[0, 0.1 + idx * slatStep, 0]} castShadow receiveShadow>
              <boxGeometry args={[width - 0.02, slatStep - 0.01, 0.05]} />
              <meshStandardMaterial
                map={metalTex}
                color={idx % 2 === 0 ? '#636b73' : '#586068'}
                roughness={0.72}
                metalness={0.42}
                emissive={isHovered ? '#5c4626' : '#000000'}
                emissiveIntensity={isHovered ? 0.45 : 0}
              />
            </mesh>
          ))}
        </group>

        {/* Thanh nẹp đáy sơn vàng-đen có tay kéo */}
        <mesh ref={bottomBarRef} position={[0, 0.04, 0]} userData={interactData} castShadow>
          <boxGeometry args={[width, 0.085, 0.08]} />
          <meshStandardMaterial
            color="#b38b39"
            roughness={0.78}
            emissive={isHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={isHovered ? 0.5 : 0}
          />
        </mesh>

        {/* Hộp công tắc bấm tường 2 mặt nhô hẳn khỏi bề dày tường + vùng đệm Hitbox rộng cho góc nhìn 3/4 */}
        <group
          position={[switchX, 1.22, switchOffsetZ]}
          userData={{
            interactTarget: {
              id: switchId,
              label: switchLabel,
              actionHint: `Nhấn [E] để ${isOpen ? 'hạ đóng' : 'cuộn mở'} ${label}`,
              kind: 'toggle_fixture',
              payload: { fixtureId },
            },
          }}
        >
          {/* Hitbox trong suốt mở rộng giúp click chuột / đứng gần ở góc 3/4 bắt dính cực nhạy */}
          <mesh>
            <boxGeometry args={[0.48, 0.65, 0.62]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Thân hộp công tắc xuyên tường nhô rõ cả mặt ngoài vỉa hè lẫn mặt trong tiệm */}
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.26, 0.44]} />
            <meshStandardMaterial
              color="#dfd9cb"
              roughness={0.82}
              emissive={isHovered ? '#66522e' : '#000000'}
              emissiveIntensity={isHovered ? 0.6 : 0}
            />
          </mesh>
          {[0.225, -0.225].map((zPos, idx) => (
            <mesh key={idx} position={[0, 0.04, zPos]}>
              <boxGeometry args={[0.06, 0.06, 0.015]} />
              <meshStandardMaterial
                color={isOpen ? '#34d399' : '#ef4444'}
                emissive={isOpen ? '#34d399' : '#ef4444'}
                emissiveIntensity={1.8}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* 2 tấm Collider Kinematic vô hình lồng gọn trong hộp lô khi mở */}
      <RigidBody
        ref={lowerColliderRef}
        type="kinematicPosition"
        position={[position[0], position[1] + plateHalfH, position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[width / 2, plateHalfH, 0.045]} />
      </RigidBody>
      <RigidBody
        ref={upperColliderRef}
        type="kinematicPosition"
        position={[position[0], position[1] + plateHalfH * 2.8, position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[width / 2, plateHalfH, 0.045]} />
      </RigidBody>
    </group>
  );
}
