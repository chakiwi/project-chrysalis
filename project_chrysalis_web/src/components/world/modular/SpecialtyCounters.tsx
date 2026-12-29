import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { ContainerSlotSpec } from '../../../types/game';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import {
  getCorrugatedMetalTexture,
  getPegboardTexture,
} from '../../../engine/storeProceduralTextures';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { SlotLootNode } from './CatalogItemMesh';
import { StaticChunk } from '../../../engine/WorldChunkManager';

/**
 * 1. Bàn Cưa & Trạm Gia Công Cơ Khí (Tiệm Vật Liệu Xây Dựng)
 * Khung thép, mặt ván gỗ dày, đĩa cưa tròn, ê-tô kẹp sắt & máy khoan bàn prop.
 */
export function WorkbenchSawTable({
  position,
  rotationY = 0,
  slots,
}: {
  position: [number, number, number];
  rotationY?: number;
  slots: ContainerSlotSpec[];
}) {
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[1.15, 0.45, 0.46]} position={[0, 0.45, 0]} />
      <StaticChunk>
      {/* Mặt gỗ ván dày & mâm sắt tầng dưới */}
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.07, 0.92]} />
        <meshStandardMaterial map={woodTex} color="#785a3d" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.21, 0]} receiveShadow>
        <boxGeometry args={[2.14, 0.04, 0.8]} />
        <meshStandardMaterial map={metalTex} color="#3d434a" roughness={0.8} metalness={0.35} />
      </mesh>
      {[
        [-1.05, -0.38],
        [1.05, -0.38],
        [-1.05, 0.38],
        [1.05, 0.38],
      ].map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, 0.44, lz]} castShadow>
          <boxGeometry args={[0.08, 0.88, 0.08]} />
          <meshStandardMaterial map={metalTex} color="#32383f" roughness={0.76} metalness={0.4} />
        </mesh>
      ))}
      {/* Cụm đĩa cưa bàn kim loại ở giữa + chụp bảo vệ sơn đỏ cam */}
      <group position={[-0.02, 0.94, -0.04]}>
        <mesh position={[0, -0.015, 0]}>
          <boxGeometry args={[0.42, 0.02, 0.5]} />
          <meshStandardMaterial map={metalTex} color="#4d555e" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.012, 18]} />
          <meshStandardMaterial map={metalTex} color="#b8c0c8" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.13, -0.05]}>
          <boxGeometry args={[0.05, 0.08, 0.34]} />
          <meshStandardMaterial color="#b8432e" roughness={0.75} />
        </mesh>
      </group>

      {/* Ê-tô kẹp sắt góc bàn phải */}
      <group position={[0.94, 0.95, 0.34]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.13, 0.18]} />
          <meshStandardMaterial map={metalTex} color="#365369" roughness={0.65} metalness={0.48} />
        </mesh>
        <mesh position={[0, 0.02, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.14, 8]} />
          <meshStandardMaterial map={metalTex} color="#9aa3ab" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* Máy khoan bàn đứng (Bench Drill Press Prop) ở góc sau bên trái */}
      <group position={[-0.88, 0.92, -0.24]}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.24, 0.04, 0.3]} />
          <meshStandardMaterial map={metalTex} color="#353c42" roughness={0.72} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.3, -0.08]}>
          <cylinderGeometry args={[0.032, 0.036, 0.56, 10]} />
          <meshStandardMaterial map={metalTex} color="#7d868f" roughness={0.5} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.56, -0.02]}>
          <boxGeometry args={[0.18, 0.16, 0.34]} />
          <meshStandardMaterial color="#c75722" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.4, 0.06]}>
          <cylinderGeometry args={[0.014, 0.008, 0.18, 8]} />
          <meshStandardMaterial map={metalTex} color="#adb6bf" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>

      </StaticChunk>

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}
    </RigidBody>
  );
}

/**
 * Bảng Lỗ Treo Dụng Cụ (Pegboard) gắn tường phía trên Bàn Thợ: treo cờ-lê, kìm, cưa tay, thước góc.
 */
export function WorkbenchPegboard({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const pegTex = useMemo(() => getPegboardTexture(), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <StaticChunk>
      {/* Tấm bảng lỗ gỗ ép khung sắt */}
      <mesh>
        <boxGeometry args={[2.05, 0.96, 0.04]} />
        <meshStandardMaterial map={pegTex} roughness={0.86} />
      </mesh>

      {/* Bộ 3 cờ-lê thép xếp theo cỡ */}
      {[-0.72, -0.56, -0.42].map((wx, idx) => (
        <group key={idx} position={[wx, 0.14 - idx * 0.03, 0.032]}>
          <mesh>
            <boxGeometry args={[0.035, 0.36 - idx * 0.05, 0.016]} />
            <meshStandardMaterial map={metalTex} color="#b5bec7" metalness={0.62} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.18 - idx * 0.025, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 0.018, 10]} />
            <meshStandardMaterial map={metalTex} color="#b5bec7" metalness={0.62} roughness={0.42} />
          </mesh>
        </group>
      ))}

      {/* Kìm cắt điện cán đỏ & Tua-vít cán vàng */}
      <group position={[-0.14, 0.12, 0.032]}>
        <mesh position={[-0.03, -0.08, 0]} rotation={[0, 0, 0.14]}>
          <boxGeometry args={[0.026, 0.18, 0.02]} />
          <meshStandardMaterial color="#c43b2d" roughness={0.75} />
        </mesh>
        <mesh position={[0.03, -0.08, 0]} rotation={[0, 0, -0.14]}>
          <boxGeometry args={[0.026, 0.18, 0.02]} />
          <meshStandardMaterial color="#c43b2d" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[0.06, 0.11, 0.02]} />
          <meshStandardMaterial map={metalTex} color="#5e666e" metalness={0.55} roughness={0.48} />
        </mesh>
      </group>
      <group position={[0.12, 0.12, 0.032]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.045, 0.12, 0.03]} />
          <meshStandardMaterial color="#e0a42b" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.2, 8]} />
          <meshStandardMaterial map={metalTex} color="#a9b2ba" metalness={0.65} roughness={0.4} />
        </mesh>
      </group>

      {/* Cưa tay bản rộng treo ngang */}
      <group position={[0.56, 0.18, 0.032]}>
        <mesh position={[-0.24, 0, 0]}>
          <boxGeometry args={[0.12, 0.16, 0.028]} />
          <meshStandardMaterial color="#c75722" roughness={0.78} />
        </mesh>
        <mesh position={[0.08, 0, 0]}>
          <boxGeometry args={[0.52, 0.11, 0.01]} />
          <meshStandardMaterial map={metalTex} color="#9da6b0" metalness={0.68} roughness={0.38} />
        </mesh>
      </group>

      {/* Thước vuông chữ L của thợ mộc/cơ khí */}
      <group position={[0.52, -0.2, 0.032]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.42, 0.036, 0.012]} />
          <meshStandardMaterial color="#d9a12b" roughness={0.65} />
        </mesh>
        <mesh position={[-0.19, -0.05, 0]}>
          <boxGeometry args={[0.036, 0.26, 0.012]} />
          <meshStandardMaterial color="#d9a12b" roughness={0.65} />
        </mesh>
      </group>
      </StaticChunk>
    </group>
  );
}

/**
 * 2. Quầy Giao Dịch Thô Mộc Bọc Tôn & Góc Sắt (Tiệm Vật Liệu Xây Dựng)
 * Bàn gỗ bọc tôn sóng, nẹp góc sắt đen, máy tính bỏ túi cũ, chồng sổ hóa đơn dày + ngăn kéo trượt.
 */
export function HardwareRusticCounter({
  position,
  rotationY = 0,
  topSlot,
  drawerSlots,
  underCounterSlots,
  fixtureId = 'hw_cashier_drawer',
}: {
  position: [number, number, number];
  rotationY?: number;
  topSlot: ContainerSlotSpec;
  drawerSlots: ContainerSlotSpec[];
  underCounterSlots: ContainerSlotSpec[];
  fixtureId?: string;
}) {
  const drawerOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const isHovered = useGameStore((s) => s.hoveredTarget?.id === fixtureId);
  const slideRef = useRef(0);
  const drawerGroupRef = useRef<THREE.Group>(null);

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const tinTex = useMemo(() => getCorrugatedMetalTexture('#677078', true, 4, 1), []);

  useFrame((_, delta) => {
    const target = drawerOpen ? -0.36 : 0;
    slideRef.current = THREE.MathUtils.damp(slideRef.current, target, 10, Math.min(delta, 0.05));
    if (drawerGroupRef.current) {
      drawerGroupRef.current.position.z = 0.02 + slideRef.current;
    }
  });

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[0.96, 0.48, 0.4]} position={[0, 0.48, 0]} />

      <StaticChunk>
      {/* Mặt bàn gỗ dày thô mộc + Nẹp góc sắt V quanh mép bàn */}
      <mesh position={[0, 0.94, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.92, 0.07, 0.8]} />
        <meshStandardMaterial map={woodTex} color="#6b5039" roughness={0.87} />
      </mesh>
      {/* Yếm trước bọc tôn sóng gỉ nhẹ + 2 cột góc bọc sắt V đen */}
      <mesh position={[0, 0.46, 0.36]} castShadow receiveShadow>
        <boxGeometry args={[1.84, 0.88, 0.06]} />
        <meshStandardMaterial map={tinTex} roughness={0.72} metalness={0.38} />
      </mesh>
      {[-0.91, 0.91].map((cx, idx) => (
        <mesh key={idx} position={[cx, 0.46, 0.365]}>
          <boxGeometry args={[0.07, 0.9, 0.08]} />
          <meshStandardMaterial map={metalTex} color="#282d33" roughness={0.7} metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[-0.88, 0.46, 0]} castShadow>
        <boxGeometry args={[0.08, 0.88, 0.74]} />
        <meshStandardMaterial map={woodTex} color="#594330" roughness={0.88} />
      </mesh>
      <mesh position={[0.88, 0.46, 0]} castShadow>
        <boxGeometry args={[0.08, 0.88, 0.74]} />
        <meshStandardMaterial map={woodTex} color="#594330" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.08, -0.02]} receiveShadow>
        <boxGeometry args={[1.76, 0.16, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#3a2c20" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.63, -0.02]}>
        <boxGeometry args={[1.72, 0.045, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#4d3b2c" roughness={0.89} />
      </mesh>

      {/* Máy tính bỏ túi Casio cũ + Chồng sổ hóa đơn xuất kho dày + Ống bút sắt trên mặt bàn */}
      <group position={[-0.56, 0.985, 0.08]} rotation={[0, 0.16, 0]}>
        <mesh>
          <boxGeometry args={[0.18, 0.028, 0.23]} />
          <meshStandardMaterial color="#30353b" roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.016, -0.06]}>
          <boxGeometry args={[0.14, 0.008, 0.055]} />
          <meshStandardMaterial color="#7d8f7a" roughness={0.5} />
        </mesh>
      </group>
      <group position={[-0.18, 0.98, 0.12]} rotation={[0, -0.08, 0]}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.24, 0.045, 0.3]} />
          <meshStandardMaterial color="#c7b28f" roughness={0.9} />
        </mesh>
        <mesh position={[0.02, 0.06, -0.01]} rotation={[0, 0.12, 0]}>
          <boxGeometry args={[0.22, 0.036, 0.28]} />
          <meshStandardMaterial color="#ad4b39" roughness={0.88} />
        </mesh>
      </group>
      <mesh position={[-0.75, 1.04, -0.14]}>
        <cylinderGeometry args={[0.045, 0.045, 0.13, 10]} />
        <meshStandardMaterial map={metalTex} color="#525a61" metalness={0.45} roughness={0.65} />
      </mesh>

      </StaticChunk>

      {/* Slot ghim cố định Sổ Kế Toán + Hộc Gầm Quầy */}
      <SlotLootNode slot={topSlot} />
      {underCounterSlots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}

      {/* Hộc ngăn kéo trượt */}
      <group ref={drawerGroupRef} position={[0.4, 0.75, 0.02]}>
        <group
          userData={{
            interactTarget: {
              id: fixtureId,
              label: 'Ngăn Kéo Bàn Vật Liệu',
              actionHint: `Nhấn [E] để ${drawerOpen ? 'đóng' : 'kéo mở'} Ngăn Kéo Bàn Vật Liệu`,
              kind: 'toggle_fixture',
              payload: { fixtureId },
            },
          }}
        >
          <mesh position={[0, -0.08, -0.05]}>
            <boxGeometry args={[0.74, 0.028, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#47362a" roughness={0.9} />
          </mesh>
          <mesh position={[-0.36, -0.01, -0.05]}>
            <boxGeometry args={[0.03, 0.15, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#634d3c" roughness={0.87} />
          </mesh>
          <mesh position={[0.36, -0.01, -0.05]}>
            <boxGeometry args={[0.03, 0.15, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#634d3c" roughness={0.87} />
          </mesh>
          <mesh position={[0, 0.01, -0.35]} castShadow>
            <boxGeometry args={[0.82, 0.23, 0.04]} />
            <meshStandardMaterial
              map={woodTex}
              color="#6e543f"
              roughness={0.85}
              emissive={isHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isHovered ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[0, 0.01, -0.38]}>
            <boxGeometry args={[0.18, 0.032, 0.04]} />
            <meshStandardMaterial map={metalTex} color="#333940" roughness={0.55} metalness={0.5} />
          </mesh>
        </group>

        {drawerOpen &&
          drawerSlots.map((slot) => <SlotLootNode key={slot.slotId} slot={slot} />)}
      </group>
    </RigidBody>
  );
}

/**
 * 3. Quầy Bán Thuốc Chữ L Dài (Hiệu Thuốc Tây)
 * Mặt quầy kính trưng bày (có hàng thuốc giả lập bên dưới mặt kính), vách kính chắn giọt bắn phía trên,
 * máy tính + máy in hóa đơn + khay đựng tiền, giữ nguyên slot cố định Sổ theo dõi đơn thuốc.
 */
export function PharmacyGlassCounter({
  position,
  rotationY = 0,
  topSlots,
  drawerSlots,
  fixtureId = 'ph_counter_drawer',
}: {
  position: [number, number, number];
  rotationY?: number;
  topSlots: ContainerSlotSpec[];
  drawerSlots: ContainerSlotSpec[];
  fixtureId?: string;
}) {
  const drawerOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const isHovered = useGameStore((s) => s.hoveredTarget?.id === fixtureId);
  const slideRef = useRef(0);
  const drawerGroupRef = useRef<THREE.Group>(null);

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  useFrame((_, delta) => {
    const target = drawerOpen ? -0.34 : 0;
    slideRef.current = THREE.MathUtils.damp(slideRef.current, target, 10, Math.min(delta, 0.05));
    if (drawerGroupRef.current) {
      drawerGroupRef.current.position.z = 0.02 + slideRef.current;
    }
  });

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      {/* Collider chữ L gồm 2 hộp tĩnh gọn gàng */}
      <CuboidCollider args={[1.45, 0.49, 0.37]} position={[0, 0.49, 0]} />
      <CuboidCollider args={[0.36, 0.49, 0.65]} position={[-1.45, 0.49, 0.92]} />

      <StaticChunk>
      {/* --- CÁNH CHÍNH DÀI 2.9m --- */}
      <mesh position={[0, 0.29, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.9, 0.58, 0.72]} />
        <meshStandardMaterial color="#e0ece7" roughness={0.82} />
      </mesh>
      {/* Dải chân xanh lá y tế chuẩn GPP */}
      <mesh position={[0, 0.08, 0.365]}>
        <boxGeometry args={[2.92, 0.16, 0.015]} />
        <meshStandardMaterial color="#15825e" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.59, 0]}>
        <boxGeometry args={[2.82, 0.03, 0.66]} />
        <meshStandardMaterial color="#f2f7f5" roughness={0.75} />
      </mesh>

      {/* Hàng hộp thuốc & vỉ thuốc giả lập trưng bày bên dưới lồng kính + Đèn LED hắt nhẹ */}
      <mesh position={[0, 0.92, 0.24]}>
        <boxGeometry args={[2.6, 0.018, 0.02]} />
        <meshStandardMaterial color="#dffcf2" emissive="#a8f0d8" emissiveIntensity={0.85} />
      </mesh>
      {[
        { x: -1.05, c: '#298a69', w: 0.18 },
        { x: -0.82, c: '#e07a38', w: 0.15 },
        { x: -0.58, c: '#2b6fa6', w: 0.2 },
        { x: -0.32, c: '#d94c4c', w: 0.16 },
        { x: 0.68, c: '#389474', w: 0.18 },
        { x: 0.92, c: '#7a58a6', w: 0.16 },
        { x: 1.14, c: '#d69e2e', w: 0.18 },
      ].map((b, idx) => (
        <mesh key={idx} position={[b.x, 0.66, 0.14]}>
          <boxGeometry args={[b.w, 0.11, 0.12]} />
          <meshStandardMaterial color={b.c} roughness={0.78} />
        </mesh>
      ))}

      {/* Mặt kính trưng bày phía trước & mặt bàn kính cường lực */}
      <mesh position={[0, 0.78, 0.34]}>
        <boxGeometry args={[2.84, 0.36, 0.025]} />
        <meshStandardMaterial color="#bce3eb" transparent opacity={0.3} roughness={0.18} />
      </mesh>
      <mesh position={[-1.42, 0.78, 0]}>
        <boxGeometry args={[0.06, 0.38, 0.72]} />
        <meshStandardMaterial color="#c4d6cf" roughness={0.82} />
      </mesh>
      <mesh position={[1.42, 0.78, 0]}>
        <boxGeometry args={[0.06, 0.38, 0.72]} />
        <meshStandardMaterial color="#c4d6cf" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.97, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.94, 0.04, 0.76]} />
        <meshStandardMaterial color="#e8f3ef" roughness={0.68} />
      </mesh>

      {/* Vách kính chắn giọt bắn phía trên mặt quầy (Sneeze Guard) có cửa lùa đưa thuốc */}
      <group position={[0.15, 1.24, 0.28]}>
        {[-1.1, 0, 1.1].map((px, idx) => (
          <mesh key={idx} position={[px, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.5, 8]} />
            <meshStandardMaterial map={metalTex} color="#b8c4cc" metalness={0.55} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[2.24, 0.38, 0.018]} />
          <meshStandardMaterial color="#c7eaf2" transparent opacity={0.26} roughness={0.15} />
        </mesh>
      </group>

      {/* Máy tính dược sĩ + Máy in hóa đơn nhiệt + Khay đựng tiền trên quầy */}
      <group position={[0.98, 1.0, -0.04]}>
        {/* Màn hình máy tính xoay về phía dược sĩ (-Z) */}
        <mesh position={[0, 0.16, 0.06]}>
          <boxGeometry args={[0.38, 0.25, 0.03]} />
          <meshStandardMaterial color="#252c33" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.16, 0.042]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.34, 0.21]} />
          <meshStandardMaterial color="#bae8dc" emissive="#5cd6b3" emissiveIntensity={0.65} />
        </mesh>
        <mesh position={[0, 0.02, 0.06]}>
          <boxGeometry args={[0.14, 0.03, 0.12]} />
          <meshStandardMaterial color="#323a42" roughness={0.7} />
        </mesh>
        {/* Máy in hóa đơn + cuộn bill trắng */}
        <mesh position={[-0.32, 0.06, 0.04]}>
          <boxGeometry args={[0.15, 0.12, 0.18]} />
          <meshStandardMaterial color="#dce3e8" roughness={0.72} />
        </mesh>
        <mesh position={[-0.32, 0.13, 0.04]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.09, 0.06, 0.01]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
        {/* Khay đựng tiền lẻ */}
        <mesh position={[-0.54, 0.02, 0.06]}>
          <boxGeometry args={[0.2, 0.035, 0.15]} />
          <meshStandardMaterial color="#1d785a" roughness={0.75} />
        </mesh>
      </group>

      {/* Biểu tượng chữ thập xanh lớn mặt trước quầy */}
      <mesh position={[0, 0.34, 0.366]}>
        <boxGeometry args={[0.28, 0.09, 0.012]} />
        <meshStandardMaterial color="#14825c" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.34, 0.366]}>
        <boxGeometry args={[0.09, 0.28, 0.012]} />
        <meshStandardMaterial color="#14825c" roughness={0.75} />
      </mesh>

      {/* --- CÁNH NGẮN CHỮ L BÊN TRÁI (X = -1.45, Z ∈ [0.36, 1.56]) --- */}
      <group position={[-1.45, 0, 0.96]}>
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.96, 1.2]} />
          <meshStandardMaterial color="#dce8e3" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.97, 0]} castShadow>
          <boxGeometry args={[0.74, 0.04, 1.24]} />
          <meshStandardMaterial color="#eaf5f1" roughness={0.7} />
        </mesh>
        <mesh position={[-0.355, 0.08, 0]}>
          <boxGeometry args={[0.015, 0.16, 1.22]} />
          <meshStandardMaterial color="#15825e" roughness={0.76} />
        </mesh>
        {/* Hộp đựng cồn rửa tay sát khuẩn & khay tư vấn trên cánh chữ L */}
        <mesh position={[0, 1.08, 0.3]}>
          <cylinderGeometry args={[0.045, 0.05, 0.18, 10]} />
          <meshStandardMaterial color="#58b89c" roughness={0.5} />
        </mesh>
      </group>

      </StaticChunk>

      {topSlots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}

      {/* Hộc ngăn kéo thuốc kiểm soát trượt mở bằng [E] */}
      <group ref={drawerGroupRef} position={[-0.42, 0.44, 0.02]}>
        <group
          userData={{
            interactTarget: {
              id: fixtureId,
              label: 'Ngăn Kéo Thuốc Kiểm Soát',
              actionHint: `Nhấn [E] để ${drawerOpen ? 'đóng' : 'kéo mở'} Ngăn Kéo Thuốc`,
              kind: 'toggle_fixture',
              payload: { fixtureId },
            },
          }}
        >
          <mesh position={[0, -0.07, -0.05]}>
            <boxGeometry args={[0.68, 0.025, 0.52]} />
            <meshStandardMaterial map={woodTex} color="#9eb0a9" roughness={0.88} />
          </mesh>
          <mesh position={[-0.33, -0.01, -0.05]}>
            <boxGeometry args={[0.028, 0.13, 0.52]} />
            <meshStandardMaterial color="#b4c4be" roughness={0.86} />
          </mesh>
          <mesh position={[0.33, -0.01, -0.05]}>
            <boxGeometry args={[0.028, 0.13, 0.52]} />
            <meshStandardMaterial color="#b4c4be" roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.01, 0.2]}>
            <boxGeometry args={[0.68, 0.13, 0.028]} />
            <meshStandardMaterial color="#b4c4be" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0, -0.33]} castShadow>
            <boxGeometry args={[0.74, 0.19, 0.04]} />
            <meshStandardMaterial
              color="#dce6e2"
              roughness={0.82}
              emissive={isHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isHovered ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[0, 0, -0.36]}>
            <boxGeometry args={[0.16, 0.028, 0.035]} />
            <meshStandardMaterial map={metalTex} color="#9aa6ad" roughness={0.45} metalness={0.55} />
          </mesh>
        </group>

        {drawerOpen &&
          drawerSlots.map((slot) => <SlotLootNode key={slot.slotId} slot={slot} />)}
      </group>
    </RigidBody>
  );
}

/**
 * 4. Tủ Kệ Ngăn Kéo Thuốc Nhiều Tầng (Hiệu Thuốc)
 * Khi tallToCeiling = true: Cao kịch trần (3.08m) với dàn hộc ngăn kéo chia ô nhỏ kiểu quầy dược cổ điển + cụm thuốc trang trí kín kệ.
 */
export function MedicineDrawerCabinet({
  position,
  rotationY = 0,
  slots,
  tallToCeiling = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  slots: ContainerSlotSpec[];
  tallToCeiling?: boolean;
}) {
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const w = 1.64;
  const h = tallToCeiling ? 3.06 : 1.98;
  const d = 0.48;

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[w / 2, 1.0, d / 2]} position={[0, 1.0, 0]} />

      <StaticChunk>
      {/* Bệ ngăn kéo dược phẩm chia ô nhỏ 4x3 tầng dưới (12 ngăn kéo có nhãn trắng đặc trưng) */}
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.72, d]} />
        <meshStandardMaterial color="#cfe0da" roughness={0.84} />
      </mesh>
      {[-0.57, -0.19, 0.19, 0.57].map((dx) =>
        [0.14, 0.36, 0.58].map((dy) => (
          <group key={`${dx}_${dy}`} position={[dx, dy, d / 2 + 0.014]}>
            <mesh>
              <boxGeometry args={[0.34, 0.18, 0.022]} />
              <meshStandardMaterial map={woodTex} color="#eaf2ef" roughness={0.82} />
            </mesh>
            {/* Nhãn tên hoạt chất & tay nắm kim loại */}
            <mesh position={[0, 0.035, 0.013]}>
              <planeGeometry args={[0.18, 0.045]} />
              <meshStandardMaterial color="#187a59" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.03, 0.018]}>
              <boxGeometry args={[0.08, 0.02, 0.018]} />
              <meshStandardMaterial color="#78858a" metalness={0.45} roughness={0.5} />
            </mesh>
          </group>
        ))
      )}

      {/* Khung tủ kệ thuốc 3 tầng x 3 slot ở tầm tay với */}
      <mesh position={[0, 1.35, -d / 2 + 0.03]} castShadow>
        <boxGeometry args={[w, 1.26, 0.05]} />
        <meshStandardMaterial color="#e0ece7" roughness={0.86} />
      </mesh>
      {[-w / 2 + 0.03, w / 2 - 0.03].map((px, idx) => (
        <mesh key={idx} position={[px, 1.35, 0]} castShadow>
          <boxGeometry args={[0.06, 1.26, d]} />
          <meshStandardMaterial color="#c4d6d0" roughness={0.85} />
        </mesh>
      ))}
      {[0.74, 1.16, 1.58, 1.96].map((ty, idx) => (
        <mesh key={idx} position={[0, ty, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.04, 0.035, d]} />
          <meshStandardMaterial color="#eef6f3" roughness={0.78} />
        </mesh>
      ))}

      {/* Cụm hộp thuốc trang trí xen kẽ sát vách lưng để kệ luôn đầy đặn */}
      <group position={[0, 0, -0.11]}>
        <mesh position={[-0.66, 0.82, 0]}>
          <boxGeometry args={[0.14, 0.13, 0.09]} />
          <meshStandardMaterial color="#258564" roughness={0.8} />
        </mesh>
        <mesh position={[0.66, 1.24, 0]}>
          <boxGeometry args={[0.14, 0.14, 0.09]} />
          <meshStandardMaterial color="#2b6e9e" roughness={0.8} />
        </mesh>
        <mesh position={[-0.65, 1.66, 0]}>
          <boxGeometry args={[0.15, 0.13, 0.09]} />
          <meshStandardMaterial color="#d97538" roughness={0.8} />
        </mesh>
      </group>

      </StaticChunk>

      {/* Khối tủ ngăn kéo chia ô áp sát trần (chỉ hiện đầy đủ hoặc hạ gọn khi tallToCeiling) */}
      {tallToCeiling && (
        <group visible={cameraMode !== 'low_angle'}>
          <mesh position={[0, 2.52, 0]}>
            <boxGeometry args={[w, 1.08, d]} />
            <meshStandardMaterial color="#d4e3de" roughness={0.84} />
          </mesh>
          {/* Dải trán tủ xanh y tế sát trần */}
          <mesh position={[0, h - 0.06, d / 2 + 0.01]}>
            <boxGeometry args={[w + 0.02, 0.12, 0.03]} />
            <meshStandardMaterial color="#147a58" roughness={0.76} />
          </mesh>
          {[-0.57, -0.19, 0.19, 0.57].map((dx) =>
            [2.14, 2.42, 2.7].map((dy) => (
              <mesh key={`top_${dx}_${dy}`} position={[dx, dy, d / 2 + 0.014]}>
                <boxGeometry args={[0.34, 0.22, 0.02]} />
                <meshStandardMaterial color="#edf5f2" roughness={0.82} />
              </mesh>
            ))
          )}
        </group>
      )}

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}
    </RigidBody>
  );
}

/**
 * 5. Quầy Thu Ngân Chữ L Đôi 2 Máy POS + Kệ Kẹo Trước Quầy (Siêu Thị Mini 24H)
 */
export function MiniMartCheckoutCounter({
  position,
  rotationY = 0,
  drawerSlots,
  underCounterSlots,
  fixtureId = 'mm_cashier_drawer',
}: {
  position: [number, number, number];
  rotationY?: number;
  drawerSlots: ContainerSlotSpec[];
  underCounterSlots: ContainerSlotSpec[];
  fixtureId?: string;
}) {
  const drawerOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const isHovered = useGameStore((s) => s.hoveredTarget?.id === fixtureId);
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

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[1.38, 0.48, 0.39]} position={[0, 0.48, 0]} />
      <CuboidCollider args={[0.36, 0.48, 0.62]} position={[1.32, 0.48, -0.82]} />

      <StaticChunk>
      {/* Thân quầy chính dài 2.76m với sọc thương hiệu Xanh Dương - Cam */}
      <mesh position={[0, 0.46, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[2.76, 0.9, 0.72]} />
        <meshStandardMaterial color="#dce2e8" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.94, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.84, 0.06, 0.8]} />
        <meshStandardMaterial color="#2f3740" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.8, 0.388]}>
        <boxGeometry args={[2.78, 0.1, 0.015]} />
        <meshStandardMaterial color="#1655a6" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.71, 0.388]}>
        <boxGeometry args={[2.78, 0.06, 0.015]} />
        <meshStandardMaterial color="#eb6b1c" roughness={0.75} />
      </mesh>

      {/* Cánh chữ L nối vuông góc về phía sau (-Z) */}
      <group position={[1.32, 0, -0.84]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.9, 1.1]} />
          <meshStandardMaterial color="#d4dbe3" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.94, 0]} castShadow>
          <boxGeometry args={[0.76, 0.06, 1.14]} />
          <meshStandardMaterial color="#2f3740" roughness={0.68} />
        </mesh>
      </group>

      {/* 2 Cụm Máy Tính Tiền Cảm Ứng POS + Máy Quét Mã Vạch Laser */}
      {[-0.72, 0.46].map((px, idx) => (
        <group key={idx} position={[px, 0.98, 0.04]}>
          {/* Đế & Màn hình cảm ứng POS */}
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.26, 0.06, 0.24]} />
            <meshStandardMaterial color="#232930" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.2, 0.03]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.34, 0.24, 0.03]} />
            <meshStandardMaterial color="#1c2229" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.2, 0.012]} rotation={[0.22, Math.PI, 0]}>
            <planeGeometry args={[0.3, 0.2]} />
            <meshStandardMaterial color="#b3e0ff" emissive="#4da6ff" emissiveIntensity={0.75} />
          </mesh>
          {/* Máy quét mã vạch cầm tay đặt trên chân đế */}
          <group position={[0.25, 0.08, 0.06]}>
            <mesh position={[0, -0.04, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 0.08, 8]} />
              <meshStandardMaterial color="#2b3138" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.04, 0.03]} rotation={[0.45, 0, 0]}>
              <boxGeometry args={[0.05, 0.1, 0.08]} />
              <meshStandardMaterial color="#eb6b1c" roughness={0.7} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Kệ Kẹo & Đồ Ăn Vặt Nhỏ Gắn Ngay Mặt Trước Quầy Thu Ngân (+Z) */}
      <group position={[-0.15, 0.34, 0.46]}>
        <mesh position={[0, 0, -0.05]}>
          <boxGeometry args={[1.36, 0.56, 0.03]} />
          <meshStandardMaterial map={metalTex} color="#36404a" roughness={0.75} />
        </mesh>
        {[-0.18, 0.04, 0.24].map((ry, rIdx) => (
          <group key={rIdx} position={[0, ry, 0.02]}>
            <mesh>
              <boxGeometry args={[1.32, 0.025, 0.14]} />
              <meshStandardMaterial color="#eb6b1c" roughness={0.75} />
            </mesh>
            {[-0.48, -0.24, 0, 0.24, 0.48].map((cx, cIdx) => (
              <mesh key={cIdx} position={[cx, 0.055, 0]}>
                <boxGeometry args={[0.16, 0.09, 0.08]} />
                <meshStandardMaterial
                  color={['#d9453a', '#e6b422', '#2e7bb8', '#3da35d', '#9649ad'][(rIdx + cIdx) % 5]}
                  roughness={0.76}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      </StaticChunk>

      {underCounterSlots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}

      {/* Hộc ngăn kéo thu ngân trượt về phía nhân viên (-Z) */}
      <group ref={drawerGroupRef} position={[0.42, 0.75, 0.02]}>
        <group
          userData={{
            interactTarget: {
              id: fixtureId,
              label: 'Ngăn Kéo Thu Ngân Siêu Thị',
              actionHint: `Nhấn [E] để ${drawerOpen ? 'đóng' : 'kéo mở'} Ngăn Kéo Thu Ngân`,
              kind: 'toggle_fixture',
              payload: { fixtureId },
            },
          }}
        >
          <mesh position={[0, -0.08, -0.05]}>
            <boxGeometry args={[0.74, 0.028, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#3b424a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.01, -0.36]} castShadow>
            <boxGeometry args={[0.8, 0.22, 0.04]} />
            <meshStandardMaterial
              color="#495461"
              roughness={0.8}
              emissive={isHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isHovered ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[0, 0.01, -0.39]}>
            <boxGeometry args={[0.18, 0.03, 0.035]} />
            <meshStandardMaterial map={metalTex} color="#c5cdd4" roughness={0.45} metalness={0.55} />
          </mesh>
        </group>

        {drawerOpen &&
          drawerSlots.map((slot) => <SlotLootNode key={slot.slotId} slot={slot} />)}
      </group>
    </RigidBody>
  );
}
