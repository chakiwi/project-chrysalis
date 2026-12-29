import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, Physics, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerController } from '../../../engine/PlayerController';
import { playerRuntime } from '../../../engine/interactionRegistry';
import { StaticChunk } from '../../../engine/WorldChunkManager';
import { HARDWARE_CONTAINERS } from '../../../engine/buildingManifests';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import {
  getCorrugatedMetalTexture,
  getCustomFloorTexture,
  getHardwareBannerTexture,
  getHazardStripeTexture,
} from '../../../engine/storeProceduralTextures';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import {
  HingedRoomDoor,
  ModularCeiling,
  ModularWall,
  UpperCutawayGroup,
} from '../modular/ModularShell';
import { RollerShutter } from '../modular/RollerShutter';
import { RetailShelfUnit } from '../modular/GroceryContainers';
import { DroppedLootBodies } from '../modular/CatalogItemMesh';
import { PrefabYardAndLighting } from '../modular/PrefabYardAndLighting';
import {
  HardwareRusticCounter,
  WorkbenchPegboard,
  WorkbenchSawTable,
} from '../modular/SpecialtyCounters';

const AUX_NIGHT_LIGHTS = [
  { position: [-1.2, 3.05, 7.6] as [number, number, number], color: '#ffbe66', intensity: 4.4, distance: 9.0 },
  { position: [1.2, 2.75, -4.6] as [number, number, number], color: '#e69d4c', intensity: 2.8, distance: 7.0 },
];

/**
 * Ngoại thất Tiệm Vật Liệu Xây Dựng & Cơ Khí:
 * Tôn sóng gỉ nhẹ, sọc cảnh báo Vàng-Đen hai bên cửa cuốn, mái che tôn nhô vỉa hè, biển hiệu tôn cũ chữ to,
 * cùng đồ bày vỉa hè: Pallet gạch đỏ & gạch block, xe rùa sắt cũ, giá ống PVC & thép cây, chồng bao xi măng phủ bạt dở & thùng sơn 18L.
 */
function HardwareExteriorProps() {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const isNight = lightingMode === 'night_neon';

  const bannerTex = useMemo(() => getHardwareBannerTexture(), []);
  const tinRoofTex = useMemo(() => getCorrugatedMetalTexture('#535c63', true, 10, 2), []);
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);

  const signGlow = isNight ? 0.95 : 0.35;

  return (
    <group>
      {/* MÁI HIÊN TÔN LỢP & BIỂN HIỆU TÔN CŨ TRÊN CAO (Ẩn sạch sẽ khi bấm [V] sang góc nhìn 3/4) */}
      <UpperCutawayGroup>
        {/* Dải ốp tôn sóng mặt trên tường xưởng (đặt gọn phía trên hộp cửa cuốn) */}
        <mesh position={[0, 3.08, 6.53]} castShadow>
          <boxGeometry args={[12.16, 0.42, 0.08]} />
          <meshStandardMaterial map={tinRoofTex} roughness={0.74} metalness={0.38} />
        </mesh>

        {/* Mái che tôn lợp nghiêng nhô ra vỉa hè + 4 thanh sắt chống chéo */}
        <group position={[0, 2.66, 7.18]} rotation={[0.16, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[11.8, 0.07, 1.48]} />
            <meshStandardMaterial map={tinRoofTex} color="#786b5e" roughness={0.76} metalness={0.36} />
          </mesh>
          <mesh position={[0, -0.04, 0.72]}>
            <boxGeometry args={[11.82, 0.06, 0.06]} />
            <meshStandardMaterial map={metalTex} color="#2f353b" roughness={0.75} />
          </mesh>
        </group>
        {[-5.25, -4.15, 0.95, 5.25].map((sx, idx) => (
          <mesh key={idx} position={[sx, 2.34, 6.86]} rotation={[-0.68, 0, 0]}>
            <boxGeometry args={[0.06, 0.92, 0.06]} />
            <meshStandardMaterial map={metalTex} color="#343a40" roughness={0.75} metalness={0.45} />
          </mesh>
        ))}

        {/* Biển hiệu tôn cũ chữ to: VLXD & KIM KHÍ MINH TÂM */}
        <group position={[0, 3.68, 6.72]} rotation={[0.08, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[10.8, 1.28, 0.18]} />
            <meshStandardMaterial map={metalTex} color="#4f3325" roughness={0.78} metalness={0.34} />
          </mesh>
          <mesh position={[0, 0, 0.096]}>
            <planeGeometry args={[10.56, 1.1]} />
            <meshStandardMaterial
              map={bannerTex}
              emissiveMap={bannerTex}
              emissive="#ffd699"
              emissiveIntensity={signGlow}
              roughness={0.74}
            />
          </mesh>
          {/* 3 Đèn pha chụp sắt rọi biển tôn */}
          {[-3.4, 0, 3.4].map((lx, idx) => (
            <group key={idx} position={[lx, 0.7, 0.24]}>
              <mesh position={[0, 0, -0.14]}>
                <boxGeometry args={[0.05, 0.05, 0.3]} />
                <meshStandardMaterial map={metalTex} color="#2c3138" roughness={0.75} />
              </mesh>
              <mesh>
                <coneGeometry args={[0.13, 0.14, 10]} />
                <meshStandardMaterial
                  color="#383e45"
                  emissive="#ffc46b"
                  emissiveIntensity={isNight ? 1.1 : 0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      </UpperCutawayGroup>

      {/* --- CỤM ĐỒ BÀY VỈA HÈ BÊN TRÁI CỬA CUỐN (Pallet gạch đỏ, gạch block & Xe rùa cũ) --- */}
      <RigidBody type="fixed" position={[-4.95, 0, 7.65]} colliders={false}>
        {/* 1 Collider hộp bao gọn toàn bộ cụm gạch + xe rùa để mượt 60fps */}
        <CuboidCollider args={[1.05, 0.52, 0.92]} position={[0.1, 0.52, 0.1]} />

        {/* Pallet gỗ #1 xếp chồng gạch đỏ nung */}
        <mesh position={[-0.36, 0.05, -0.28]} receiveShadow>
          <boxGeometry args={[0.96, 0.1, 0.86]} />
          <meshStandardMaterial map={woodTex} color="#785c40" roughness={0.9} />
        </mesh>
        {[0.18, 0.34, 0.5].map((by, layer) =>
          [-0.58, -0.36, -0.14].map((bx, col) => (
            <mesh key={`br_${layer}_${col}`} position={[bx, by, -0.28]} castShadow>
              <boxGeometry args={[0.19, 0.14, 0.72 - layer * 0.06]} />
              <meshStandardMaterial color={col % 2 === 0 ? '#a84732' : '#963d2a'} roughness={0.9} />
            </mesh>
          ))
        )}

        {/* Pallet nhỏ #2 xếp chồng gạch block xi măng xám */}
        <mesh position={[-0.38, 0.04, 0.58]} receiveShadow>
          <boxGeometry args={[0.84, 0.08, 0.68]} />
          <meshStandardMaterial map={woodTex} color="#6e543b" roughness={0.9} />
        </mesh>
        {[0.17, 0.35].map((by, layer) => (
          <mesh key={`blk_${layer}`} position={[-0.38, by, 0.58]} castShadow>
            <boxGeometry args={[0.72, 0.16, 0.54 - layer * 0.08]} />
            <meshStandardMaterial color="#7e848a" roughness={0.92} />
          </mesh>
        ))}

        {/* Chiếc Xe Rùa Sắt Cũ (Wheelbarrow) dựng nghiêng cạnh chồng gạch */}
        <group position={[0.62, 0, 0.25]} rotation={[0, 0.35, 0]}>
          {/* Bánh xe cao su phía trước */}
          <mesh position={[0, 0.19, -0.44]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.19, 0.19, 0.09, 14]} />
            <meshStandardMaterial color="#232629" roughness={0.9} />
          </mesh>
          {/* Thùng xe rùa sắt tróc sơn xanh rêu/gỉ */}
          <mesh position={[0, 0.42, -0.02]} rotation={[0.12, 0, 0]} castShadow>
            <boxGeometry args={[0.58, 0.28, 0.78]} />
            <meshStandardMaterial map={metalTex} color="#475e54" roughness={0.78} metalness={0.35} />
          </mesh>
          {/* 2 Càng tay đẩy & chân chống chữ V */}
          {[-0.22, 0.22].map((hx, idx) => (
            <group key={idx}>
              <mesh position={[hx, 0.34, 0.18]} rotation={[0.14, 0, 0]}>
                <boxGeometry args={[0.04, 0.04, 1.24]} />
                <meshStandardMaterial map={metalTex} color="#3a3f45" roughness={0.75} />
              </mesh>
              <mesh position={[hx, 0.16, 0.32]}>
                <boxGeometry args={[0.04, 0.32, 0.04]} />
                <meshStandardMaterial map={metalTex} color="#3a3f45" roughness={0.75} />
              </mesh>
            </group>
          ))}
        </group>
      </RigidBody>

      {/* --- CỤM ĐỒ BÀY VỈA HÈ BÊN PHẢI (Giá ống PVC & Thép cây, Bao xi măng phủ bạt & Thùng sơn 18L) --- */}
      <RigidBody type="fixed" position={[3.15, 0, 7.42]} colliders={false}>
        <CuboidCollider args={[2.35, 0.65, 0.78]} position={[0, 0.65, 0]} />

        {/* 1. Chồng bao xi măng 50kg trên pallet + tấm bạt xanh phủ dở một góc */}
        <group position={[-1.35, 0, -0.05]}>
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <boxGeometry args={[1.18, 0.1, 0.92]} />
            <meshStandardMaterial map={woodTex} color="#70553b" roughness={0.9} />
          </mesh>
          {[0.16, 0.29, 0.42, 0.55].map((cy, idx) => (
            <mesh key={idx} position={[0, cy, 0]} rotation={[0, (idx % 2) * 0.06, 0]} castShadow>
              <boxGeometry args={[1.04 - idx * 0.04, 0.12, 0.78 - idx * 0.03]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#9e9788' : '#8f887a'} roughness={0.94} />
            </mesh>
          ))}
          {/* Tấm bạt nhựa xanh dương phủ vắt chéo qua nửa chồng xi măng */}
          <mesh position={[-0.12, 0.63, 0.04]} rotation={[0.08, 0.05, 0.14]} castShadow>
            <boxGeometry args={[0.92, 0.05, 0.86]} />
            <meshStandardMaterial map={plasticTex} color="#255a8a" roughness={0.68} />
          </mesh>
        </group>

        {/* 2. Cụm thùng sơn nước 18L xếp chồng nhiều màu */}
        <group position={[0.15, 0, 0.14]}>
          {[
            { pos: [-0.24, 0.2, 0], c: '#e3e8ec', lid: '#d45822' },
            { pos: [0.16, 0.2, -0.08], c: '#e3e8ec', lid: '#1f6aa1' },
            { pos: [0.14, 0.2, 0.28], c: '#33526e', lid: '#e8b931' },
            { pos: [-0.04, 0.59, -0.04], c: '#e8ece6', lid: '#24875c' },
          ].map((b, idx) => (
            <group key={idx} position={b.pos as [number, number, number]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.17, 0.15, 0.38, 12]} />
                <meshStandardMaterial map={plasticTex} color={b.c} roughness={0.72} />
              </mesh>
              <mesh position={[0, 0.195, 0]}>
                <cylinderGeometry args={[0.178, 0.178, 0.03, 12]} />
                <meshStandardMaterial color={b.lid} roughness={0.68} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 3. Giá sắt dựng bó ống nhựa PVC xanh/xám và thanh thép xây dựng dài */}
        <group position={[1.55, 0, -0.15]}>
          <mesh position={[0, 0.55, -0.36]}>
            <boxGeometry args={[1.1, 1.1, 0.08]} />
            <meshStandardMaterial map={metalTex} color="#363d45" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[1.1, 0.08, 0.78]} />
            <meshStandardMaterial map={metalTex} color="#363d45" roughness={0.75} />
          </mesh>
          {/* Bó ống nhựa PVC xanh & xám dựa nghiêng */}
          {[-0.36, -0.2, -0.04].map((px, idx) => (
            <mesh key={idx} position={[px, 0.88, -0.12]} rotation={[0.18, 0, 0]} castShadow>
              <cylinderGeometry args={[0.055 - idx * 0.008, 0.055 - idx * 0.008, 1.85, 10]} />
              <meshStandardMaterial color={idx === 1 ? '#6e7b85' : '#2a6f9e'} roughness={0.55} />
            </mesh>
          ))}
          {/* Bó thanh thép gân xây dựng */}
          {[0.2, 0.3, 0.4].map((rx, idx) => (
            <mesh key={idx} position={[rx, 0.96, -0.14]} rotation={[0.16, 0, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 2.05, 8]} />
              <meshStandardMaterial map={metalTex} color="#4d3d36" roughness={0.72} metalness={0.55} />
            </mesh>
          ))}
        </group>
      </RigidBody>
    </group>
  );
}

/**
 * Nội thất tĩnh Xưởng VLXD:
 * Dầm sắt I-beam trần + Đèn chụp sắt nhà xưởng vàng ấm, Giá chữ A đựng gỗ ép/xà gồ/ống PVC,
 * Kho sau: Pallet bao xi măng, Thùng phuy sắt, Kiện ván gỗ, Máy nén khí & Máy phát điện dự phòng cũ.
 */
function HardwareInteriorStaticProps() {
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  return (
    <group>
      {/* DẦM SẮT LỘ THIÊN TRÊN TRẦN & ĐÈN CHỤP SẮT NHÀ XƯỞNG (Ẩn sạch ở góc 3/4) */}
      <UpperCutawayGroup>
        {[-1.2, 2.2, 5.0, -4.5].map((bz, idx) => (
          <mesh key={idx} position={[0, 3.08, bz]}>
            <boxGeometry args={[11.7, 0.16, 0.14]} />
            <meshStandardMaterial map={metalTex} color="#353b42" roughness={0.74} metalness={0.45} />
          </mesh>
        ))}
        {[
          [-2.2, 2.78, 3.4],
          [2.4, 2.78, 3.4],
          [-2.2, 2.78, -0.4],
          [2.6, 2.78, -0.4],
          [-1.2, 2.78, -4.6],
        ].map(([lx, ly, lz], idx) => (
          <group key={idx} position={[lx, ly, lz]}>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.36, 6]} />
              <meshStandardMaterial color="#2b3036" roughness={0.8} />
            </mesh>
            <mesh>
              <coneGeometry args={[0.26, 0.18, 12]} />
              <meshStandardMaterial map={metalTex} color="#384047" roughness={0.7} metalness={0.42} />
            </mesh>
            <mesh position={[0, -0.08, 0]}>
              <sphereGeometry args={[0.075, 10, 8]} />
              <meshStandardMaterial
                color="#fff0cc"
                emissive="#ffbe63"
                emissiveIntensity={1.45}
              />
            </mesh>
          </group>
        ))}
      </UpperCutawayGroup>

      {/* 1. KHU VẬT LIỆU DÀI (Góc Tây-Bắc sảnh chính): GIÁ CHỮ A DỰNG GỖ ÉP, XÀ GỒ & ỐNG PVC */}
      <RigidBody type="fixed" position={[-4.95, 0, -1.65]} colliders={false}>
        <CuboidCollider args={[0.78, 0.95, 0.86]} position={[0, 0.95, 0]} />
        {/* Khung sắt chữ A sơn xám đậm */}
        {[-0.58, 0.58].map((fz, idx) => (
          <group key={idx} position={[0, 0, fz]}>
            <mesh position={[-0.22, 0.92, 0]} rotation={[0, 0, -0.18]}>
              <boxGeometry args={[0.07, 1.86, 0.07]} />
              <meshStandardMaterial map={metalTex} color="#333940" roughness={0.76} metalness={0.42} />
            </mesh>
            <mesh position={[0.22, 0.92, 0]} rotation={[0, 0, 0.18]}>
              <boxGeometry args={[0.07, 1.86, 0.07]} />
              <meshStandardMaterial map={metalTex} color="#333940" roughness={0.76} metalness={0.42} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[1.1, 0.08, 0.08]} />
              <meshStandardMaterial map={metalTex} color="#333940" roughness={0.76} />
            </mesh>
          </group>
        ))}
        {/* Các tấm ván gỗ ép lớn dựa nghiêng mặt Đông của giá chữ A */}
        {[0.34, 0.4, 0.46].map((px, idx) => (
          <mesh key={idx} position={[px, 0.96, 0]} rotation={[0, 0, 0.18]} castShadow>
            <boxGeometry args={[0.04, 1.88, 1.24 - idx * 0.1]} />
            <meshStandardMaterial map={woodTex} color={idx === 1 ? '#9e7a54' : '#8a6946'} roughness={0.86} />
          </mesh>
        ))}
        {/* Các thanh xà gồ sắt hộp & ống nhựa PVC đủ cỡ bên mặt Tây giá chữ A */}
        {[-0.36, -0.44].map((px, idx) => (
          <mesh key={idx} position={[px, 1.02, -0.25 + idx * 0.3]} rotation={[0, 0, -0.18]}>
            <boxGeometry args={[0.06, 2.05, 0.1]} />
            <meshStandardMaterial map={metalTex} color="#8a949e" roughness={0.55} metalness={0.55} />
          </mesh>
        ))}
        {[-0.22, 0.05, 0.32].map((pz, idx) => (
          <mesh key={idx} position={[-0.38, 0.98, pz]} rotation={[0, 0, -0.18]}>
            <cylinderGeometry args={[0.065 - idx * 0.012, 0.065 - idx * 0.012, 2.0, 10]} />
            <meshStandardMaterial color={idx === 0 ? '#2b6e9c' : '#707d87'} roughness={0.55} />
          </mesh>
        ))}
      </RigidBody>

      {/* 2. BẢNG LỖ TREO DỤNG CỤ (PEGBOARD) GẮN TƯỜNG ĐÔNG NGAY TRÊN BÀN THỢ */}
      <WorkbenchPegboard position={[5.84, 1.76, -1.05]} rotationY={-Math.PI / 2} />

      {/* 3. KHO SAU: PALLET BAO XI MĂNG/VỮA, KIỆN VÁN GỖ, 3 THÙNG PHUY SẮT & MÁY NÉN KHÍ / MÁY PHÁT ĐIỆN */}
      {/* Pallet chồng bao xi măng/vữa dự trữ trong kho */}
      <RigidBody type="fixed" position={[-0.95, 0, -5.45]} colliders={false}>
        <CuboidCollider args={[0.72, 0.42, 0.56]} position={[0, 0.42, 0]} />
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[1.36, 0.1, 1.04]} />
          <meshStandardMaterial map={woodTex} color="#6b5139" roughness={0.9} />
        </mesh>
        {[0.17, 0.31, 0.45, 0.59].map((py, idx) => (
          <mesh key={idx} position={[0, py, 0]} castShadow>
            <boxGeometry args={[1.18 - idx * 0.05, 0.13, 0.88 - idx * 0.04]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#968f81' : '#857e72'} roughness={0.94} />
          </mesh>
        ))}
      </RigidBody>

      {/* Góc Kiện Ván Gỗ Thông Xếp Chồng (Đông-Bắc kho sau) */}
      <RigidBody type="fixed" position={[3.95, 0, -5.45]} colliders={false}>
        <CuboidCollider args={[1.25, 0.45, 0.68]} position={[0, 0.45, 0]} />
        {[0.12, 0.26, 0.4, 0.54].map((py, idx) => (
          <mesh key={idx} position={[0, py, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 0.11, 0.92 - idx * 0.07]} />
            <meshStandardMaterial map={woodTex} color={idx % 2 === 0 ? '#8c6c4b' : '#7d5e3f'} roughness={0.89} />
          </mesh>
        ))}
      </RigidBody>

      {/* Cụm 3 Thùng Phuy Sắt Dầu / Dung Môi */}
      {[
        { pos: [5.25, 0.48, -3.65] as [number, number, number], color: '#2b5166' },
        { pos: [5.25, 0.48, -4.45] as [number, number, number], color: '#784230' },
        { pos: [4.48, 0.48, -3.75] as [number, number, number], color: '#3b434a' },
      ].map((drum, idx) => (
        <RigidBody key={idx} type="fixed" position={drum.pos} colliders={false}>
          <CylinderCollider args={[0.48, 0.31]} />
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.31, 0.31, 0.96, 14]} />
            <meshStandardMaterial map={metalTex} color={drum.color} roughness={0.68} metalness={0.42} />
          </mesh>
        </RigidBody>
      ))}

      {/* Cụm Máy Nén Khí Bình Ngang + Máy Phát Điện Dự Phòng Cũ (Kho sau) */}
      <RigidBody type="fixed" position={[2.45, 0, -3.72]} colliders={false}>
        <CuboidCollider args={[1.05, 0.48, 0.42]} position={[0, 0.48, 0]} />

        {/* 1. Máy nén khí bình trụ sơn đỏ cam (có bánh xe, chân đỡ, cụm bơm & ống nối đồng hồ áp suất) */}
        <group position={[-0.48, 0, 0]}>
          {/* 2 Bánh xe sau + Chân cao su đỡ trước */}
          {[-0.2, 0.2].map((wz, idx) => (
            <mesh key={`cw-${idx}`} position={[-0.26, 0.09, wz]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.045, 12]} />
              <meshStandardMaterial color="#23272c" roughness={0.92} />
            </mesh>
          ))}
          <mesh position={[0.3, 0.06, 0]}>
            <cylinderGeometry args={[0.035, 0.04, 0.12, 8]} />
            <meshStandardMaterial color="#23272c" roughness={0.92} />
          </mesh>
          {/* Bình tích áp trụ ngang + 2 viền hàn đầu bình */}
          <mesh position={[0, 0.29, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.84, 14]} />
            <meshStandardMaterial map={metalTex} color="#ad3b28" roughness={0.68} metalness={0.38} />
          </mesh>
          {[-0.42, 0.42].map((ex, idx) => (
            <mesh key={`cap-${idx}`} position={[ex, 0.29, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.18, 0.2, 0.05, 14]} />
              <meshStandardMaterial map={metalTex} color="#963222" roughness={0.7} metalness={0.38} />
            </mesh>
          ))}
          {/* Bệ đỡ & cụm mô-tơ đầu nén phía trên bình */}
          <mesh position={[-0.1, 0.49, 0]}>
            <boxGeometry args={[0.42, 0.03, 0.26]} />
            <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.68} metalness={0.44} />
          </mesh>
          <mesh position={[-0.14, 0.61, 0]} castShadow>
            <boxGeometry args={[0.3, 0.2, 0.22]} />
            <meshStandardMaterial map={metalTex} color="#2f353b" roughness={0.72} metalness={0.48} />
          </mesh>
          {/* Ống dẫn khí & cổ trụ đỡ đồng hồ áp suất (gắn liền bình, không bay lơ lửng) */}
          <mesh position={[0.16, 0.52, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.12, 8]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.52} />
          </mesh>
          <mesh position={[0.16, 0.59, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.048, 0.048, 0.028, 12]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.58} metalness={0.48} />
          </mesh>
          <mesh position={[0.16, 0.59, -0.016]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.038, 12]} />
            <meshStandardMaterial color="#e8e4d8" roughness={0.82} />
          </mesh>
          {/* Tay kéo ống sắt ở đầu phải */}
          <mesh position={[0.46, 0.42, 0]} rotation={[0, 0, -0.35]}>
            <cylinderGeometry args={[0.014, 0.014, 0.24, 8]} />
            <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.68} metalness={0.44} />
          </mesh>
        </group>

        {/* 2. Máy phát điện dự phòng khung ống thép sơn vàng (giật cấp rõ ràng: bình xăng, động cơ, bảng điện, ống xả) */}
        <group position={[0.56, 0, 0]}>
          {/* Khung ống thép bảo vệ rỗng 4 mặt (không dùng mảng đặc hay chồng z-fighting) */}
          {/* 4 Trụ đứng góc khung */}
          {[
            [-0.4, -0.29],
            [0.4, -0.29],
            [-0.4, 0.29],
            [0.4, 0.29],
          ].map(([fx, fz], idx) => (
            <mesh key={`gp-${idx}`} position={[fx, 0.38, fz]} castShadow>
              <boxGeometry args={[0.036, 0.62, 0.036]} />
              <meshStandardMaterial map={metalTex} color="#c98b27" roughness={0.68} metalness={0.34} />
            </mesh>
          ))}
          {/* 4 Thanh ngang đáy & 4 thanh ngang đỉnh khung ống */}
          {[0.085, 0.675].map((fy, yIdx) => (
            <group key={`gframe-${yIdx}`}>
              <mesh position={[0, fy, -0.29]}>
                <boxGeometry args={[0.836, 0.036, 0.036]} />
                <meshStandardMaterial map={metalTex} color="#c98b27" roughness={0.68} metalness={0.34} />
              </mesh>
              <mesh position={[0, fy, 0.29]}>
                <boxGeometry args={[0.836, 0.036, 0.036]} />
                <meshStandardMaterial map={metalTex} color="#c98b27" roughness={0.68} metalness={0.34} />
              </mesh>
              <mesh position={[-0.4, fy, 0]}>
                <boxGeometry args={[0.036, 0.036, 0.616]} />
                <meshStandardMaterial map={metalTex} color="#c98b27" roughness={0.68} metalness={0.34} />
              </mesh>
              <mesh position={[0.4, fy, 0]}>
                <boxGeometry args={[0.036, 0.036, 0.616]} />
                <meshStandardMaterial map={metalTex} color="#c98b27" roughness={0.68} metalness={0.34} />
              </mesh>
            </group>
          ))}

          {/* 2 Bánh xe cao su bên trái & 2 chân đế chống rung bên phải */}
          {[-0.29, 0.29].map((wz, idx) => (
            <group key={`gfoot-${idx}`}>
              <mesh position={[0.34, 0.085, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.085, 0.085, 0.05, 12]} />
                <meshStandardMaterial color="#23272c" roughness={0.92} />
              </mesh>
              <mesh position={[-0.32, 0.035, wz * 0.85]}>
                <boxGeometry args={[0.06, 0.07, 0.06]} />
                <meshStandardMaterial color="#23272c" roughness={0.92} />
              </mesh>
            </group>
          ))}

          {/* Sàn đế thép gắn động cơ */}
          <mesh position={[0, 0.11, 0]} receiveShadow>
            <boxGeometry args={[0.74, 0.03, 0.52]} />
            <meshStandardMaterial map={metalTex} color="#2c3138" roughness={0.76} metalness={0.42} />
          </mesh>

          {/* Bình nhiên liệu lớn sơn đỏ cam nằm trên đỉnh khung + nắp bình xăng đen */}
          <mesh position={[0.02, 0.57, 0]} castShadow>
            <boxGeometry args={[0.66, 0.15, 0.46]} />
            <meshStandardMaterial map={metalTex} color="#b8422b" roughness={0.72} metalness={0.32} />
          </mesh>
          <mesh position={[0.2, 0.665, -0.08]}>
            <cylinderGeometry args={[0.042, 0.045, 0.04, 10]} />
            <meshStandardMaterial color="#23272c" roughness={0.85} />
          </mesh>

          {/* Khối động cơ + củ phát điện hình trụ bên dưới bình xăng */}
          <mesh position={[-0.14, 0.29, 0.02]} castShadow>
            <boxGeometry args={[0.32, 0.3, 0.34]} />
            <meshStandardMaterial map={metalTex} color="#363d45" roughness={0.74} metalness={0.46} />
          </mesh>
          <mesh position={[0.17, 0.28, 0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.135, 0.135, 0.32, 14]} />
            <meshStandardMaterial map={metalTex} color="#4b535c" roughness={0.66} metalness={0.48} />
          </mesh>
          {/* Hộp pô xả khói lưới đen phía sau/cạnh */}
          <mesh position={[-0.24, 0.36, 0.2]}>
            <boxGeometry args={[0.22, 0.16, 0.12]} />
            <meshStandardMaterial map={metalTex} color="#262a2f" roughness={0.82} metalness={0.42} />
          </mesh>

          {/* Bảng điều khiển điện mặt trước (-Z hướng ra lối đi kho): đồng hồ Volt, 2 ổ cắm, công tắc đỏ */}
          <group position={[-0.14, 0.33, -0.25]}>
            <mesh>
              <boxGeometry args={[0.42, 0.24, 0.04]} />
              <meshStandardMaterial map={metalTex} color="#262b30" roughness={0.76} metalness={0.4} />
            </mesh>
            {/* Đồng hồ đo điện áp */}
            <mesh position={[-0.12, 0.04, -0.024]}>
              <boxGeometry args={[0.09, 0.075, 0.01]} />
              <meshStandardMaterial color="#e6e1d3" roughness={0.82} />
            </mesh>
            {/* 2 Ổ cắm điện công nghiệp nắp xanh/đen */}
            {[0.02, 0.13].map((sx, idx) => (
              <mesh key={`sock-${idx}`} position={[sx, -0.03, -0.026]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.032, 0.032, 0.02, 10]} />
                <meshStandardMaterial color={idx === 0 ? '#2b6cb0' : '#3a4047'} roughness={0.78} />
              </mesh>
            ))}
            {/* Công tắc ngắt mạch (CB) màu đỏ */}
            <mesh position={[0.12, 0.055, -0.026]}>
              <boxGeometry args={[0.045, 0.04, 0.016]} />
              <meshStandardMaterial color="#c43b2d" roughness={0.75} />
            </mesh>
          </group>
        </group>
      </RigidBody>
    </group>
  );
}

/**
 * Prefab #2: TIỆM VẬT LIỆU XÂY DỰNG & KIM KHÍ MINH TÂM (12m x 13m: X ∈ [-6, 6], Z ∈ [-6.5, 6.5])
 * Phong cách xưởng thô ráp bụi bặm: sọc cảnh báo vàng đen, mái tôn, đồ bày vỉa hè, 6 giá kệ sắt tải nặng sơn cam/xám,
 * giá chữ A đựng gỗ/ống PVC, bàn thợ kèm bảng Pegboard treo đồ nghề, quầy bọc tôn & kho máy phát phía sau.
 */
export function HardwareStoreScene() {
  const interactablesRef = useRef<THREE.Group>(null);
  const workLampOn = useSceneLootStore((s) => Boolean(s.fixtures.hw_work_lamp));
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const cameraMode = useGameStore((s) => s.cameraMode);

  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const concreteStainedTex = useMemo(() => getCustomFloorTexture('concrete_stained', 11, 12), []);
  const hazardTex = useMemo(() => getHazardStripeTexture(4), []);

  useEffect(() => {
    playerRuntime.interactablesRoot = interactablesRef.current;
    return () => {
      playerRuntime.interactablesRoot = null;
    };
  }, []);

  const stripeH = cameraMode === 'low_angle' ? 0.72 : 2.58;

  return (
    <Physics gravity={[0, -14.5, 0]}>
      <PrefabYardAndLighting
        yardSize={[28, 30]}
        indoorSize={[12, 13]}
        indoorColor="#84827d"
        customIndoorTexture={concreteStainedTex}
        indoorRoughness={0.91}
        mainTubePos={[-0.4, 3.05, 1.4]}
        nightTubeColor="#ffbf69"
        auxNightLights={AUX_NIGHT_LIGHTS}
      />
      <StaticChunk>
        <HardwareExteriorProps />
      </StaticChunk>
      <PlayerController spawnPosition={[-1.5, 0.5, 10.5]} />

      {/* KẾT CẤU TƯỜNG XI MĂNG THÔ + VẠCH CẢNH BÁO SỌC VÀNG ĐEN & TRẦN CUTAWAY */}
      <group>
        <ModularWall position={[-6.0, 1.6, 0]} size={[0.24, 3.2, 13.2]} color="#686c70" />
        <ModularWall position={[6.0, 1.6, 0]} size={[0.24, 3.2, 13.2]} color="#686c70" />
        <ModularWall position={[0, 1.6, -6.5]} size={[12.2, 3.2, 0.24]} color="#616569" />

        {/* Tường ngăn kho vật tư nặng phía sau (Z = -2.9, tự hạ thấp ở góc 3/4) chừa cửa ở X = 0.85 */}
        <ModularWall
          position={[-2.88, 1.6, -2.9]}
          size={[6.24, 3.2, 0.2]}
          color="#73716b"
          cutawayInLowAngle
        />
        <ModularWall
          position={[3.72, 1.6, -2.9]}
          size={[4.56, 3.2, 0.2]}
          color="#73716b"
          cutawayInLowAngle
        />
        <ModularWall
          position={[0.84, 2.7, -2.9]}
          size={[1.24, 1.0, 0.2]}
          color="#73716b"
          cutawayInLowAngle
        />

        {/* Mặt tiền xưởng xi măng thô (Z = +6.4, tự hạ thấp ở góc 3/4): Cửa cuốn lớn 4.6m ở X ∈ [-3.9, 0.7] */}
        <ModularWall
          position={[-4.95, 1.6, 6.4]}
          size={[2.1, 3.2, 0.24]}
          color="#706e68"
          cutawayInLowAngle
        />
        <ModularWall
          position={[3.35, 1.6, 6.4]}
          size={[5.3, 3.2, 0.24]}
          color="#706e68"
          cutawayInLowAngle
        />
        <ModularWall
          position={[-1.6, 2.88, 6.4]}
          size={[4.6, 0.65, 0.24]}
          color="#5f6368"
          cutawayInLowAngle
        />

        {/* 2 Cột Vạch Sơn Cảnh Báo Sọc Vàng - Đen hai bên khung cửa cuốn (tự hạ thấp theo tường mặt trước) */}
        {[-4.06, 0.86].map((hx, idx) => (
          <mesh key={idx} position={[hx, stripeH / 2, 6.53]}>
            <boxGeometry args={[0.28, stripeH, 0.03]} />
            <meshStandardMaterial map={hazardTex} roughness={0.82} />
          </mesh>
        ))}

        <StaticChunk>
          <HardwareInteriorStaticProps />
        </StaticChunk>
        <ModularCeiling position={[0, 3.22, 0]} size={[12.24, 13.24]} />
      </group>

      {/* TOÀN BỘ VẬT THỂ & CONTAINER TƯƠNG TÁC */}
      <group ref={interactablesRef}>
        <RollerShutter
          fixtureId="hw_roller_shutter"
          position={[-1.6, 0, 6.56]}
          width={4.6}
          height={2.55}
        />
        <HingedRoomDoor
          fixtureId="hw_back_door"
          label="Cửa Kho Gỗ & Máy Móc"
          position={[0.85, 0, -2.9]}
          width={1.15}
          color="#5c4738"
          swingSign={1}
        />

        {/* 6 Giá Kệ Sắt Tải Nặng Sơn Cam / Xám Đậm (3 slot/tầng + thùng sơn/hộp đồ nghề trang trí trên đỉnh) */}
        <RetailShelfUnit
          position={HARDWARE_CONTAINERS.rackWestA.position}
          rotationY={HARDWARE_CONTAINERS.rackWestA.rotationY}
          slots={HARDWARE_CONTAINERS.rackWestA.slots}
          heavyOrangeStyle
          topDecorKind="hardware"
        />
        <RetailShelfUnit
          position={HARDWARE_CONTAINERS.rackWestB.position}
          rotationY={HARDWARE_CONTAINERS.rackWestB.rotationY}
          slots={HARDWARE_CONTAINERS.rackWestB.slots}
          heavyOrangeStyle
          topDecorKind="hardware"
        />
        <RetailShelfUnit
          position={HARDWARE_CONTAINERS.rackCenterA.position}
          slots={HARDWARE_CONTAINERS.rackCenterA.slots}
          doubleSided
          heavyOrangeStyle
          topDecorKind="hardware"
        />
        <RetailShelfUnit
          position={HARDWARE_CONTAINERS.rackCenterB.position}
          slots={HARDWARE_CONTAINERS.rackCenterB.slots}
          doubleSided
          heavyOrangeStyle
          topDecorKind="hardware"
        />
        <RetailShelfUnit
          position={HARDWARE_CONTAINERS.rackEastFront.position}
          rotationY={HARDWARE_CONTAINERS.rackEastFront.rotationY}
          slots={HARDWARE_CONTAINERS.rackEastFront.slots}
          heavyOrangeStyle
          topDecorKind="hardware"
        />
        <RetailShelfUnit
          position={HARDWARE_CONTAINERS.rackBackroom.position}
          slots={HARDWARE_CONTAINERS.rackBackroom.slots}
          heavyOrangeStyle
          topDecorKind="warehouse"
        />

        {/* Bàn Thợ / Trạm Gia Công (Ê-tô, Máy cưa, Máy khoan prop) + Đèn Kẹp Bàn Thợ */}
        <WorkbenchSawTable
          position={HARDWARE_CONTAINERS.workbench.position}
          rotationY={HARDWARE_CONTAINERS.workbench.rotationY}
          slots={HARDWARE_CONTAINERS.workbench.slots}
        />
        <group
          position={[5.42, 0.91, -2.02]}
          userData={{
            interactTarget: {
              id: 'hw_work_lamp',
              label: 'Đèn Kẹp Bàn Thợ',
              actionHint: `Nhấn [E] để ${workLampOn ? 'tắt' : 'bật'} Đèn Kẹp Bàn Thợ`,
              kind: 'toggle_fixture',
              payload: { fixtureId: 'hw_work_lamp' },
            },
          }}
        >
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.02, 0.03, 0.44, 8]} />
            <meshStandardMaterial
              map={metalTex}
              color="#d4722a"
              roughness={0.7}
              emissive={hoveredId === 'hw_work_lamp' ? '#5c4626' : '#000000'}
              emissiveIntensity={hoveredId === 'hw_work_lamp' ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[-0.08, 0.44, 0.06]} rotation={[0.3, 0, 0.35]}>
            <coneGeometry args={[0.13, 0.15, 10]} />
            <meshStandardMaterial
              color="#c75722"
              emissive={workLampOn ? '#ffc773' : '#000000'}
              emissiveIntensity={workLampOn ? 0.65 : 0}
            />
          </mesh>
          {workLampOn && (
            <pointLight position={[-0.25, 0.48, 0.25]} color="#ffd080" intensity={5.2} distance={5.5} />
          )}
        </group>

        {/* Quầy Giao Dịch Thô Mộc Bọc Tôn & Góc Sắt (Giữ nguyên slot cố định Sổ Kế Toán) */}
        <HardwareRusticCounter
          position={HARDWARE_CONTAINERS.counter.position}
          topSlot={HARDWARE_CONTAINERS.counter.topSlot}
          drawerSlots={HARDWARE_CONTAINERS.counter.drawerSlots}
          underCounterSlots={HARDWARE_CONTAINERS.counter.underSlots}
          fixtureId="hw_cashier_drawer"
        />

        <DroppedLootBodies />
      </group>
    </Physics>
  );
}
