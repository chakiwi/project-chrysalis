import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { ContainerSlotSpec } from '../../../types/game';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { getPosterOrDecalTexture } from '../../../engine/storeProceduralTextures';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { SlotLootNode } from './CatalogItemMesh';

export type ShelfTopDecorKind = 'none' | 'minimart' | 'hardware' | 'warehouse';

/**
 * Cụm hàng hóa trang trí tĩnh siêu nhẹ đặt trên tầng đỉnh (y = 1.77m) giúp kệ đầy đặn 60fps
 */
function TopShelfStaticDecor({ kind }: { kind: ShelfTopDecorKind }) {
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);

  if (kind === 'none') return null;

  if (kind === 'hardware') {
    return (
      <group position={[0, 1.77, 0]}>
        {/* 2 Thùng sơn sắt + Hộp đồ nghề sắt + Cuộn ống mềm */}
        <mesh position={[-0.52, 0.14, -0.04]}>
          <cylinderGeometry args={[0.13, 0.12, 0.28, 12]} />
          <meshStandardMaterial map={plasticTex} color="#d46528" roughness={0.72} />
        </mesh>
        <mesh position={[-0.24, 0.12, 0.05]}>
          <cylinderGeometry args={[0.11, 0.1, 0.24, 12]} />
          <meshStandardMaterial map={plasticTex} color="#2c6694" roughness={0.72} />
        </mesh>
        <mesh position={[0.16, 0.1, 0]}>
          <boxGeometry args={[0.38, 0.2, 0.24]} />
          <meshStandardMaterial map={metalTex} color="#9e3329" roughness={0.62} metalness={0.38} />
        </mesh>
        <mesh position={[0.56, 0.08, -0.02]}>
          <cylinderGeometry args={[0.16, 0.16, 0.14, 12]} />
          <meshStandardMaterial map={metalTex} color="#3e464f" roughness={0.68} metalness={0.4} />
        </mesh>
      </group>
    );
  }

  if (kind === 'warehouse') {
    return (
      <group position={[0, 1.77, 0]}>
        <mesh position={[-0.46, 0.14, 0]}>
          <boxGeometry args={[0.46, 0.28, 0.36]} />
          <meshStandardMaterial map={cardTex} color="#9c7752" roughness={0.88} />
        </mesh>
        <mesh position={[0.06, 0.12, 0.02]}>
          <boxGeometry args={[0.42, 0.24, 0.34]} />
          <meshStandardMaterial map={cardTex} color="#8a6745" roughness={0.9} />
        </mesh>
        <mesh position={[0.54, 0.15, -0.02]}>
          <boxGeometry args={[0.4, 0.3, 0.34]} />
          <meshStandardMaterial map={cardTex} color="#a6815c" roughness={0.88} />
        </mesh>
      </group>
    );
  }

  // 'minimart': Lốc thùng mì, lốc giấy & hộp ngũ cốc dự trữ trên nóc kệ Gondola
  return (
    <group position={[0, 1.77, 0]}>
      <mesh position={[-0.54, 0.11, -0.1]}>
        <boxGeometry args={[0.36, 0.22, 0.26]} />
        <meshStandardMaterial map={cardTex} color="#c44d3b" roughness={0.84} />
      </mesh>
      <mesh position={[-0.14, 0.12, 0.1]}>
        <boxGeometry args={[0.32, 0.24, 0.24]} />
        <meshStandardMaterial map={plasticTex} color="#2c6aa6" roughness={0.78} />
      </mesh>
      <mesh position={[0.24, 0.1, -0.08]}>
        <boxGeometry args={[0.34, 0.2, 0.26]} />
        <meshStandardMaterial map={cardTex} color="#d98c2b" roughness={0.84} />
      </mesh>
      <mesh position={[0.58, 0.11, 0.08]}>
        <boxGeometry args={[0.28, 0.22, 0.24]} />
        <meshStandardMaterial map={plasticTex} color="#3a8c68" roughness={0.8} />
      </mesh>
    </group>
  );
}

/**
 * Kệ tạp hóa / kệ Gondola / kệ kho sắt tải nặng chuẩn 3 slot/tầng kế thừa trực tiếp từ Step 1.
 */
export function RetailShelfUnit({
  position,
  rotationY = 0,
  slots,
  doubleSided = false,
  ironStyle = false,
  heavyOrangeStyle = false,
  topDecorKind = 'none',
  accentStripHex = '#3c6e58',
}: {
  position: [number, number, number];
  rotationY?: number;
  slots: ContainerSlotSpec[];
  doubleSided?: boolean;
  ironStyle?: boolean;
  heavyOrangeStyle?: boolean;
  topDecorKind?: ShelfTopDecorKind;
  accentStripHex?: string;
}) {
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const w = 1.68;
  const h = 1.78;
  const d = doubleSided ? 0.72 : 0.52;
  const tiers = [0.34, 0.86, 1.38, 1.75];

  const isMetalRack = ironStyle || heavyOrangeStyle;
  const postColor = heavyOrangeStyle ? '#c75722' : ironStyle ? '#464d54' : '#535b61';
  const boardColor = heavyOrangeStyle ? '#3b424a' : ironStyle ? '#636c75' : '#dad7ce';

  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}
    >
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      {[
        [-w / 2 + 0.04, -d / 2 + 0.04],
        [w / 2 - 0.04, -d / 2 + 0.04],
        [-w / 2 + 0.04, d / 2 - 0.04],
        [w / 2 - 0.04, d / 2 - 0.04],
      ].map(([px, pz], idx) => (
        <mesh key={idx} position={[px, h / 2, pz]} castShadow receiveShadow>
          <boxGeometry args={[heavyOrangeStyle ? 0.068 : 0.055, h, heavyOrangeStyle ? 0.068 : 0.055]} />
          <meshStandardMaterial
            map={metalTex}
            color={postColor}
            roughness={0.74}
            metalness={0.38}
          />
        </mesh>
      ))}

      {/* Thanh giằng chéo hông cho kệ sắt tải nặng */}
      {heavyOrangeStyle &&
        [-w / 2 + 0.04, w / 2 - 0.04].map((px, idx) => (
          <mesh key={idx} position={[px, 0.95, 0]} rotation={[0.65, 0, 0]}>
            <boxGeometry args={[0.025, 1.35, 0.03]} />
            <meshStandardMaterial map={metalTex} color="#32383f" roughness={0.75} metalness={0.4} />
          </mesh>
        ))}

      {!isMetalRack && (
        <mesh position={[0, h / 2, doubleSided ? 0 : -d / 2 + 0.03]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.08, h - 0.12, 0.04]} />
          <meshStandardMaterial color="#cfd2d4" roughness={0.88} />
        </mesh>
      )}

      {tiers.map((ty, idx) => (
        <group key={idx}>
          <mesh position={[0, ty, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, heavyOrangeStyle ? 0.048 : 0.038, d]} />
            <meshStandardMaterial
              map={metalTex}
              color={boardColor}
              roughness={0.8}
              metalness={isMetalRack ? 0.34 : 0.12}
            />
          </mesh>
          {/* Dầm cam chịu lực mặt trước/sau của kệ tải nặng */}
          {heavyOrangeStyle && (
            <mesh position={[0, ty - 0.01, d / 2 + 0.002]}>
              <boxGeometry args={[w - 0.06, 0.036, 0.014]} />
              <meshStandardMaterial color="#d4622a" roughness={0.76} />
            </mesh>
          )}
          {!isMetalRack && idx < 3 && (
            <>
              <mesh position={[0, ty, d / 2 + 0.003]}>
                <boxGeometry args={[w - 0.04, 0.03, 0.01]} />
                <meshStandardMaterial color={accentStripHex} roughness={0.85} />
              </mesh>
              {doubleSided && (
                <mesh position={[0, ty, -d / 2 - 0.003]}>
                  <boxGeometry args={[w - 0.04, 0.03, 0.01]} />
                  <meshStandardMaterial color={accentStripHex} roughness={0.85} />
                </mesh>
              )}
            </>
          )}
        </group>
      ))}

      <TopShelfStaticDecor kind={topDecorKind} />

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}
    </RigidBody>
  );
}

/**
 * Kệ Đầu Dãy Khuyến Mãi (End-Cap Gondola) gắn ở đầu các dãy kệ đôi Siêu Thị Mini
 */
export function GondolaEndCapUnit({
  position,
  rotationY = 0,
  slots,
  promoBadge = 'SALE',
  accentHex = '#eb6b1c',
}: {
  position: [number, number, number];
  rotationY?: number;
  slots: ContainerSlotSpec[];
  promoBadge?: string;
  accentHex?: string;
}) {
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const headerTex = useMemo(
    () =>
      getPosterOrDecalTexture(
        `endcap_${promoBadge}_${accentHex}`,
        'KHUYẾN MÃI',
        'GIÁ SỐC 24H',
        'MUA NGAY HÔM NAY',
        '#fff9ed',
        accentHex,
        promoBadge
      ),
    [promoBadge, accentHex]
  );

  const w = 0.76;
  const h = 1.62;
  const d = 0.42;
  const tiers = [0.36, 0.88, 1.34];

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      {/* Lưng kệ & 2 vách biên */}
      <mesh position={[0, h / 2, -d / 2 + 0.025]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.05]} />
        <meshStandardMaterial color="#dce2e8" roughness={0.86} />
      </mesh>
      {[-w / 2 + 0.02, w / 2 - 0.02].map((px, idx) => (
        <mesh key={idx} position={[px, h / 2, 0]}>
          <boxGeometry args={[0.04, h, d]} />
          <meshStandardMaterial map={metalTex} color="#3b4856" roughness={0.76} metalness={0.32} />
        </mesh>
      ))}

      {tiers.map((ty, idx) => (
        <group key={idx}>
          <mesh position={[0, ty, 0.02]} receiveShadow>
            <boxGeometry args={[w - 0.06, 0.032, d - 0.04]} />
            <meshStandardMaterial color="#e8e5dc" roughness={0.82} />
          </mesh>
          <mesh position={[0, ty, d / 2 + 0.005]}>
            <boxGeometry args={[w - 0.06, 0.028, 0.012]} />
            <meshStandardMaterial color={accentHex} roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Bảng Header Khuyến Mãi trên đỉnh kệ đầu dãy */}
      <mesh position={[0, 1.49, -d / 2 + 0.06]}>
        <boxGeometry args={[w - 0.08, 0.24, 0.03]} />
        <meshStandardMaterial color={accentHex} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.49, -d / 2 + 0.078]}>
        <planeGeometry args={[w - 0.14, 0.2]} />
        <meshStandardMaterial map={headerTex} roughness={0.78} />
      </mesh>

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} />
      ))}
    </RigidBody>
  );
}

/**
 * Tủ mát đồ uống / Tủ lạnh bảo quản Vắc-xin có cánh kính đóng/mở bằng [E] + 3 tầng x 3 slot bên trong.
 */
export function GlassDoorFridge({
  position,
  rotationY = 0,
  slots,
  fixtureId = 'fridge_door',
  withPointLight = true,
  headerColor = '#2f6682',
  doorLabel = 'Cửa Kính Tủ Mát Đồ Uống',
  width = 1.32,
}: {
  position: [number, number, number];
  rotationY?: number;
  slots: ContainerSlotSpec[];
  fixtureId?: string;
  withPointLight?: boolean;
  headerColor?: string;
  doorLabel?: string;
  width?: number;
}) {
  const isOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const isHovered = useGameStore((s) => s.hoveredTarget?.id === fixtureId);
  const doorAngle = useRef(0);
  const doorGroupRef = useRef<THREE.Group>(null);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const w = width;
  const h = 1.98;
  const d = 0.68;

  useFrame((_, delta) => {
    const target = isOpen ? Math.PI * 0.62 : 0;
    doorAngle.current = THREE.MathUtils.damp(doorAngle.current, target, 8, Math.min(delta, 0.05));
    if (doorGroupRef.current) {
      doorGroupRef.current.rotation.y = doorAngle.current;
    }
  });

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      <mesh position={[0, h / 2, -d / 2 + 0.04]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.08]} />
        <meshStandardMaterial color="#e2eaf0" roughness={0.82} />
      </mesh>
      {/* Dải đèn LED thanh đứng phát sáng dịu bên trong lòng tủ mát (0 tốn đèn PointLight!) */}
      {[-w / 2 + 0.11, w / 2 - 0.11].map((lx, idx) => (
        <mesh key={idx} position={[lx, 1.05, -d / 2 + 0.09]}>
          <boxGeometry args={[0.03, 1.22, 0.02]} />
          <meshStandardMaterial
            color="#e6f7ff"
            emissive="#bfeaff"
            emissiveIntensity={1.15}
            roughness={0.5}
          />
        </mesh>
      ))}

      <mesh position={[-w / 2 + 0.04, h / 2, 0]} castShadow>
        <boxGeometry args={[0.08, h, d]} />
        <meshStandardMaterial map={metalTex} color="#3b434d" roughness={0.76} />
      </mesh>
      <mesh position={[w / 2 - 0.04, h / 2, 0]} castShadow>
        <boxGeometry args={[0.08, h, d]} />
        <meshStandardMaterial map={metalTex} color="#3b434d" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow>
        <boxGeometry args={[w, 0.42, d]} />
        <meshStandardMaterial map={metalTex} color="#2c323a" roughness={0.8} />
      </mesh>
      <mesh position={[0, h - 0.14, 0]} castShadow>
        <boxGeometry args={[w, 0.28, d + 0.02]} />
        <meshStandardMaterial
          color={headerColor}
          emissive={headerColor}
          emissiveIntensity={0.68}
          roughness={0.7}
        />
      </mesh>

      {[0.46, 0.94, 1.4].map((ty, idx) => (
        <mesh key={idx} position={[0, ty, 0]}>
          <boxGeometry args={[w - 0.16, 0.025, d - 0.14]} />
          <meshStandardMaterial color="#b9c4cc" roughness={0.65} metalness={0.3} />
        </mesh>
      ))}

      {withPointLight && (
        <pointLight position={[0, 1.55, 0.05]} color="#cbeaff" intensity={2.2} distance={3.8} />
      )}

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} accessible={isOpen} />
      ))}

      <group
        ref={doorGroupRef}
        position={[w / 2 - 0.04, h * 0.46 + 0.2, d / 2]}
        userData={{
          interactTarget: {
            id: fixtureId,
            label: doorLabel,
            actionHint: `Nhấn [E] để ${isOpen ? 'đóng' : 'mở'} ${doorLabel}`,
            kind: 'toggle_fixture',
            payload: { fixtureId },
          },
        }}
      >
        <mesh position={[-w / 2 + 0.04, 0, 0.02]}>
          <boxGeometry args={[w - 0.08, h - 0.68, 0.04]} />
          <meshStandardMaterial
            color="#a7d3e8"
            transparent
            opacity={0.32}
            roughness={0.22}
            emissive={isHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={isHovered ? 0.5 : 0}
          />
        </mesh>
        <mesh position={[-w + 0.16, 0, 0.06]}>
          <boxGeometry args={[0.035, 0.42, 0.05]} />
          <meshStandardMaterial map={metalTex} color="#c5cdd4" roughness={0.45} metalness={0.6} />
        </mesh>
      </group>
    </RigidBody>
  );
}

/**
 * Tủ Đông Nằm / Tủ Kem Nắp Kính Trượt (Chest Freezer) đặt gần quầy thu ngân Siêu Thị Mini
 */
export function ChestFreezerUnit({
  position,
  rotationY = 0,
  slots,
  fixtureId = 'mm_chest_freezer',
}: {
  position: [number, number, number];
  rotationY?: number;
  slots: ContainerSlotSpec[];
  fixtureId?: string;
}) {
  const isOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const isHovered = useGameStore((s) => s.hoveredTarget?.id === fixtureId);
  const lidSlide = useRef(0);
  const lidRef = useRef<THREE.Group>(null);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);

  const w = 1.56;
  const h = 0.88;
  const d = 0.78;

  useFrame((_, delta) => {
    const target = isOpen ? 0.62 : 0;
    lidSlide.current = THREE.MathUtils.damp(lidSlide.current, target, 9, Math.min(delta, 0.05));
    if (lidRef.current) {
      lidRef.current.position.x = -0.34 + lidSlide.current;
    }
  });

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      {/* Thân vỏ cách nhiệt trắng viền xanh dương */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.48, d]} />
        <meshStandardMaterial map={plasticTex} color="#e6edf2" roughness={0.78} />
      </mesh>
      {/* 4 Vách thành khoang lạnh bên trên để thấy lòng tủ đông sâu bên trong */}
      <mesh position={[0, 0.66, -d / 2 + 0.04]} castShadow>
        <boxGeometry args={[w, 0.36, 0.08]} />
        <meshStandardMaterial color="#dce6ed" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.66, d / 2 - 0.04]} castShadow>
        <boxGeometry args={[w, 0.36, 0.08]} />
        <meshStandardMaterial color="#dce6ed" roughness={0.8} />
      </mesh>
      <mesh position={[-w / 2 + 0.04, 0.66, 0]} castShadow>
        <boxGeometry args={[0.08, 0.36, d - 0.16]} />
        <meshStandardMaterial color="#dce6ed" roughness={0.8} />
      </mesh>
      <mesh position={[w / 2 - 0.04, 0.66, 0]} castShadow>
        <boxGeometry args={[0.08, 0.36, d - 0.16]} />
        <meshStandardMaterial color="#dce6ed" roughness={0.8} />
      </mesh>

      {/* Dải viền thương hiệu & đèn LED lạnh bên trong lòng tủ */}
      <mesh position={[0, 0.85, d / 2 + 0.005]}>
        <boxGeometry args={[w + 0.01, 0.06, 0.02]} />
        <meshStandardMaterial color="#1957a8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.78, -d / 2 + 0.085]}>
        <boxGeometry args={[w - 0.2, 0.03, 0.02]} />
        <meshStandardMaterial color="#dff6ff" emissive="#9ee2ff" emissiveIntensity={1.1} />
      </mesh>

      {/* Rổ lưới đựng đồ đông lạnh & các hộp kem trang trí tĩnh bên góc phải */}
      <mesh position={[-0.22, 0.54, 0]}>
        <boxGeometry args={[0.92, 0.02, d - 0.2]} />
        <meshStandardMaterial color="#b8c9d4" roughness={0.6} metalness={0.35} />
      </mesh>
      <group position={[0.48, 0.58, 0]}>
        <mesh position={[0, 0.04, -0.14]}>
          <boxGeometry args={[0.26, 0.14, 0.2]} />
          <meshStandardMaterial color="#e86f88" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.04, 0.14]}>
          <boxGeometry args={[0.26, 0.14, 0.2]} />
          <meshStandardMaterial color="#f0c456" roughness={0.75} />
        </mesh>
      </group>

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} accessible={isOpen} />
      ))}

      {/* Cánh kính cố định bên phải + Cánh kính trượt bên trái */}
      <mesh position={[0.36, 0.86, 0]}>
        <boxGeometry args={[0.72, 0.03, d - 0.08]} />
        <meshStandardMaterial color="#a9d6eb" transparent opacity={0.34} roughness={0.2} />
      </mesh>
      <group
        ref={lidRef}
        position={[-0.34, 0.875, 0]}
        userData={{
          interactTarget: {
            id: fixtureId,
            label: 'Nắp Kính Trượt Tủ Đông Kem',
            actionHint: `Nhấn [E] để ${isOpen ? 'kéo đóng' : 'trượt mở'} Nắp Tủ Đông`,
            kind: 'toggle_fixture',
            payload: { fixtureId },
          },
        }}
      >
        <mesh>
          <boxGeometry args={[0.76, 0.032, d - 0.08]} />
          <meshStandardMaterial
            color="#b0dcf0"
            transparent
            opacity={0.38}
            roughness={0.2}
            emissive={isHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={isHovered ? 0.55 : 0}
          />
        </mesh>
        <mesh position={[-0.32, 0.03, 0]}>
          <boxGeometry args={[0.04, 0.03, 0.26]} />
          <meshStandardMaterial map={metalTex} color="#3b4856" roughness={0.5} metalness={0.4} />
        </mesh>
      </group>
    </RigidBody>
  );
}
