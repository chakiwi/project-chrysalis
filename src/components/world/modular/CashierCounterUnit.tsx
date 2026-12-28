import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { ContainerSlotSpec } from '../../../types/game';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { SlotLootNode } from './CatalogItemMesh';

/**
 * Quầy thu ngân kết cấu mộc kín:
 * - Có vách ngăn đứng giữa quầy, sàn đỡ hộc ngăn kéo kín 4 phía (không bị lơ lửng).
 * - Hộc ngăn kéo trượt đóng đủ 5 mặt (đáy, mặt tiền, 2 thanh thành bên, vách hậu + ray kim loại).
 */
export function CashierCounterUnit({
  position,
  rotationY = 0,
  drawerSlots,
  underCounterSlots,
  fixtureId = 'cashier_drawer',
}: {
  position: [number, number, number];
  rotationY?: number;
  drawerSlots: ContainerSlotSpec[];
  underCounterSlots: ContainerSlotSpec[];
  fixtureId?: string;
}) {
  const drawerOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const slideRef = useRef(0);
  const drawerGroupRef = useRef<THREE.Group>(null);

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  useFrame((_, delta) => {
    const target = drawerOpen ? -0.36 : 0;
    slideRef.current = THREE.MathUtils.damp(slideRef.current, target, 10, Math.min(delta, 0.05));
    if (drawerGroupRef.current) {
      drawerGroupRef.current.position.z = 0.02 + slideRef.current;
    }
  });

  const isDrawerHovered = hoveredId === fixtureId;

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[0.9, 0.48, 0.38]} position={[0, 0.48, 0]} />

      {/* Mặt bàn quầy trên cùng */}
      <mesh position={[0, 0.94, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.84, 0.06, 0.78]} />
        <meshStandardMaterial map={woodTex} color="#574334" roughness={0.85} />
      </mesh>
      {/* Yếm gỗ che kín mặt tiền (+Z) và 2 vách hông */}
      <mesh position={[0, 0.46, 0.34]} castShadow receiveShadow>
        <boxGeometry args={[1.78, 0.9, 0.07]} />
        <meshStandardMaterial map={woodTex} color="#6b5341" roughness={0.88} />
      </mesh>
      <mesh position={[-0.85, 0.46, 0]} castShadow>
        <boxGeometry args={[0.08, 0.9, 0.74]} />
        <meshStandardMaterial map={woodTex} color="#614b3a" roughness={0.88} />
      </mesh>
      <mesh position={[0.85, 0.46, 0]} castShadow>
        <boxGeometry args={[0.08, 0.9, 0.74]} />
        <meshStandardMaterial map={woodTex} color="#614b3a" roughness={0.88} />
      </mesh>
      {/* Bệ chân đế sát sàn & mặt đáy hộc gầm quầy */}
      <mesh position={[0, 0.08, -0.02]} receiveShadow>
        <boxGeometry args={[1.72, 0.16, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#3d2f24" roughness={0.92} />
      </mesh>

      {/* KẾT CẤU ĐỠ BÊN TRONG QUẦY (Chống cảm giác ngăn kéo bay lơ lửng!) */}
      {/* Vách ngăn dọc giữa quầy chia khoang trái & khoang ngăn kéo phải */}
      <mesh position={[-0.08, 0.54, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.76, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#523f31" roughness={0.9} />
      </mesh>
      {/* Tấm sàn ngang đỡ ngay dưới đáy buồng ngăn kéo (y = 0.63) + tấm chắn khoang trên bên trái */}
      <mesh position={[0.38, 0.63, -0.02]} receiveShadow>
        <boxGeometry args={[0.88, 0.045, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#4d3b2e" roughness={0.89} />
      </mesh>
      <mesh position={[-0.46, 0.63, -0.02]} receiveShadow>
        <boxGeometry args={[0.72, 0.045, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#4d3b2e" roughness={0.89} />
      </mesh>
      {/* Tấm yếm gỗ mặt sau che gọn khoang trên bên trái để đồng bộ với mặt ngăn kéo phải */}
      <mesh position={[-0.46, 0.77, -0.34]}>
        <boxGeometry args={[0.72, 0.24, 0.04]} />
        <meshStandardMaterial map={woodTex} color="#5c4738" roughness={0.88} />
      </mesh>

      {/* Máy tính tiền cổ điển trên mặt quầy */}
      <group position={[-0.45, 1.08, 0.06]}>
        <mesh castShadow>
          <boxGeometry args={[0.38, 0.22, 0.34]} />
          <meshStandardMaterial color="#c9c2b2" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.15, -0.06]}>
          <boxGeometry args={[0.26, 0.1, 0.08]} />
          <meshStandardMaterial color="#2b3036" roughness={0.7} />
        </mesh>
      </group>

      {/* 3 Slot Hộc Gầm Quầy (nằm gọn trong 2 khoang dưới sàn đỡ y = 0.63) */}
      {underCounterSlots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}

      {/* HỘC NGĂN KÉO TRƯỢT ĐỦ 5 MẶT (Đáy + 2 Thành Bên + Vách Hậu + Mặt Tiền + Ray Sắt) */}
      <group ref={drawerGroupRef} position={[0.38, 0.75, 0.02]}>
        <group
          userData={{
            interactTarget: {
              id: fixtureId,
              label: 'Ngăn Kéo Quầy Thu Ngân',
              actionHint: `Nhấn [E] để ${drawerOpen ? 'đóng' : 'kéo mở'} Ngăn Kéo Thu Ngân`,
              kind: 'toggle_fixture',
              payload: { fixtureId },
            },
          }}
        >
          {/* Đáy hộp ngăn kéo */}
          <mesh position={[0, -0.08, -0.05]} receiveShadow>
            <boxGeometry args={[0.74, 0.028, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#47362a" roughness={0.9} />
          </mesh>
          {/* 2 Thanh thành gỗ bên trái & phải của ngăn kéo */}
          <mesh position={[-0.36, -0.01, -0.05]} castShadow>
            <boxGeometry args={[0.03, 0.15, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#634d3c" roughness={0.87} />
          </mesh>
          <mesh position={[0.36, -0.01, -0.05]} castShadow>
            <boxGeometry args={[0.03, 0.15, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#634d3c" roughness={0.87} />
          </mesh>
          {/* 2 Thanh ray trượt kim loại ốp sát hai bên hông ngăn kéo */}
          <mesh position={[-0.38, -0.03, -0.04]}>
            <boxGeometry args={[0.014, 0.032, 0.54]} />
            <meshStandardMaterial map={metalTex} color="#8f979e" roughness={0.5} metalness={0.55} />
          </mesh>
          <mesh position={[0.38, -0.03, -0.04]}>
            <boxGeometry args={[0.014, 0.032, 0.54]} />
            <meshStandardMaterial map={metalTex} color="#8f979e" roughness={0.5} metalness={0.55} />
          </mesh>
          {/* Vách hậu chắn lưng ngăn kéo */}
          <mesh position={[0, -0.01, 0.22]}>
            <boxGeometry args={[0.74, 0.15, 0.03]} />
            <meshStandardMaterial map={woodTex} color="#574334" roughness={0.89} />
          </mesh>
          {/* Mặt tiền ngăn kéo + Tay nắm đồng */}
          <mesh position={[0, 0.01, -0.35]} castShadow>
            <boxGeometry args={[0.82, 0.23, 0.04]} />
            <meshStandardMaterial
              map={woodTex}
              color="#755c48"
              roughness={0.85}
              emissive={isDrawerHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isDrawerHovered ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[0, 0.01, -0.38]}>
            <boxGeometry args={[0.18, 0.032, 0.04]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.5} metalness={0.5} />
          </mesh>
        </group>

        {drawerOpen &&
          drawerSlots.map((slot) => <SlotLootNode key={slot.slotId} slot={slot} />)}
      </group>
    </RigidBody>
  );
}
