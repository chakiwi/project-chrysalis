import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerController } from '../../../engine/PlayerController';
import { playerRuntime } from '../../../engine/interactionRegistry';
import { StaticChunk } from '../../../engine/WorldChunkManager';
import { MINIMART_CONTAINERS } from '../../../engine/buildingManifests';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import {
  getCctvScreenTexture,
  getCustomFloorTexture,
  getHangingSignTexture,
  getMiniMartBannerTexture,
  getPosterOrDecalTexture,
} from '../../../engine/storeProceduralTextures';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import {
  HingedRoomDoor,
  ModularCeiling,
  ModularWall,
  SlidingGlassDoubleDoor,
  UpperCutawayGroup,
} from '../modular/ModularShell';
import { RollerShutter } from '../modular/RollerShutter';
import {
  ChestFreezerUnit,
  GlassDoorFridge,
  GondolaEndCapUnit,
  RetailShelfUnit,
} from '../modular/GroceryContainers';
import { DroppedLootBodies, SlotLootNode } from '../modular/CatalogItemMesh';
import { PrefabYardAndLighting } from '../modular/PrefabYardAndLighting';
import { MiniMartCheckoutCounter } from '../modular/SpecialtyCounters';

const AUX_NIGHT_LIGHTS = [
  { position: [-0.5, 3.05, 9.2] as [number, number, number], color: '#ffe0a3', intensity: 5.0, distance: 11 },
  { position: [0.5, 2.8, -5.8] as [number, number, number], color: '#e6b46e', intensity: 3.0, distance: 8.5 },
];

/**
 * Ngoại thất Siêu Thị Mini 24H:
 * Dải viền thương hiệu Xanh Dương - Cam - Trắng chạy ngang toàn bộ mặt tiền 16m, biển hộp đèn lớn,
 * vỉa hè trước có thùng rác phân loại, giá để ô/dù, bàn ghế ngồi nghỉ, tủ kem ngoài trời, 2 cục nóng điều hòa hông;
 * bãi nhập hàng phía sau có cửa sắt xích khóa, chồng khay nhựa đỏ/xanh, thùng carton & Camera CCTV hồng ngoại.
 */
function MiniMartExteriorProps() {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const isNight = lightingMode === 'night_neon';

  const bannerTex = useMemo(() => getMiniMartBannerTexture(), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);

  const signGlow = isNight ? 1.2 : 0.48;

  return (
    <group>
      {/* DẢI VIỀN THƯƠNG HIỆU MẶT TIỀN 16M & HỘP ĐÈN LỚN (Ẩn sạch ở góc nhìn 3/4) */}
      <UpperCutawayGroup>
        {/* Khối diềm mái (Fascia) chạy suốt chiều ngang 16.3m với 3 sọc Xanh Dương - Cam - Trắng */}
        <group position={[0, 3.12, 8.12]}>
          <mesh castShadow>
            <boxGeometry args={[16.36, 0.72, 0.76]} />
            <meshStandardMaterial color="#f5f8fc" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.22, 0.39]}>
            <boxGeometry args={[16.4, 0.22, 0.03]} />
            <meshStandardMaterial color="#1554a6" emissive="#103e7a" emissiveIntensity={0.45} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.02, 0.39]}>
            <boxGeometry args={[16.4, 0.16, 0.03]} />
            <meshStandardMaterial color="#eb6b1c" emissive="#c4510e" emissiveIntensity={0.45} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.22, 0.39]}>
            <boxGeometry args={[16.4, 0.18, 0.03]} />
            <meshStandardMaterial color="#1c8c5e" emissive="#136342" emissiveIntensity={0.4} roughness={0.68} />
          </mesh>
        </group>

        {/* Biển hiệu hộp đèn lớn: MINI MART 24H - BÁCH HÓA TỔNG HỢP */}
        <group position={[0, 3.88, 8.32]} rotation={[0.06, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[13.2, 1.24, 0.22]} />
            <meshStandardMaterial map={metalTex} color="#123d78" roughness={0.7} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.116]}>
            <planeGeometry args={[12.94, 1.06]} />
            <meshStandardMaterial
              map={bannerTex}
              emissiveMap={bannerTex}
              emissive="#fff2d6"
              emissiveIntensity={signGlow}
              roughness={0.62}
            />
          </mesh>
        </group>
      </UpperCutawayGroup>

      {/* --- VỈA HÈ PHÍA TRƯỚC (+Z) --- */}
      {/* 1. Giá inox để ô/dù ngay bên trái cửa trượt chính */}
      <RigidBody type="fixed" position={[-2.15, 0, 8.28]} colliders={false}>
        <CuboidCollider args={[0.28, 0.35, 0.2]} position={[0, 0.35, 0]} />
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[0.48, 0.58, 0.3]} />
          <meshStandardMaterial map={metalTex} color="#8f9aa3" metalness={0.58} roughness={0.42} />
        </mesh>
        {/* 3 Chiếc ô gấp dựng nghiêng trong giá */}
        {[
          { x: -0.14, c: '#1957a8', rz: 0.08 },
          { x: 0.02, c: '#d9483b', rz: -0.06 },
          { x: 0.15, c: '#238c62', rz: 0.1 },
        ].map((u, idx) => (
          <mesh key={idx} position={[u.x, 0.48, 0]} rotation={[0, 0, u.rz]}>
            <cylinderGeometry args={[0.032, 0.02, 0.72, 8]} />
            <meshStandardMaterial color={u.c} roughness={0.75} />
          </mesh>
        ))}
      </RigidBody>

      {/* 2. Cụm Thùng Rác Phân Loại 3 Ngăn (Tái chế - Hữu cơ - Khác) bên phải cửa chính */}
      <RigidBody type="fixed" position={[2.25, 0, 8.32]} colliders={false}>
        <CuboidCollider args={[0.62, 0.42, 0.24]} position={[0, 0.42, 0]} />
        {[
          { x: -0.4, c: '#1c8a5e' },
          { x: 0, c: '#eb6b1c' },
          { x: 0.4, c: '#4c5866' },
        ].map((b, idx) => (
          <group key={idx} position={[b.x, 0, 0]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <boxGeometry args={[0.34, 0.68, 0.36]} />
              <meshStandardMaterial map={plasticTex} color={b.c} roughness={0.74} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <boxGeometry args={[0.36, 0.1, 0.38]} />
              <meshStandardMaterial color="#dce3e8" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </RigidBody>

      {/* 3. Bộ Bàn Tròn + 2 Ghế Sắt Ngồi Nghỉ Ngoài Vỉa Hè Trái */}
      <RigidBody type="fixed" position={[-5.35, 0, 8.85]} colliders={false}>
        <CuboidCollider args={[0.88, 0.42, 0.52]} position={[0, 0.42, 0]} />
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.46, 0.46, 0.04, 16]} />
          <meshStandardMaterial color="#e8eef2" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 0.7, 10]} />
          <meshStandardMaterial map={metalTex} color="#36404a" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.26, 0.28, 0.04, 12]} />
          <meshStandardMaterial map={metalTex} color="#36404a" roughness={0.6} />
        </mesh>
        {[-0.64, 0.64].map((cx, idx) => (
          <group key={idx} position={[cx, 0, 0]}>
            <mesh position={[0, 0.44, 0]} castShadow>
              <boxGeometry args={[0.38, 0.04, 0.38]} />
              <meshStandardMaterial color="#1957a8" roughness={0.74} />
            </mesh>
            <mesh position={[cx < 0 ? -0.17 : 0.17, 0.66, 0]}>
              <boxGeometry args={[0.04, 0.42, 0.36]} />
              <meshStandardMaterial color="#1957a8" roughness={0.74} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.42, 8]} />
              <meshStandardMaterial map={metalTex} color="#36404a" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </RigidBody>

      {/* 4. Thùng Đá / Tủ Kem Di Động Đặt Ngoài Vỉa Hè Phải */}
      <RigidBody type="fixed" position={[5.25, 0, 8.55]} colliders={false}>
        <CuboidCollider args={[0.62, 0.44, 0.38]} position={[0, 0.44, 0]} />
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[1.18, 0.82, 0.7]} />
          <meshStandardMaterial map={plasticTex} color="#1b63b8" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.22, 0.06, 0.74]} />
          <meshStandardMaterial color="#f2f6fa" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.44, 0.356]}>
          <planeGeometry args={[0.92, 0.42]} />
          <meshStandardMaterial color="#eb6b1c" roughness={0.75} />
        </mesh>
      </RigidBody>

      {/* 5. Hai Cục Nóng Điều Hòa Công Suất Lớn Gắn Hông Tường Tây (-X) */}
      {[1.6, 3.3].map((az, idx) => (
        <RigidBody key={idx} type="fixed" position={[-8.3, 0.65, az]} colliders={false}>
          <CuboidCollider args={[0.24, 0.55, 0.46]} />
          <mesh castShadow>
            <boxGeometry args={[0.36, 0.68, 0.88]} />
            <meshStandardMaterial map={plasticTex} color="#d8dee3" roughness={0.78} />
          </mesh>
          <mesh position={[-0.185, 0, 0.12]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.23, 0.23, 0.02, 14]} />
            <meshStandardMaterial map={metalTex} color="#2c333b" roughness={0.7} />
          </mesh>
        </RigidBody>
      ))}

      {/* --- MẶT SAU (BÃI NHẬP HÀNG HẺM HẬU: Z = -8.0) --- */}
      {/* Dây xích sắt khóa vắt ngang tay nắm Cửa Sắt Hậu (X = -2.65, Z = -8.06) */}
      <group position={[-2.32, 1.06, -8.08]}>
        <mesh rotation={[0, 0, 0.18]}>
          <cylinderGeometry args={[0.022, 0.022, 0.36, 8]} />
          <meshStandardMaterial map={metalTex} color="#8e97a0" metalness={0.65} roughness={0.42} />
        </mesh>
        <mesh position={[0, -0.08, -0.02]}>
          <boxGeometry args={[0.07, 0.09, 0.04]} />
          <meshStandardMaterial map={metalTex} color="#c99b32" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* Camera Giám Sát CCTV Hẻm Sau gắn ngay phía trên Cửa Nhập Hàng (Chi tiết cốt truyện!) */}
      <group position={[-0.35, 3.04, -8.22]}>
        {/* Chân đế sắt bắt vào tường hậu */}
        <mesh position={[0, 0, 0.1]}>
          <boxGeometry args={[0.1, 0.12, 0.18]} />
          <meshStandardMaterial map={metalTex} color="#2f363d" roughness={0.72} />
        </mesh>
        {/* Thân camera thân trụ hướng chéo xuống bãi giao hàng */}
        <group position={[0, -0.04, -0.06]} rotation={[0.38, 0.12, 0]}>
          <mesh>
            <boxGeometry args={[0.13, 0.12, 0.28]} />
            <meshStandardMaterial color="#e4eaf0" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0, -0.145]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.02, 12]} />
            <meshStandardMaterial color="#14181c" roughness={0.3} />
          </mesh>
          {/* Chấm đèn LED hồng ngoại đỏ cảnh báo */}
          <mesh position={[0.04, 0.035, -0.148]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#ff2e2e" emissive="#ff1f1f" emissiveIntensity={2.2} />
          </mesh>
        </group>
      </group>

      {/* Chồng Khay Nhựa Giao Hàng (Đỏ & Xanh) + Thùng Carton bên cạnh cửa nhập hàng sau */}
      <RigidBody type="fixed" position={[2.15, 0, -8.58]} colliders={false}>
        <CuboidCollider args={[1.05, 0.52, 0.44]} position={[0, 0.52, 0]} />
        {/* 2 Cột khay nhựa giao hàng xếp chồng */}
        {[0.12, 0.34, 0.56, 0.78].map((cy, idx) => (
          <mesh key={`cr1_${idx}`} position={[-0.58, cy, 0]} castShadow>
            <boxGeometry args={[0.62, 0.2, 0.46]} />
            <meshStandardMaterial map={plasticTex} color={idx % 2 === 0 ? '#1b64b5' : '#2474cc'} roughness={0.72} />
          </mesh>
        ))}
        {[0.12, 0.34, 0.56].map((cy, idx) => (
          <mesh key={`cr2_${idx}`} position={[0.08, cy, 0.04]} rotation={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.62, 0.2, 0.46]} />
            <meshStandardMaterial map={plasticTex} color="#c93b2e" roughness={0.72} />
          </mesh>
        ))}
        {/* Thùng carton rỗng xếp bên phải */}
        <mesh position={[0.72, 0.24, -0.04]} castShadow>
          <boxGeometry args={[0.52, 0.48, 0.48]} />
          <meshStandardMaterial map={cardTex} color="#9e7a56" roughness={0.88} />
        </mesh>
        <mesh position={[0.7, 0.62, -0.02]} rotation={[0, -0.14, 0]}>
          <boxGeometry args={[0.44, 0.3, 0.42]} />
          <meshStandardMaterial map={cardTex} color="#b08b64" roughness={0.88} />
        </mesh>
      </RigidBody>
    </group>
  );
}

/**
 * Nội thất tĩnh Siêu Thị Mini 24H:
 * Ô đèn LED panel sáng đều trên trần, 4 biển treo trần phân khu (THỰC PHẨM, ĐỒ UỐNG, NHU YẾU PHẨM, ĐÔNG LẠNH),
 * Kệ thuốc lá sau thu ngân, chồng giỏ xách siêu thị, góc quầy pha cà phê / tủ hấp bánh bao / lò vi sóng,
 * Phòng kho sau: kệ carton thứ 4, pallet hàng, xe đẩy tay kéo 4 bánh, xô cây lau nhà & Bàn màn hình giám sát CCTV 4 kênh.
 */
function MiniMartInteriorStaticProps() {
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);
  const cctvTex = useMemo(() => getCctvScreenTexture(), []);

  const signFood = useMemo(() => getHangingSignTexture('A1', 'THỰC PHẨM', '#eb6b1c'), []);
  const signNeed = useMemo(() => getHangingSignTexture('A2', 'NHU YẾU PHẨM', '#1554a6'), []);
  const signFrozen = useMemo(() => getHangingSignTexture('A3', 'ĐÔNG LẠNH', '#0f828c'), []);
  const signDrinks = useMemo(() => getHangingSignTexture('A4', 'ĐỒ UỐNG', '#1b8c5a'), []);

  const hangingSigns = [
    { pos: [-4.15, 2.74, 2.2] as [number, number, number], tex: signFood },
    { pos: [-1.85, 2.74, 2.2] as [number, number, number], tex: signNeed },
    { pos: [2.75, 2.74, 2.2] as [number, number, number], tex: signFrozen },
    { pos: [5.75, 2.74, 1.2] as [number, number, number], tex: signDrinks },
  ];

  return (
    <group>
      {/* HỆ Ô ĐÈN LED PANEL TRẦN & BIỂN TREO TRẦN PHÂN KHU (Ẩn sạch ở góc nhìn 3/4) */}
      <UpperCutawayGroup>
        {[-5.2, -1.7, 1.8, 5.3].map((lx) =>
          [5.2, 1.5, -1.8].map((lz) => (
            <group key={`led_${lx}_${lz}`} position={[lx, 3.13, lz]}>
              <mesh>
                <boxGeometry args={[1.45, 0.04, 0.58]} />
                <meshStandardMaterial color="#dfe6ed" roughness={0.7} />
              </mesh>
              <mesh position={[0, -0.023, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1.36, 0.5]} />
                <meshStandardMaterial
                  color="#fffcf5"
                  emissive="#ffefd1"
                  emissiveIntensity={1.2}
                  roughness={0.45}
                />
              </mesh>
            </group>
          ))
        )}

        {/* 4 Biển Treo Trần Phân Khu 2 Mặt sắc nét */}
        {hangingSigns.map((s, idx) => (
          <group key={idx} position={s.pos}>
            {[-0.65, 0.65].map((wx, wIdx) => (
              <mesh key={wIdx} position={[wx, 0.24, 0]}>
                <cylinderGeometry args={[0.006, 0.006, 0.44, 6]} />
                <meshStandardMaterial color="#7b858f" metalness={0.5} roughness={0.5} />
              </mesh>
            ))}
            <mesh>
              <boxGeometry args={[1.64, 0.4, 0.04]} />
              <meshStandardMaterial color="#1b2838" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0, 0.023]}>
              <planeGeometry args={[1.58, 0.36]} />
              <meshStandardMaterial map={s.tex} roughness={0.72} />
            </mesh>
            <mesh position={[0, 0, -0.023]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[1.58, 0.36]} />
              <meshStandardMaterial map={s.tex} roughness={0.72} />
            </mesh>
          </group>
        ))}
      </UpperCutawayGroup>

      {/* 1. KỆ TỦ THUỐC LÁ & ĐỒ NHỎ GẮN TƯỜNG TÂY PHÍA SAU LƯNG THU NGÂN */}
      <group position={[-7.76, 1.54, 5.15]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[1.95, 1.24, 0.22]} />
          <meshStandardMaterial color="#2a333d" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.54, 0.115]}>
          <boxGeometry args={[1.96, 0.14, 0.02]} />
          <meshStandardMaterial color="#1554a6" emissive="#103d78" emissiveIntensity={0.5} />
        </mesh>
        {[-0.36, -0.06, 0.24].map((ry, rIdx) => (
          <group key={rIdx} position={[0, ry, 0.04]}>
            <mesh position={[0, -0.08, 0]}>
              <boxGeometry args={[1.82, 0.025, 0.16]} />
              <meshStandardMaterial color="#aeb8c2" roughness={0.7} />
            </mesh>
            {[-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72].map((bx, bIdx) => (
              <mesh key={bIdx} position={[bx, 0.01, 0]}>
                <boxGeometry args={[0.17, 0.15, 0.09]} />
                <meshStandardMaterial
                  color={['#c93b2e', '#1f62a6', '#d69d29', '#2b825b', '#e3e8ed'][(rIdx + bIdx) % 5]}
                  roughness={0.76}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* 2. CHỒNG GIỎ XÁCH SIÊU THỊ (NHỰA ĐỎ / XANH) NGAY CẠNH CỬA CHÍNH */}
      <RigidBody type="fixed" position={[-2.05, 0, 7.05]} colliders={false}>
        <CuboidCollider args={[0.42, 0.36, 0.26]} position={[0, 0.36, 0]} />
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.82, 0.06, 0.46]} />
          <meshStandardMaterial map={metalTex} color="#58636e" metalness={0.5} roughness={0.5} />
        </mesh>
        {/* Cột giỏ xách đỏ & cột giỏ xách xanh */}
        {[0.12, 0.2, 0.28, 0.36, 0.44].map((by, idx) => (
          <mesh key={`bsk_r_${idx}`} position={[-0.2, by, 0]}>
            <boxGeometry args={[0.36, 0.12, 0.34]} />
            <meshStandardMaterial map={plasticTex} color="#d43d31" roughness={0.72} />
          </mesh>
        ))}
        {[0.12, 0.2, 0.28, 0.36].map((by, idx) => (
          <mesh key={`bsk_b_${idx}`} position={[0.2, by, 0]}>
            <boxGeometry args={[0.36, 0.12, 0.34]} />
            <meshStandardMaterial map={plasticTex} color="#1957a8" roughness={0.72} />
          </mesh>
        ))}
      </RigidBody>

      {/* 3. QUẦY ĐỒ ĂN NHANH & PHA CHẾ (Máy pha cà phê, Tủ kính hấp bánh bao nóng, Lò vi sóng) */}
      <RigidBody type="fixed" position={[5.15, 0, 6.95]} colliders={false}>
        <CuboidCollider args={[1.45, 0.48, 0.36]} position={[0, 0.48, 0]} />
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.86, 0.92, 0.68]} />
          <meshStandardMaterial color="#dce3ea" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.94, 0]} castShadow>
          <boxGeometry args={[2.92, 0.05, 0.72]} />
          <meshStandardMaterial color="#2c343d" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.78, -0.345]}>
          <boxGeometry args={[2.86, 0.1, 0.015]} />
          <meshStandardMaterial color="#eb6b1c" roughness={0.74} />
        </mesh>

        {/* Máy pha cà phê tự động (Bên trái quầy) */}
        <group position={[-0.92, 0.97, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.42, 0.48, 0.44]} />
            <meshStandardMaterial color="#23282e" roughness={0.65} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.3, -0.225]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.26, 0.14]} />
            <meshStandardMaterial color="#ffd280" emissive="#eb8c2d" emissiveIntensity={0.7} />
          </mesh>
        </group>

        {/* Tủ kính hấp bánh bao nóng 3 tầng phát sáng vàng ấm (Ở giữa quầy) */}
        <group position={[0.02, 0.97, 0]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.52, 0.08, 0.44]} />
            <meshStandardMaterial color="#c9432c" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <boxGeometry args={[0.52, 0.06, 0.44]} />
            <meshStandardMaterial color="#c9432c" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <boxGeometry args={[0.48, 0.36, 0.4]} />
            <meshStandardMaterial
              color="#ffe5b4"
              emissive="#ffb84d"
              emissiveIntensity={0.55}
              transparent
              opacity={0.38}
              roughness={0.2}
            />
          </mesh>
          {/* Các chiếc bánh bao trắng tròn bên trong tủ hấp */}
          {[-0.12, 0.12].map((bx) =>
            [0.16, 0.3].map((by) => (
              <mesh key={`bun_${bx}_${by}`} position={[bx, by, -0.04]}>
                <sphereGeometry args={[0.055, 8, 6]} />
                <meshStandardMaterial color="#faf6ed" roughness={0.85} />
              </mesh>
            ))
          )}
        </group>

        {/* Lò vi sóng hâm cơm hộp (Bên phải quầy) */}
        <group position={[0.92, 0.97, 0]}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.54, 0.32, 0.4]} />
            <meshStandardMaterial color="#e8edf2" roughness={0.7} />
          </mesh>
          <mesh position={[0.06, 0.16, -0.204]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.32, 0.22]} />
            <meshStandardMaterial color="#1d242b" roughness={0.35} />
          </mesh>
          <mesh position={[-0.18, 0.22, -0.204]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.09, 0.05]} />
            <meshStandardMaterial color="#6ef2b1" emissive="#2bd984" emissiveIntensity={0.8} />
          </mesh>
        </group>
      </RigidBody>

      {/* --- 4. PHÒNG KHO & NHẬP HÀNG PHÍA SAU (Z ∈ [-8.0, -3.8]) --- */}
      {/* Kệ kho sắt thứ 4 chất đầy thùng carton nguyên kiện + Pallet hàng co màng */}
      <RigidBody type="fixed" position={[-2.1, 0, -5.25]} colliders={false}>
        <CuboidCollider args={[0.85, 0.85, 0.38]} position={[0, 0.85, 0]} />
        {/* Khung kệ sắt thứ 4 */}
        {[
          [-0.8, -0.24],
          [0.8, -0.24],
          [-0.8, 0.24],
          [0.8, 0.24],
        ].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 0.88, pz]}>
            <boxGeometry args={[0.055, 1.76, 0.055]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.75} metalness={0.35} />
          </mesh>
        ))}
        {[0.34, 0.92, 1.5].map((ty, idx) => (
          <group key={idx}>
            <mesh position={[0, ty, 0]}>
              <boxGeometry args={[1.66, 0.038, 0.54]} />
              <meshStandardMaterial map={metalTex} color="#636c75" roughness={0.8} />
            </mesh>
            {[-0.48, 0.05, 0.52].map((cx, cIdx) => (
              <mesh key={cIdx} position={[cx, ty + 0.19, 0]} castShadow>
                <boxGeometry args={[0.42, 0.32, 0.38]} />
                <meshStandardMaterial
                  map={cardTex}
                  color={(idx + cIdx) % 2 === 0 ? '#a17b55' : '#8d6a47'}
                  roughness={0.88}
                />
              </mesh>
            ))}
          </group>
        ))}
      </RigidBody>

      {/* Pallet Hàng Nước Đóng Thùng + Xe Đẩy Hàng Tay Kéo 4 Bánh (Platform Hand Truck) */}
      <RigidBody type="fixed" position={[2.8, 0, -5.15]} colliders={false}>
        <CuboidCollider args={[1.15, 0.45, 0.55]} position={[0, 0.45, 0]} />
        {/* Pallet gỗ chất thùng hàng */}
        <group position={[-0.48, 0, 0]}>
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <boxGeometry args={[1.1, 0.1, 0.92]} />
            <meshStandardMaterial map={woodTex} color="#73573d" roughness={0.9} />
          </mesh>
          <mesh position={[-0.24, 0.3, 0]} castShadow>
            <boxGeometry args={[0.48, 0.4, 0.76]} />
            <meshStandardMaterial map={cardTex} color="#9e7954" roughness={0.88} />
          </mesh>
          <mesh position={[0.26, 0.26, 0]} castShadow>
            <boxGeometry args={[0.44, 0.32, 0.72]} />
            <meshStandardMaterial map={plasticTex} color="#3b78a8" roughness={0.72} />
          </mesh>
        </group>

        {/* Xe đẩy hàng sàn nhựa xanh tay kéo thép */}
        <group position={[0.65, 0, 0.06]} rotation={[0, -0.22, 0]}>
          <mesh position={[0, 0.15, 0]} castShadow>
            <boxGeometry args={[0.62, 0.06, 0.94]} />
            <meshStandardMaterial map={plasticTex} color="#1957a8" roughness={0.74} />
          </mesh>
          {/* Khung tay đẩy chữ U phía sau */}
          {[-0.26, 0.26].map((hx, idx) => (
            <mesh key={idx} position={[hx, 0.52, -0.42]}>
              <cylinderGeometry args={[0.02, 0.02, 0.72, 8]} />
              <meshStandardMaterial map={metalTex} color="#aeb7c0" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 0.87, -0.42]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.54, 8]} />
            <meshStandardMaterial map={metalTex} color="#aeb7c0" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* 4 Bánh xe cao su */}
          {[
            [-0.22, -0.36],
            [0.22, -0.36],
            [-0.22, 0.36],
            [0.22, 0.36],
          ].map(([wx, wz], idx) => (
            <mesh key={idx} position={[wx, 0.06, wz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, 0.04, 10]} />
              <meshStandardMaterial color="#25292e" roughness={0.85} />
            </mesh>
          ))}
        </group>
      </RigidBody>

      {/* Xô Vắt Cây Lau Nhà Màu Vàng Cảnh Báo (Góc Đông-Bắc kho sau) */}
      <RigidBody type="fixed" position={[7.25, 0, -4.45]} colliders={false}>
        <CuboidCollider args={[0.28, 0.5, 0.28]} position={[0, 0.5, 0]} />
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.42, 0.34, 0.34]} />
          <meshStandardMaterial map={plasticTex} color="#e6b822" roughness={0.74} />
        </mesh>
        <mesh position={[0.08, 0.42, 0]}>
          <boxGeometry args={[0.22, 0.18, 0.28]} />
          <meshStandardMaterial map={plasticTex} color="#d1a315" roughness={0.74} />
        </mesh>
        {/* Cán cây lau nhà dựa góc tường */}
        <mesh position={[0.12, 0.72, -0.06]} rotation={[0.08, 0, -0.14]}>
          <cylinderGeometry args={[0.015, 0.015, 1.32, 8]} />
          <meshStandardMaterial map={metalTex} color="#8c96a0" roughness={0.5} />
        </mesh>
      </RigidBody>

      {/* Bàn Giám Sát Trưởng Ca Đặt Màn Hình CCTV 4 Kênh & Đầu Ghi DVR (Góc Đông-Bắc kho sau) */}
      <RigidBody type="fixed" position={[5.35, 0, -6.85]} colliders={false}>
        <CuboidCollider args={[1.05, 0.42, 0.46]} position={[0, 0.42, 0]} />
        <mesh position={[0, 0.79, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.05, 0.06, 0.9]} />
          <meshStandardMaterial map={woodTex} color="#5e4a3a" roughness={0.86} />
        </mesh>
        {[
          [-0.92, -0.36],
          [0.92, -0.36],
          [-0.92, 0.36],
          [0.92, 0.36],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.38, lz]}>
            <boxGeometry args={[0.07, 0.76, 0.07]} />
            <meshStandardMaterial map={metalTex} color="#343b42" roughness={0.78} />
          </mesh>
        ))}

        {/* Màn Hình Giám Sát An Ninh CCTV Chia 4 Ô Phát Sáng + Đầu Ghi DVR Đen */}
        <group position={[0.32, 0.82, -0.16]} rotation={[0, -0.14, 0]}>
          {/* Đầu ghi hình DVR đặt dưới chân màn hình */}
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.44, 0.08, 0.32]} />
            <meshStandardMaterial color="#1f242b" roughness={0.7} />
          </mesh>
          <mesh position={[-0.16, 0.04, 0.162]}>
            <boxGeometry args={[0.04, 0.015, 0.01]} />
            <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={1.6} />
          </mesh>
          {/* Màn hình CCTV 21 inch */}
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.56, 0.36, 0.04]} />
            <meshStandardMaterial color="#252c34" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.28, 0.023]}>
            <planeGeometry args={[0.51, 0.31]} />
            <meshStandardMaterial
              map={cctvTex}
              emissiveMap={cctvTex}
              emissive="#b5f5e0"
              emissiveIntensity={0.95}
              roughness={0.45}
            />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
}

/**
 * Prefab #4: SIÊU THỊ MINI 24H - BÁCH HÓA TỔNG HỢP (16m x 16m = 256m²)
 * Mặt tiền vách kính cường lực lớn, cửa kính trượt đôi, 5 dãy kệ đôi Gondola song song (10 module + 5 kệ đầu dãy End-cap),
 * tường 5 tủ mát đồ uống liền kề, tủ đông kem nắp trượt, quầy thu ngân chữ L 2 máy POS, góc cà phê/bánh bao & kho CCTV sau.
 */
export function MiniMartScene() {
  const interactablesRef = useRef<THREE.Group>(null);
  const officeLampOn = useSceneLootStore((s) => Boolean(s.fixtures.mm_office_lamp));
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);

  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const checkerFloorTex = useMemo(() => getCustomFloorTexture('minimart_checker', 14, 14), []);

  const promo1 = useMemo(
    () =>
      getPosterOrDecalTexture(
        'mm_promo_1',
        'SIÊU KHUYẾN MÃI',
        'GIẢM GIÁ 50%',
        'THỰC PHẨM & ĐỒ HỘP',
        '#fff9ed',
        '#eb6b1c',
        '-50%'
      ),
    []
  );
  const promo2 = useMemo(
    () =>
      getPosterOrDecalTexture(
        'mm_promo_2',
        'GIẢI KHÁT MÁT LẠNH',
        'MUA 2 TẶNG 1',
        'NƯỚC KHOÁNG & SODA',
        '#eef7ff',
        '#1554a6',
        '2+1'
      ),
    []
  );
  const promo3 = useMemo(
    () =>
      getPosterOrDecalTexture(
        'mm_promo_3',
        'BỮA SÁNG TIỆN LỢI',
        'CÀ PHÊ & BÁNH BAO',
        'PHỤC VỤ NÓNG 24/7',
        '#fff5f0',
        '#c93b2e',
        'HOT'
      ),
    []
  );
  const promo4 = useMemo(
    () =>
      getPosterOrDecalTexture(
        'mm_promo_4',
        'TIỆN ÍCH KHU PHỐ',
        'MỞ CỬA 24/24',
        'NHU YẾU PHẨM ĐẦY ĐỦ',
        '#f0fbf6',
        '#1b8c5a',
        '24H'
      ),
    []
  );

  useEffect(() => {
    playerRuntime.interactablesRoot = interactablesRef.current;
    return () => {
      playerRuntime.interactablesRoot = null;
    };
  }, []);

  const endCapBadges = ['-30%', '2+1', 'HOT', 'SALE', '24H'];
  const endCapColors = ['#eb6b1c', '#1554a6', '#c93b2e', '#1b8c5a', '#eb6b1c'];

  return (
    <Physics gravity={[0, -14.5, 0]}>
      <PrefabYardAndLighting
        yardSize={[36, 36]}
        yardCenterZ={0.5}
        indoorSize={[16, 16]}
        indoorColor="#eceae4"
        customIndoorTexture={checkerFloorTex}
        indoorRoughness={0.68}
        mainTubePos={[0, 3.06, 1.5]}
        nightTubeColor="#ffe0a8"
        nightTubeIntensity={31}
        auxNightLights={AUX_NIGHT_LIGHTS}
      />
      <StaticChunk>
        <MiniMartExteriorProps />
      </StaticChunk>
      <PlayerController spawnPosition={[-0.5, 0.5, 11.8]} />

      {/* KẾT CẤU TƯỜNG 16m x 16m + VÁCH KÍNH CƯỜNG LỰC MẶT TIỀN LỚN + TRẦN CUTAWAY */}
      <group>
        <ModularWall position={[-8.0, 1.6, 0]} size={[0.24, 3.2, 16.2]} color="#7e858c" />
        <ModularWall position={[8.0, 1.6, 0]} size={[0.24, 3.2, 16.2]} color="#7e858c" />

        {/* Tường Hậu Nhập Hàng (Z = -8.0): Chừa Cửa Sắt Xích (X = -2.65) + Cửa Cuốn Nhập Hàng (X = -0.35) */}
        <ModularWall position={[-5.6, 1.6, -8.0]} size={[4.8, 3.2, 0.24]} color="#6d737a" />
        <ModularWall position={[-1.84, 1.6, -8.0]} size={[0.56, 3.2, 0.24]} color="#6d737a" />
        <ModularWall position={[4.42, 1.6, -8.0]} size={[7.16, 3.2, 0.24]} color="#6d737a" />
        <ModularWall position={[-2.66, 2.7, -8.0]} size={[1.12, 1.0, 0.24]} color="#6d737a" />
        <ModularWall position={[-0.35, 2.86, -8.0]} size={[2.44, 0.68, 0.24]} color="#61676e" />

        {/* Tường ngăn Phòng Kho & Nhập Hàng Phía Sau (Z = -3.8, tự hạ thấp ở góc 3/4) chừa Cửa Đôi Bật Mở X ∈ [0.3, 2.1] */}
        <ModularWall
          position={[-3.85, 1.6, -3.8]}
          size={[8.3, 3.2, 0.2]}
          color="#85898e"
          cutawayInLowAngle
        />
        <ModularWall
          position={[5.05, 1.6, -3.8]}
          size={[5.9, 3.2, 0.2]}
          color="#85898e"
          cutawayInLowAngle
        />
        <ModularWall
          position={[1.2, 2.72, -3.8]}
          size={[1.88, 0.96, 0.2]}
          color="#85898e"
          cutawayInLowAngle
        />

        {/* Mặt Tiền Vách Kính Cường Lực Dài (Z = +7.72, tự hạ thấp ở góc 3/4) */}
        <ModularWall
          position={[-7.55, 1.6, 7.75]}
          size={[0.9, 3.2, 0.24]}
          color="#dfe5ec"
          cutawayInLowAngle
        />
        <ModularWall
          position={[7.55, 1.6, 7.75]}
          size={[0.9, 3.2, 0.24]}
          color="#dfe5ec"
          cutawayInLowAngle
        />
        <ModularWall
          position={[0, 2.84, 7.72]}
          size={[14.2, 0.72, 0.18]}
          color="#164b8f"
          cutawayInLowAngle
        />

        {/* 2 Dải Vách Kính Cường Lực Lớn Nhìn Xuyên Thấu Toàn Bộ Dãy Kệ (Trái & Phải Cửa Trượt Đôi) */}
        {[
          { x: -4.35, w: 5.5, posters: [{ px: -5.8, tex: promo1 }, { px: -3.2, tex: promo2 }] },
          { x: 3.85, w: 6.5, posters: [{ px: 2.3, tex: promo3 }, { px: 5.4, tex: promo4 }] },
        ].map((win, idx) => (
          <group key={idx}>
            <RigidBody type="fixed" position={[win.x, 1.25, 7.72]} colliders={false}>
              <CuboidCollider args={[win.w / 2, 1.25, 0.07]} />
            </RigidBody>
            {/* Chân bệ nhôm xanh thấp 0.36m giữ nguyên ở cả 2 góc nhìn */}
            <ModularWall
              position={[win.x, 0.18, 7.72]}
              size={[win.w, 0.36, 0.14]}
              color="#1b3f70"
              withCollider={false}
            />
            {/* Kính lớn trong suốt + Đố nhôm + 4 Poster khuyến mãi Canvas (ẩn gọn khi cutaway 3/4) */}
            <UpperCutawayGroup>
              <mesh position={[win.x, 1.42, 7.72]}>
                <boxGeometry args={[win.w - 0.04, 2.12, 0.04]} />
                <meshStandardMaterial color="#b2d9eb" transparent opacity={0.22} roughness={0.16} />
              </mesh>
              {[-win.w * 0.25, win.w * 0.25].map((mx, mIdx) => (
                <mesh key={mIdx} position={[win.x + mx, 1.42, 7.72]}>
                  <boxGeometry args={[0.05, 2.14, 0.07]} />
                  <meshStandardMaterial map={metalTex} color="#2c3642" roughness={0.65} metalness={0.45} />
                </mesh>
              ))}
              {win.posters.map((p, pIdx) => (
                <mesh key={pIdx} position={[p.px, 1.54, 7.75]}>
                  <planeGeometry args={[0.78, 1.15]} />
                  <meshStandardMaterial map={p.tex} roughness={0.78} />
                </mesh>
              ))}
            </UpperCutawayGroup>
          </group>
        ))}

        <StaticChunk>
          <MiniMartInteriorStaticProps />
        </StaticChunk>
        <ModularCeiling position={[0, 3.22, 0]} size={[16.24, 16.24]} />
      </group>

      {/* TOÀN BỘ VẬT THỂ & CONTAINER TƯƠNG TÁC */}
      <group ref={interactablesRef}>
        {/* Cửa Cuốn Mặt Tiền + Cửa Kính Trượt Đôi Ở Giữa */}
        <RollerShutter
          fixtureId="mm_front_shutter"
          position={[-0.5, 0, 7.98]}
          width={3.6}
          height={2.55}
        />
        <SlidingGlassDoubleDoor
          fixtureId="mm_front_sliding_door"
          label="Cửa Kính Trượt Đôi Siêu Thị 24H"
          position={[-0.5, 0, 7.72]}
          width={2.2}
          height={2.38}
        />

        {/* Cửa Sắt Hậu Khóa Dây Xích + Cửa Cuốn Nhập Hàng Phía Sau (-Z) */}
        <HingedRoomDoor
          fixtureId="mm_loading_door"
          label="Cửa Sắt Hậu Nhập Hàng"
          position={[-2.66, 0, -8.0]}
          width={1.04}
          color="#46525e"
          lockedMessage="Cửa sắt phụ ra hẻm nhập hàng đang bị quấn dây xích thép và bấm khóa từ đêm phong tỏa."
        />
        <RollerShutter
          fixtureId="mm_rear_shutter"
          position={[-0.35, 0, -8.06]}
          width={2.4}
          height={2.55}
          switchOffsetZ={0.08}
        />

        {/* Cửa Đôi Bật Mở Ngăn Cách Khu Bán Hàng & Phòng Kho Phía Sau */}
        <HingedRoomDoor
          fixtureId="mm_warehouse_door_l"
          label="Cửa Đôi Kho Hàng (Cánh Trái)"
          position={[0.75, 0, -3.8]}
          width={0.88}
          color="#4d6278"
          swingSign={-1}
        />
        <HingedRoomDoor
          fixtureId="mm_warehouse_door_r"
          label="Cửa Đôi Kho Hàng (Cánh Phải)"
          position={[1.65, 0, -3.8]}
          rotationY={Math.PI}
          width={0.88}
          color="#4d6278"
          swingSign={1}
        />

        {/* 5 DÃY KỆ ĐÔI GONDOLA SONG SONG (Mỗi dãy gồm 2 Module nối tiếp + 1 Kệ đầu dãy End-Cap khuyến mãi) */}
        {MINIMART_CONTAINERS.gondolaRows.map((row, idx) => (
          <group key={row.xPos}>
            <RetailShelfUnit
              position={row.modAPos}
              rotationY={Math.PI / 2}
              slots={row.modASlots}
              doubleSided
              topDecorKind="minimart"
              accentStripHex={idx % 2 === 0 ? '#1554a6' : '#eb6b1c'}
            />
            <RetailShelfUnit
              position={row.modBPos}
              rotationY={Math.PI / 2}
              slots={row.modBSlots}
              doubleSided
              topDecorKind="minimart"
              accentStripHex={idx % 2 === 0 ? '#1554a6' : '#eb6b1c'}
            />
            <GondolaEndCapUnit
              position={row.endCapPos}
              rotationY={0}
              slots={row.endCapSlots}
              promoBadge={endCapBadges[idx]}
              accentHex={endCapColors[idx]}
            />
          </group>
        ))}

        {/* TƯỜNG 5 TỦ MÁT ĐỒ UỐNG CỬA KÍNH LIỀN KỀ CHẠY DỌC TƯỜNG ĐÔNG (Chỉ bật 1 PointLight giữa để giữ 60fps!) */}
        <GlassDoorFridge
          position={MINIMART_CONTAINERS.coolerA.position}
          rotationY={MINIMART_CONTAINERS.coolerA.rotationY}
          slots={MINIMART_CONTAINERS.coolerA.slots}
          fixtureId="mm_cooler_a"
          withPointLight={false}
          headerColor="#1655a6"
        />
        <GlassDoorFridge
          position={MINIMART_CONTAINERS.coolerB.position}
          rotationY={MINIMART_CONTAINERS.coolerB.rotationY}
          slots={MINIMART_CONTAINERS.coolerB.slots}
          fixtureId="mm_cooler_b"
          withPointLight={false}
          headerColor="#1655a6"
        />
        <GlassDoorFridge
          position={MINIMART_CONTAINERS.coolerC.position}
          rotationY={MINIMART_CONTAINERS.coolerC.rotationY}
          slots={MINIMART_CONTAINERS.coolerC.slots}
          fixtureId="mm_cooler_c"
          withPointLight={true}
          headerColor="#1655a6"
        />
        <GlassDoorFridge
          position={MINIMART_CONTAINERS.coolerD.position}
          rotationY={MINIMART_CONTAINERS.coolerD.rotationY}
          slots={MINIMART_CONTAINERS.coolerD.slots}
          fixtureId="mm_cooler_d"
          withPointLight={false}
          headerColor="#1655a6"
        />
        <GlassDoorFridge
          position={MINIMART_CONTAINERS.coolerE.position}
          rotationY={MINIMART_CONTAINERS.coolerE.rotationY}
          slots={MINIMART_CONTAINERS.coolerE.slots}
          fixtureId="mm_cooler_e"
          withPointLight={false}
          headerColor="#1655a6"
        />

        {/* TỦ ĐÔNG NẰM (TỦ KEM NẮP KÍNH TRƯỢT) ĐẶT GẦN KHU THU NGÂN */}
        <ChestFreezerUnit
          position={MINIMART_CONTAINERS.chestFreezer.position}
          rotationY={MINIMART_CONTAINERS.chestFreezer.rotationY}
          slots={MINIMART_CONTAINERS.chestFreezer.slots}
          fixtureId="mm_chest_freezer"
        />

        {/* QUẦY THU NGÂN CHỮ L 2 MÁY POS + KỆ KẸO TRƯỚC QUẦY */}
        <MiniMartCheckoutCounter
          position={MINIMART_CONTAINERS.checkoutCounter.position}
          drawerSlots={MINIMART_CONTAINERS.checkoutCounter.drawerSlots}
          underCounterSlots={MINIMART_CONTAINERS.checkoutCounter.underSlots}
          fixtureId="mm_cashier_drawer"
        />

        {/* 3 KỆ SẮT KHO NHẬP HÀNG CÓ LOOT + MANH MỐI NHẬT KÝ CCTV TRÊN BÀN TRƯỞNG CA */}
        <RetailShelfUnit
          position={MINIMART_CONTAINERS.warehouseRackA.position}
          slots={MINIMART_CONTAINERS.warehouseRackA.slots}
          ironStyle
          topDecorKind="warehouse"
        />
        <RetailShelfUnit
          position={MINIMART_CONTAINERS.warehouseRackB.position}
          slots={MINIMART_CONTAINERS.warehouseRackB.slots}
          ironStyle
          topDecorKind="warehouse"
        />
        <RetailShelfUnit
          position={MINIMART_CONTAINERS.warehouseRackC.position}
          rotationY={MINIMART_CONTAINERS.warehouseRackC.rotationY}
          slots={MINIMART_CONTAINERS.warehouseRackC.slots}
          ironStyle
          topDecorKind="warehouse"
        />
        <SlotLootNode slot={MINIMART_CONTAINERS.supervisorDeskSlot} />

        {/* Đèn bàn giám sát CCTV kho sau */}
        <group
          position={[6.08, 0.82, -6.92]}
          userData={{
            interactTarget: {
              id: 'mm_office_lamp',
              label: 'Đèn Bàn Giám Sát CCTV',
              actionHint: `Nhấn [E] để ${officeLampOn ? 'tắt' : 'bật'} Đèn Bàn Giám Sát`,
              kind: 'toggle_fixture',
              payload: { fixtureId: 'mm_office_lamp' },
            },
          }}
        >
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.02, 0.025, 0.4, 8]} />
            <meshStandardMaterial
              map={metalTex}
              color="#2b4c78"
              emissive={hoveredId === 'mm_office_lamp' ? '#5c4626' : '#000000'}
              emissiveIntensity={hoveredId === 'mm_office_lamp' ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[-0.05, 0.41, 0]} rotation={[0, 0, 0.35]}>
            <coneGeometry args={[0.13, 0.15, 10]} />
            <meshStandardMaterial
              color="#1b487a"
              emissive={officeLampOn ? '#ffd588' : '#000000'}
              emissiveIntensity={officeLampOn ? 0.65 : 0}
            />
          </mesh>
          {officeLampOn && (
            <pointLight position={[-0.12, 0.38, 0.1]} color="#ffd588" intensity={4.8} distance={5.5} />
          )}
        </group>

        <DroppedLootBodies />
      </group>
    </Physics>
  );
}
