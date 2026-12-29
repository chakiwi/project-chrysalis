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
import { StaticChunk } from '../../../engine/WorldChunkManager';

export type ShelfTopDecorKind = 'none' | 'minimart' | 'hardware' | 'warehouse';

/**
 * Cụm hàng hóa trang trí tĩnh giật cấp đặt trên tầng đỉnh (y = 1.77m) giúp kệ đầy đặn 60fps
 */
function TopShelfStaticDecor({ kind }: { kind: ShelfTopDecorKind }) {
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);

  if (kind === 'none') return null;

  if (kind === 'hardware') {
    return (
      <group position={[0, 1.77, 0]}>
        {/* Thùng sơn lớn có viền nắp & nhãn */}
        <group position={[-0.52, 0, -0.04]}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.13, 0.12, 0.28, 12]} />
            <meshStandardMaterial map={plasticTex} color="#d46528" roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.282, 0]}>
            <cylinderGeometry args={[0.138, 0.138, 0.022, 12]} />
            <meshStandardMaterial map={metalTex} color="#cfd6dc" roughness={0.58} metalness={0.44} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.133, 0.126, 0.12, 12, 1, true]} />
            <meshStandardMaterial color="#e8dfd0" roughness={0.88} />
          </mesh>
        </group>
        {/* Thùng sơn xanh có viền nắp */}
        <group position={[-0.24, 0, 0.05]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.11, 0.1, 0.24, 12]} />
            <meshStandardMaterial map={plasticTex} color="#2c6694" roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.242, 0]}>
            <cylinderGeometry args={[0.116, 0.116, 0.02, 12]} />
            <meshStandardMaterial map={metalTex} color="#c5cdd4" roughness={0.58} metalness={0.44} />
          </mesh>
        </group>
        {/* Hộp đồ nghề sắt có nắp gờ, chốt khóa & tay xách */}
        <group position={[0.16, 0, 0]}>
          <mesh position={[0, 0.09, 0]}>
            <boxGeometry args={[0.38, 0.18, 0.24]} />
            <meshStandardMaterial map={metalTex} color="#9e3329" roughness={0.64} metalness={0.38} />
          </mesh>
          <mesh position={[0, 0.195, 0]}>
            <boxGeometry args={[0.39, 0.036, 0.25]} />
            <meshStandardMaterial map={metalTex} color="#822921" roughness={0.66} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.23, 0]}>
            <boxGeometry args={[0.14, 0.018, 0.022]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.6} metalness={0.48} />
          </mesh>
          <mesh position={[0, 0.175, 0.128]}>
            <boxGeometry args={[0.048, 0.044, 0.012]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.5} />
          </mesh>
        </group>
        {/* Cuộn ống/dây cáp có lõi giữa */}
        <group position={[0.56, 0.08, -0.02]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.16, 0.14, 12]} />
            <meshStandardMaterial map={metalTex} color="#3e464f" roughness={0.68} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.004, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.146, 10]} />
            <meshStandardMaterial color="#1f2327" roughness={0.92} />
          </mesh>
        </group>
      </group>
    );
  }

  if (kind === 'warehouse') {
    return (
      <group position={[0, 1.77, 0]}>
        {[
          { pos: [-0.46, 0.14, 0] as [number, number, number], size: [0.46, 0.28, 0.36] as [number, number, number], col: '#9c7752' },
          { pos: [0.06, 0.12, 0.02] as [number, number, number], size: [0.42, 0.24, 0.34] as [number, number, number], col: '#8a6745' },
          { pos: [0.54, 0.15, -0.02] as [number, number, number], size: [0.4, 0.3, 0.34] as [number, number, number], col: '#a6815c' },
        ].map((b, idx) => (
          <group key={idx} position={b.pos}>
            <mesh>
              <boxGeometry args={b.size} />
              <meshStandardMaterial map={cardTex} color={b.col} roughness={0.89} />
            </mesh>
            {/* Dải băng keo dán nắp & nhãn trắng */}
            <mesh position={[0, b.size[1] / 2 + 0.003, 0]}>
              <boxGeometry args={[b.size[0] + 0.004, 0.004, 0.055]} />
              <meshStandardMaterial color="#664a30" roughness={0.78} />
            </mesh>
            <mesh position={[b.size[0] * 0.18, 0.02, b.size[2] / 2 + 0.003]}>
              <planeGeometry args={[0.13, 0.08]} />
              <meshStandardMaterial color="#e0d7c5" roughness={0.92} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  // 'minimart': Lốc thùng mì, lốc giấy & hộp ngũ cốc dự trữ trên nóc kệ Gondola
  return (
    <group position={[0, 1.77, 0]}>
      {[
        { pos: [-0.54, 0.11, -0.1] as [number, number, number], size: [0.36, 0.22, 0.26] as [number, number, number], col: '#c44d3b', tex: cardTex, band: '#e8c468' },
        { pos: [-0.14, 0.12, 0.1] as [number, number, number], size: [0.32, 0.24, 0.24] as [number, number, number], col: '#2c6aa6', tex: plasticTex, band: '#dce8f2' },
        { pos: [0.24, 0.1, -0.08] as [number, number, number], size: [0.34, 0.2, 0.26] as [number, number, number], col: '#d98c2b', tex: cardTex, band: '#f0e2c4' },
        { pos: [0.58, 0.11, 0.08] as [number, number, number], size: [0.28, 0.22, 0.24] as [number, number, number], col: '#3a8c68', tex: plasticTex, band: '#d7ebe2' },
      ].map((p, idx) => (
        <group key={idx} position={p.pos}>
          <mesh>
            <boxGeometry args={p.size} />
            <meshStandardMaterial map={p.tex} color={p.col} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0, p.size[2] / 2 + 0.003]}>
            <planeGeometry args={[p.size[0] * 0.72, p.size[1] * 0.42]} />
            <meshStandardMaterial color={p.band} roughness={0.88} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Kệ tạp hóa / kệ Gondola / kệ kho sắt tải nặng chuẩn 3 slot/tầng đồng bộ chi tiết giật cấp.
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
  const lipColor = heavyOrangeStyle ? '#d4622a' : ironStyle ? '#4e565e' : '#b8bab5';
  const postW = heavyOrangeStyle ? 0.068 : 0.052;

  // Giằng chéo chữ X phía lưng cho kệ sắt đơn (ironStyle & heavyOrangeStyle không 2 mặt)
  const braceSpanX = w - 0.12;
  const braceSpanY = 1.75 - 0.34;
  const braceLen = Math.hypot(braceSpanX, braceSpanY);
  const braceAngle = Math.atan2(braceSpanY, braceSpanX);

  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}
    >
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      <StaticChunk>
      {/* 4 Trụ đứng + Đế cao su chống trượt + Nắp bịt đỉnh trụ */}
      {[
        [-w / 2 + 0.04, -d / 2 + 0.04],
        [w / 2 - 0.04, -d / 2 + 0.04],
        [-w / 2 + 0.04, d / 2 - 0.04],
        [w / 2 - 0.04, d / 2 - 0.04],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[postW, h, postW]} />
            <meshStandardMaterial
              map={metalTex}
              color={postColor}
              roughness={0.74}
              metalness={0.38}
            />
          </mesh>
          {/* Đế chân cao su */}
          <mesh position={[0, 0.015, 0]} receiveShadow>
            <boxGeometry args={[postW + 0.018, 0.03, postW + 0.018]} />
            <meshStandardMaterial color="#23272c" roughness={0.92} />
          </mesh>

        </group>
      ))}

      {/* Thanh giằng chéo hông cho kệ sắt tải nặng */}
      {heavyOrangeStyle &&
        [-w / 2 + 0.04, w / 2 - 0.04].map((px, idx) => (
          <group key={idx} position={[px, 0.95, 0]}>
            <mesh rotation={[0.62, 0, 0]}>
              <boxGeometry args={[0.022, 1.32, 0.026]} />
              <meshStandardMaterial map={metalTex} color="#32383f" roughness={0.72} metalness={0.42} />
            </mesh>
            <mesh rotation={[-0.62, 0, 0]}>
              <boxGeometry args={[0.022, 1.32, 0.026]} />
              <meshStandardMaterial map={metalTex} color="#32383f" roughness={0.72} metalness={0.42} />
            </mesh>
          </group>
        ))}

      {/* Cặp thanh giằng chéo chữ X phía lưng cho kệ sắt V-lỗ đơn */}
      {isMetalRack && !doubleSided && (
        <group position={[0, (0.34 + 1.75) / 2, -d / 2 + 0.014]}>
          <mesh rotation={[0, 0, braceAngle]}>
            <boxGeometry args={[braceLen, 0.02, 0.008]} />
            <meshStandardMaterial map={metalTex} color="#3f464d" roughness={0.68} metalness={0.44} />
          </mesh>
          <mesh rotation={[0, 0, -braceAngle]}>
            <boxGeometry args={[braceLen, 0.02, 0.008]} />
            <meshStandardMaterial map={metalTex} color="#3f464d" roughness={0.68} metalness={0.44} />
          </mesh>
        </group>
      )}

      {/* Tấm lưng + chân bệ kín (toe-kick) cho kệ tạp hóa / Gondola */}
      {!isMetalRack && (
        <>
          <mesh position={[0, h / 2, doubleSided ? 0 : -d / 2 + 0.03]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.08, h - 0.12, 0.04]} />
            <meshStandardMaterial color="#cfd2d4" roughness={0.88} />
          </mesh>
          {/* Chân đế bệ kín sát sàn dưới tầng 1 */}
          <mesh position={[0, 0.15, 0]} receiveShadow>
            <boxGeometry args={[w - 0.06, 0.3, d - 0.08]} />
            <meshStandardMaterial map={metalTex} color="#474f57" roughness={0.82} metalness={0.28} />
          </mesh>
          {/* Thanh nẹp đỉnh trang trí */}
          <mesh position={[0, h - 0.015, doubleSided ? 0 : -d / 2 + 0.03]}>
            <boxGeometry args={[w, 0.042, 0.07]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.76} metalness={0.34} />
          </mesh>
        </>
      )}

      {/* Các mâm tầng kệ giật cấp có mép gập, gân đỡ & rãnh thẻ giá 3 slot */}
      {tiers.map((ty, idx) => (
        <group key={idx} position={[0, ty, 0]}>
          {/* Tấm mặt mâm chính (giữ nguyên cao độ đỉnh khớp mọi slot loot!) */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w - 0.01, heavyOrangeStyle ? 0.042 : 0.032, d - 0.01]} />
            <meshStandardMaterial
              map={metalTex}
              color={boardColor}
              roughness={0.8}
              metalness={isMetalRack ? 0.34 : 0.12}
            />
          </mesh>
          {/* Mép gập viền trước & sau (dùng màu nhấn cho kệ tạp hóa, giảm chồng lớp) */}
          <mesh position={[0, -0.006, d / 2 - 0.004]}>
            <boxGeometry args={[w, 0.036, 0.012]} />
            <meshStandardMaterial
              map={isMetalRack ? metalTex : undefined}
              color={!isMetalRack && idx < 3 ? accentStripHex : lipColor}
              roughness={isMetalRack ? 0.72 : 0.84}
              metalness={isMetalRack ? 0.4 : 0.1}
            />
          </mesh>
          {(doubleSided || isMetalRack) && (
            <mesh position={[0, -0.006, -d / 2 + 0.004]}>
              <boxGeometry args={[w, 0.036, 0.012]} />
              <meshStandardMaterial
                map={isMetalRack ? metalTex : undefined}
                color={!isMetalRack && idx < 3 ? accentStripHex : lipColor}
                roughness={isMetalRack ? 0.72 : 0.84}
                metalness={isMetalRack ? 0.4 : 0.1}
              />
            </mesh>
          )}
        </group>
      ))}

      <TopShelfStaticDecor kind={topDecorKind} />
      </StaticChunk>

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

      <StaticChunk>
      {/* Bệ chân đế kín sát sàn */}
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <boxGeometry args={[w - 0.04, 0.32, d - 0.04]} />
        <meshStandardMaterial map={metalTex} color="#343f4b" roughness={0.82} metalness={0.32} />
      </mesh>
      {/* Lưng kệ & 2 vách biên có nẹp đứng nổi */}
      <mesh position={[0, h / 2, -d / 2 + 0.025]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.05]} />
        <meshStandardMaterial color="#dce2e8" roughness={0.86} />
      </mesh>
      {[-w / 2 + 0.02, w / 2 - 0.02].map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[0.04, h, d]} />
            <meshStandardMaterial map={metalTex} color="#3b4856" roughness={0.76} metalness={0.34} />
          </mesh>
          <mesh position={[0, h / 2, d / 2 + 0.004]}>
            <boxGeometry args={[0.044, h, 0.012]} />
            <meshStandardMaterial map={metalTex} color="#546373" roughness={0.68} metalness={0.4} />
          </mesh>
        </group>
      ))}

      {tiers.map((ty, idx) => (
        <group key={idx} position={[0, ty, 0]}>
          <mesh position={[0, 0, 0.02]} receiveShadow>
            <boxGeometry args={[w - 0.06, 0.032, d - 0.04]} />
            <meshStandardMaterial color="#e8e5dc" roughness={0.82} />
          </mesh>
          {/* Mép gập & dải màu + 2 thẻ giá */}
          <mesh position={[0, -0.005, d / 2 + 0.005]}>
            <boxGeometry args={[w - 0.06, 0.034, 0.012]} />
            <meshStandardMaterial color={accentHex} roughness={0.78} />
          </mesh>
          {[-0.18, 0.18].map((tx, tIdx) => (
            <mesh key={tIdx} position={[tx, -0.005, d / 2 + 0.012]}>
              <boxGeometry args={[0.12, 0.018, 0.003]} />
              <meshStandardMaterial color="#f5efe2" roughness={0.92} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Bảng Header Khuyến Mãi có khung viền hộp trên đỉnh kệ */}
      <group position={[0, 1.49, -d / 2 + 0.065]}>
        <mesh>
          <boxGeometry args={[w - 0.04, 0.25, 0.036]} />
          <meshStandardMaterial map={metalTex} color="#2e3844" roughness={0.7} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[w - 0.08, 0.22, 0.014]} />
          <meshStandardMaterial color={accentHex} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <planeGeometry args={[w - 0.13, 0.19]} />
          <meshStandardMaterial map={headerTex} roughness={0.78} />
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
 * Tủ mát đồ uống / Tủ lạnh bảo quản Vắc-xin có cánh kính khung nhôm đóng/mở bằng [E] + 3 tầng x 3 slot bên trong.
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
  const doorW = w - 0.08;
  const doorH = h - 0.68;

  useFrame((_, delta) => {
    const target = isOpen ? Math.PI * 0.62 : 0;
    doorAngle.current = THREE.MathUtils.damp(doorAngle.current, target, 8, Math.min(delta, 0.05));
    if (doorGroupRef.current) {
      doorGroupRef.current.rotation.y = doorAngle.current;
    }
  });

  const frameEmissive = isHovered ? '#5c4626' : '#000000';
  const frameEmissiveInt = isHovered ? 0.45 : 0;

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      <StaticChunk>
      {/* Vách lưng khoang lạnh sáng + 4 chân đế thấp */}
      <mesh position={[0, h / 2, -d / 2 + 0.04]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.08]} />
        <meshStandardMaterial color="#e2eaf0" roughness={0.82} />
      </mesh>
      {[
        [-w / 2 + 0.1, -d / 2 + 0.1],
        [w / 2 - 0.1, -d / 2 + 0.1],
        [-w / 2 + 0.1, d / 2 - 0.1],
        [w / 2 - 0.1, d / 2 - 0.1],
      ].map(([fx, fz], idx) => (
        <mesh key={idx} position={[fx, 0.018, fz]}>
          <cylinderGeometry args={[0.04, 0.045, 0.036, 10]} />
          <meshStandardMaterial color="#1f2328" roughness={0.92} />
        </mesh>
      ))}

      {/* Dải đèn LED thanh đứng phát sáng dịu bên trong lòng tủ mát (0 tốn đèn PointLight!) */}
      {[-w / 2 + 0.105, w / 2 - 0.105].map((lx, idx) => (
        <mesh key={idx} position={[lx, 1.05, -d / 2 + 0.09]}>
          <boxGeometry args={[0.028, 1.24, 0.02]} />
          <meshStandardMaterial
            color="#e6f7ff"
            emissive="#bfeaff"
            emissiveIntensity={1.15}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* 2 Vách hông & Nẹp bo mặt trước */}
      <mesh position={[-w / 2 + 0.04, h / 2, 0]} castShadow>
        <boxGeometry args={[0.08, h, d]} />
        <meshStandardMaterial map={metalTex} color="#3b434d" roughness={0.76} metalness={0.34} />
      </mesh>
      <mesh position={[w / 2 - 0.04, h / 2, 0]} castShadow>
        <boxGeometry args={[0.08, h, d]} />
        <meshStandardMaterial map={metalTex} color="#3b434d" roughness={0.76} metalness={0.34} />
      </mesh>

      {/* Hộp máy nén phía dưới có khe lưới tản nhiệt 4 nan nổi & đồng hồ nhiệt độ */}
      <mesh position={[0, 0.21, 0]} castShadow>
        <boxGeometry args={[w, 0.4, d]} />
        <meshStandardMaterial map={metalTex} color="#2c323a" roughness={0.8} metalness={0.32} />
      </mesh>
      <group position={[0, 0.2, d / 2 + 0.004]}>
        <mesh>
          <boxGeometry args={[w - 0.16, 0.24, 0.01]} />
          <meshStandardMaterial color="#1b1f24" roughness={0.9} />
        </mesh>
        {[-0.075, -0.025, 0.025, 0.075].map((ly, idx) => (
          <mesh key={idx} position={[0, ly, 0.006]}>
            <boxGeometry args={[w - 0.2, 0.018, 0.008]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.68} metalness={0.42} />
          </mesh>
        ))}
        {/* Ô hiển thị nhiệt độ LED nhỏ góc phải bệ máy */}
        <mesh position={[w * 0.34, 0.14, 0.005]}>
          <boxGeometry args={[0.09, 0.036, 0.01]} />
          <meshStandardMaterial color="#181c20" roughness={0.8} />
        </mesh>
        <mesh position={[w * 0.34, 0.14, 0.011]}>
          <planeGeometry args={[0.068, 0.022]} />
          <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={1.1} />
        </mesh>
      </group>

      {/* Hộp đèn thương hiệu đỉnh tủ có khung viền giật cấp */}
      <group position={[0, h - 0.14, 0]}>
        <mesh castShadow>
          <boxGeometry args={[w + 0.016, 0.28, d + 0.024]} />
          <meshStandardMaterial map={metalTex} color="#2a3038" roughness={0.72} metalness={0.38} />
        </mesh>
        <mesh position={[0, 0, d / 2 + 0.014]}>
          <boxGeometry args={[w - 0.1, 0.2, 0.012]} />
          <meshStandardMaterial
            color={headerColor}
            emissive={headerColor}
            emissiveIntensity={0.72}
            roughness={0.68}
          />
        </mesh>
      </group>

      {/* 3 Khay vỉ lưới có nẹp viền trước */}
      {[0.46, 0.94, 1.4].map((ty, idx) => (
        <group key={idx} position={[0, ty, 0]}>
          <mesh>
            <boxGeometry args={[w - 0.16, 0.022, d - 0.14]} />
            <meshStandardMaterial color="#b9c4cc" roughness={0.65} metalness={0.34} />
          </mesh>
          <mesh position={[0, -0.004, (d - 0.14) / 2]}>
            <boxGeometry args={[w - 0.16, 0.032, 0.014]} />
            <meshStandardMaterial map={metalTex} color="#6f7a84" roughness={0.58} metalness={0.44} />
          </mesh>
        </group>
      ))}

      {/* 2 Chốt bản lề cánh cửa phía bên phải */}
      {[0.46, h - 0.3].map((hy, idx) => (
        <mesh key={idx} position={[w / 2 - 0.03, hy, d / 2 + 0.015]}>
          <cylinderGeometry args={[0.016, 0.016, 0.055, 8]} />
          <meshStandardMaterial map={metalTex} color="#58616b" roughness={0.54} metalness={0.52} />
        </mesh>
      ))}

      </StaticChunk>

      {withPointLight && (
        <pointLight position={[0, 1.55, 0.05]} color="#cbeaff" intensity={2.2} distance={3.8} />
      )}

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} accessible={isOpen} />
      ))}

      {/* CÁNH CỬA KÍNH KHUNG NHÔM 4 CẠNH + TAY NẮM INOX 3 MẢNH */}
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
        {/* Tấm kính trong suốt đặt âm giữa khung nhôm */}
        <mesh position={[-doorW / 2, 0, 0.02]}>
          <boxGeometry args={[doorW - 0.1, doorH - 0.1, 0.022]} />
          <meshStandardMaterial
            color="#a7d3e8"
            transparent
            opacity={0.3}
            roughness={0.22}
            emissive={isHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={isHovered ? 0.5 : 0}
          />
        </mesh>
        {/* Khung nhôm 4 cạnh bao quanh tấm kính */}
        {/* Thanh đứng trái & phải */}
        <mesh position={[-doorW + 0.028, 0, 0.022]}>
          <boxGeometry args={[0.056, doorH, 0.044]} />
          <meshStandardMaterial
            map={metalTex}
            color="#3f4750"
            roughness={0.6}
            metalness={0.46}
            emissive={frameEmissive}
            emissiveIntensity={frameEmissiveInt}
          />
        </mesh>
        <mesh position={[-0.028, 0, 0.022]}>
          <boxGeometry args={[0.056, doorH, 0.044]} />
          <meshStandardMaterial
            map={metalTex}
            color="#3f4750"
            roughness={0.6}
            metalness={0.46}
            emissive={frameEmissive}
            emissiveIntensity={frameEmissiveInt}
          />
        </mesh>
        {/* Thanh ngang trên & dưới */}
        <mesh position={[-doorW / 2, doorH / 2 - 0.028, 0.022]}>
          <boxGeometry args={[doorW, 0.056, 0.044]} />
          <meshStandardMaterial
            map={metalTex}
            color="#3f4750"
            roughness={0.6}
            metalness={0.46}
            emissive={frameEmissive}
            emissiveIntensity={frameEmissiveInt}
          />
        </mesh>
        <mesh position={[-doorW / 2, -doorH / 2 + 0.028, 0.022]}>
          <boxGeometry args={[doorW, 0.056, 0.044]} />
          <meshStandardMaterial
            map={metalTex}
            color="#3f4750"
            roughness={0.6}
            metalness={0.46}
            emissive={frameEmissive}
            emissiveIntensity={frameEmissiveInt}
          />
        </mesh>
        {/* Gioăng cao su đen mặt trong viền cửa */}
        <mesh position={[-doorW / 2, 0, 0.002]}>
          <boxGeometry args={[doorW - 0.04, doorH - 0.04, 0.008]} />
          <meshStandardMaterial color="#1f2327" roughness={0.92} transparent opacity={0.45} />
        </mesh>

        {/* Tay nắm kéo dọc 3 mảnh (2 chân trụ + thanh nắm ống dài) */}
        <group position={[-doorW + 0.04, 0, 0.044]}>
          {[-0.19, 0.19].map((hy, idx) => (
            <mesh key={idx} position={[0, hy, 0.018]}>
              <boxGeometry args={[0.026, 0.026, 0.04]} />
              <meshStandardMaterial map={metalTex} color="#525b64" roughness={0.56} metalness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.04]}>
            <cylinderGeometry args={[0.015, 0.015, 0.44, 10]} />
            <meshStandardMaterial map={metalTex} color="#b8c1c9" roughness={0.5} metalness={0.56} />
          </mesh>
        </group>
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
  const lidW = 0.76;
  const lidD = d - 0.08;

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

      <StaticChunk>
      {/* 4 Bánh xe nhỏ nâng nhẹ gầm tủ đông */}
      {[
        [-w / 2 + 0.14, -d / 2 + 0.12],
        [w / 2 - 0.14, -d / 2 + 0.12],
        [-w / 2 + 0.14, d / 2 - 0.12],
        [w / 2 - 0.14, d / 2 - 0.12],
      ].map(([wx, wz], idx) => (
        <mesh key={idx} position={[wx, 0.025, wz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.032, 10]} />
          <meshStandardMaterial color="#23272c" roughness={0.92} />
        </mesh>
      ))}

      {/* Thân vỏ cách nhiệt trắng & chân đế tối màu */}
      <mesh position={[0, 0.065, 0]}>
        <boxGeometry args={[w - 0.04, 0.05, d - 0.04]} />
        <meshStandardMaterial map={metalTex} color="#353d46" roughness={0.8} metalness={0.34} />
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.4, d]} />
        <meshStandardMaterial map={plasticTex} color="#e6edf2" roughness={0.78} />
      </mesh>
      {/* Khe lưới tản nhiệt hông phải + nút vặn chỉnh nhiệt */}
      <group position={[w / 2 + 0.004, 0.25, 0.12]}>
        <mesh>
          <boxGeometry args={[0.008, 0.22, 0.26]} />
          <meshStandardMaterial color="#22272c" roughness={0.9} />
        </mesh>
        {[-0.06, 0, 0.06].map((ly, idx) => (
          <mesh key={idx} position={[0.004, ly, 0]}>
            <boxGeometry args={[0.008, 0.018, 0.23]} />
            <meshStandardMaterial map={metalTex} color="#58616b" roughness={0.68} metalness={0.4} />
          </mesh>
        ))}
      </group>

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

      {/* Thanh cao su chống va đập quanh miệng trên tủ & Dải thương hiệu xanh dương */}
      <mesh position={[0, 0.85, d / 2 + 0.008]}>
        <boxGeometry args={[w + 0.02, 0.06, 0.022]} />
        <meshStandardMaterial color="#1957a8" roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.85, -d / 2 - 0.008]}>
        <boxGeometry args={[w + 0.02, 0.056, 0.018]} />
        <meshStandardMaterial color="#3c4652" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.78, -d / 2 + 0.085]}>
        <boxGeometry args={[w - 0.2, 0.03, 0.02]} />
        <meshStandardMaterial color="#dff6ff" emissive="#9ee2ff" emissiveIntensity={1.1} />
      </mesh>

      {/* Rổ lưới đựng đồ đông lạnh có khung viền + các hộp kem trang trí bên góc phải */}
      <mesh position={[-0.22, 0.54, 0]}>
        <boxGeometry args={[0.92, 0.02, d - 0.2]} />
        <meshStandardMaterial color="#b8c9d4" roughness={0.62} metalness={0.36} />
      </mesh>
      <mesh position={[0.24, 0.62, 0]}>
        <boxGeometry args={[0.02, 0.16, d - 0.2]} />
        <meshStandardMaterial color="#9eb2bf" roughness={0.65} metalness={0.38} />
      </mesh>
      <group position={[0.48, 0.58, 0]}>
        <mesh position={[0, 0.04, -0.14]}>
          <boxGeometry args={[0.26, 0.14, 0.2]} />
          <meshStandardMaterial color="#e86f88" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.112, -0.14]}>
          <boxGeometry args={[0.27, 0.016, 0.21]} />
          <meshStandardMaterial color="#f5e6ea" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.04, 0.14]}>
          <boxGeometry args={[0.26, 0.14, 0.2]} />
          <meshStandardMaterial color="#f0c456" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.112, 0.14]}>
          <boxGeometry args={[0.27, 0.016, 0.21]} />
          <meshStandardMaterial color="#faf2d8" roughness={0.82} />
        </mesh>
      </group>

      </StaticChunk>

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} accessible={isOpen} />
      ))}

      {/* Cánh kính cố định bên phải có viền khung nhôm */}
      <group position={[0.36, 0.86, 0]}>
        <mesh>
          <boxGeometry args={[0.72, 0.024, lidD - 0.04]} />
          <meshStandardMaterial color="#a9d6eb" transparent opacity={0.34} roughness={0.22} />
        </mesh>
        <mesh position={[0.35, 0, 0]}>
          <boxGeometry args={[0.032, 0.032, lidD]} />
          <meshStandardMaterial map={metalTex} color="#586370" roughness={0.58} metalness={0.46} />
        </mesh>
      </group>

      {/* Cánh kính trượt bên trái có khung viền nhôm & tay cầm giật cấp */}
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
          <boxGeometry args={[lidW - 0.05, 0.024, lidD - 0.05]} />
          <meshStandardMaterial
            color="#b0dcf0"
            transparent
            opacity={0.36}
            roughness={0.22}
            emissive={isHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={isHovered ? 0.55 : 0}
          />
        </mesh>
        {/* 2 Viền nẹp trượt trái/phải */}
        {[-lidW / 2 + 0.02, lidW / 2 - 0.02].map((lx, idx) => (
          <mesh key={idx} position={[lx, 0, 0]}>
            <boxGeometry args={[0.04, 0.034, lidD]} />
            <meshStandardMaterial map={metalTex} color="#4c5763" roughness={0.58} metalness={0.46} />
          </mesh>
        ))}
        {/* 2 Viền nẹp trước/sau */}
        {[-lidD / 2 + 0.02, lidD / 2 - 0.02].map((lz, idx) => (
          <mesh key={idx} position={[0, 0, lz]}>
            <boxGeometry args={[lidW, 0.034, 0.04]} />
            <meshStandardMaterial map={metalTex} color="#4c5763" roughness={0.58} metalness={0.46} />
          </mesh>
        ))}
        {/* Tay nắm kéo trượt nổi trên mép trái */}
        <mesh position={[-lidW / 2 + 0.055, 0.03, 0]}>
          <boxGeometry args={[0.042, 0.028, 0.28]} />
          <meshStandardMaterial map={metalTex} color="#2f3a47" roughness={0.56} metalness={0.48} />
        </mesh>
      </group>
    </RigidBody>
  );
}
