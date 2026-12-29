import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerController } from '../../../engine/PlayerController';
import { playerRuntime } from '../../../engine/interactionRegistry';
import { StaticChunk } from '../../../engine/WorldChunkManager';
import { PHARMACY_CONTAINERS } from '../../../engine/buildingManifests';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import {
  getCustomFloorTexture,
  getPharmacyBannerTexture,
  getPharmacyCrossTexture,
  getPharmacyDoorDecalTexture,
  getPosterOrDecalTexture,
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
import { GlassDoorFridge, RetailShelfUnit } from '../modular/GroceryContainers';
import { DroppedLootBodies } from '../modular/CatalogItemMesh';
import { PrefabYardAndLighting } from '../modular/PrefabYardAndLighting';
import { MedicineDrawerCabinet, PharmacyGlassCounter } from '../modular/SpecialtyCounters';

const AUX_NIGHT_LIGHTS = [
  { position: [-0.8, 3.0, 7.2] as [number, number, number], color: '#bef5df', intensity: 4.2, distance: 8.5 },
  { position: [0.6, 2.75, -4.2] as [number, number, number], color: '#dff7f0', intensity: 2.6, distance: 6.5 },
];

/**
 * Ngoại thất đặc trưng Hiệu Thuốc GPP:
 * Mặt tiền Trắng - Xanh lá y tế, biển ngang lớn Canvas, hộp đèn Chữ Thập Xanh phát sáng vuông góc,
 * mái hiên y tế, bậc thềm gạch sáng, cục nóng điều hòa & chậu cây xanh vỉa hè.
 */
function PharmacyExteriorProps() {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const isNight = lightingMode === 'night_neon';

  const bannerTex = useMemo(() => getPharmacyBannerTexture(), []);
  const crossTex = useMemo(() => getPharmacyCrossTexture(), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);

  const signGlow = isNight ? 1.15 : 0.45;
  const crossGlow = isNight ? 1.65 : 0.85;

  return (
    <group>
      {/* NHÓM TRÊN CAO (Ẩn sạch sẽ khi bấm [V] sang góc nhìn 3/4) */}
      <UpperCutawayGroup>
        {/* Dải diềm mái xanh lá y tế chạy ngang mặt tiền + Mái hiên nhô nhẹ */}
        <mesh position={[0, 3.24, 6.08]} castShadow>
          <boxGeometry args={[10.64, 0.36, 0.42]} />
          <meshStandardMaterial color="#137d59" roughness={0.74} />
        </mesh>
        <mesh position={[0, 2.64, 6.42]} castShadow>
          <boxGeometry args={[10.5, 0.1, 0.92]} />
          <meshStandardMaterial color="#f0faf6" roughness={0.78} />
        </mesh>
        <mesh position={[0, 2.6, 6.89]}>
          <boxGeometry args={[10.52, 0.14, 0.05]} />
          <meshStandardMaterial color="#158761" roughness={0.72} />
        </mesh>

        {/* Biển hiệu ngang lớn: NHÀ THUỐC BẠCH DƯƠNG - ĐẠT CHUẨN GPP */}
        <group position={[0, 3.62, 6.38]} rotation={[0.08, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[9.6, 1.22, 0.2]} />
            <meshStandardMaterial map={metalTex} color="#0f6347" roughness={0.7} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0, 0.106]}>
            <planeGeometry args={[9.36, 1.04]} />
            <meshStandardMaterial
              map={bannerTex}
              emissiveMap={bannerTex}
              emissive="#d6fff0"
              emissiveIntensity={signGlow}
              roughness={0.62}
            />
          </mesh>
        </group>

        {/* Hộp Đèn Chữ Thập Y Tế Xanh Phát Sáng Vuông Góc Mặt Tiền */}
        <group position={[-5.48, 2.52, 6.45]}>
          <mesh position={[0.28, 0.12, -0.18]}>
            <boxGeometry args={[0.56, 0.07, 0.07]} />
            <meshStandardMaterial map={metalTex} color="#2c3834" roughness={0.7} metalness={0.45} />
          </mesh>
          <mesh position={[0.28, -0.12, -0.18]}>
            <boxGeometry args={[0.56, 0.07, 0.07]} />
            <meshStandardMaterial map={metalTex} color="#2c3834" roughness={0.7} metalness={0.45} />
          </mesh>
          {/* Thân chữ thập 3D + Mặt phát sáng 2 bên */}
          <mesh>
            <boxGeometry args={[0.16, 0.86, 0.3]} />
            <meshStandardMaterial color="#138a62" emissive="#19c48b" emissiveIntensity={0.7} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.16, 0.3, 0.86]} />
            <meshStandardMaterial color="#138a62" emissive="#19c48b" emissiveIntensity={0.7} />
          </mesh>
          {[-0.086, 0.086].map((ox, idx) => (
            <mesh
              key={idx}
              position={[ox, 0, 0]}
              rotation={[0, idx === 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
            >
              <planeGeometry args={[0.82, 0.82]} />
              <meshStandardMaterial
                map={crossTex}
                emissiveMap={crossTex}
                emissive="#5effc8"
                emissiveIntensity={crossGlow}
                roughness={0.55}
              />
            </mesh>
          ))}
        </group>
      </UpperCutawayGroup>

      {/* Bậc thềm gạch men trắng viền xanh trước cửa (cao 3.6cm mượt mà không cản bước chân) */}
      <mesh position={[-2.2, 0.018, 6.45]} receiveShadow>
        <boxGeometry args={[3.9, 0.036, 1.05]} />
        <meshStandardMaterial color="#dcebe5" roughness={0.78} />
      </mesh>
      <mesh position={[-2.2, 0.02, 6.96]}>
        <boxGeometry args={[3.92, 0.038, 0.08]} />
        <meshStandardMaterial color="#17825e" roughness={0.75} />
      </mesh>

      {/* Cục nóng điều hòa gắn mặt ngoài tường phải + ống bảo ôn */}
      <RigidBody type="fixed" position={[4.15, 0.58, 6.26]} colliders={false}>
        <CuboidCollider args={[0.46, 0.56, 0.24]} />
        <mesh castShadow>
          <boxGeometry args={[0.86, 0.62, 0.34]} />
          <meshStandardMaterial map={plasticTex} color="#dce3e0" roughness={0.78} />
        </mesh>
        {/* Lồng quạt tròn cục nóng */}
        <mesh position={[-0.14, 0, 0.175]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.21, 0.21, 0.02, 16]} />
          <meshStandardMaterial map={metalTex} color="#2e3634" roughness={0.7} />
        </mesh>
        <mesh position={[0.26, 0.12, 0.175]}>
          <boxGeometry args={[0.16, 0.08, 0.015]} />
          <meshStandardMaterial color="#15825e" roughness={0.75} />
        </mesh>
        {/* Chân giá đỡ sắt */}
        {[-0.34, 0.34].map((bx, idx) => (
          <mesh key={idx} position={[bx, -0.36, -0.02]}>
            <boxGeometry args={[0.05, 0.14, 0.36]} />
            <meshStandardMaterial map={metalTex} color="#454f4c" roughness={0.75} />
          </mesh>
        ))}
      </RigidBody>

      {/* 2 Chậu cây xanh cảnh đặt hai bên vỉa hè mặt tiền */}
      {[
        [-4.55, 6.52],
        [0.15, 6.52],
      ].map(([px, pz], idx) => (
        <RigidBody key={idx} type="fixed" position={[px, 0, pz]} colliders={false}>
          <CuboidCollider args={[0.26, 0.45, 0.26]} position={[0, 0.45, 0]} />
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.18, 0.44, 12]} />
            <meshStandardMaterial color="#e8f2ee" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <cylinderGeometry args={[0.25, 0.24, 0.06, 12]} />
            <meshStandardMaterial color="#17825e" roughness={0.76} />
          </mesh>
          {/* Tán lá cây xanh mát */}
          <mesh position={[0, 0.64, 0]} castShadow>
            <sphereGeometry args={[0.28, 10, 8]} />
            <meshStandardMaterial color="#2d7d53" roughness={0.86} />
          </mesh>
          <mesh position={[0.08, 0.84, -0.04]}>
            <sphereGeometry args={[0.2, 10, 8]} />
            <meshStandardMaterial color="#389463" roughness={0.86} />
          </mesh>
        </RigidBody>
      ))}
    </group>
  );
}

/**
 * Nội thất tĩnh Hiệu Thuốc:
 * Khu chờ khách (băng ghế 3 chỗ, bàn máy đo huyết áp + cân sức khỏe, thùng rác y tế nắp đạp, kệ tờ rơi/rửa tay),
 * 3 áp phích y tế dán tường, dàn đèn LED trắng lạnh trên trần, tủ sắt thuốc khóa kín & thùng rác phân loại kho sau.
 */
function PharmacyInteriorStaticProps() {
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);

  const posterA = useMemo(
    () =>
      getPosterOrDecalTexture(
        'ph_poster_1',
        'BỘ Y TẾ KHUYẾN CÁO',
        'PHÒNG DỊCH HÔ HẤP',
        'ĐEO KHẨU TRANG & KHỬ KHUẨN',
        '#f2fbf8',
        '#14825e',
        '5K'
      ),
    []
  );
  const posterB = useMemo(
    () =>
      getPosterOrDecalTexture(
        'ph_poster_2',
        'TIÊU CHUẨN GPP',
        'RỬA TAY 6 BƯỚC',
        'BẢO VỆ SỨC KHỎE CỘNG ĐỒNG',
        '#eef7fc',
        '#1d6fa3',
        '+'
      ),
    []
  );
  const posterC = useMemo(
    () =>
      getPosterOrDecalTexture(
        'ph_poster_3',
        'TƯ VẤN DƯỢC SĨ',
        'THUỐC KÊ ĐƠN',
        'KHÔNG TỰ Ý DÙNG KHÁNG SINH',
        '#fff9f0',
        '#c96428',
        'Rx'
      ),
    []
  );

  return (
    <group>
      {/* Dàn Máng Đèn LED Phòng Khám Trắng Lạnh Trên Trần (ẩn khi cutaway 3/4) */}
      <UpperCutawayGroup>
        {[
          [-2.2, 3.12, 2.8],
          [2.2, 3.12, 2.8],
          [-2.2, 3.12, -0.4],
          [2.2, 3.12, -0.4],
          [0, 3.12, -4.3],
        ].map(([lx, ly, lz], idx) => (
          <group key={idx} position={[lx, ly, lz]}>
            <mesh>
              <boxGeometry args={[1.65, 0.045, 0.34]} />
              <meshStandardMaterial color="#dce8e4" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.026, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.54, 0.26]} />
              <meshStandardMaterial
                color="#f0fffb"
                emissive="#cbf7ea"
                emissiveIntensity={1.25}
                roughness={0.4}
              />
            </mesh>
          </group>
        ))}
      </UpperCutawayGroup>

      {/* 3 Áp phích Y Tế dán tường trong khu bán thuốc (0 collider) */}
      <mesh position={[5.06, 1.72, 3.85]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.72, 1.05]} />
        <meshStandardMaterial map={posterA} roughness={0.82} />
      </mesh>
      <mesh position={[5.06, 1.72, 0.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.72, 1.05]} />
        <meshStandardMaterial map={posterB} roughness={0.82} />
      </mesh>
      <mesh position={[-2.95, 1.72, -2.48]}>
        <planeGeometry args={[0.72, 1.05]} />
        <meshStandardMaterial map={posterC} roughness={0.82} />
      </mesh>

      {/* 1. BĂNG GHẾ CHỜ KHÁCH 3 CHỖ (Góc Đông-Nam khu chờ, quay mặt về quầy thuốc -Z) */}
      <RigidBody type="fixed" position={[2.1, 0, 5.1]} colliders={false}>
        <CuboidCollider args={[0.92, 0.42, 0.3]} position={[0, 0.42, 0]} />
        {/* Thanh dầm thép ngang & 2 chân chữ T */}
        <mesh position={[0, 0.38, 0]}>
          <boxGeometry args={[1.76, 0.06, 0.08]} />
          <meshStandardMaterial map={metalTex} color="#8c999e" metalness={0.55} roughness={0.45} />
        </mesh>
        {[-0.72, 0.72].map((lx, idx) => (
          <group key={idx} position={[lx, 0, 0]}>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[0.06, 0.38, 0.06]} />
              <meshStandardMaterial map={metalTex} color="#6f7b80" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.025, 0]}>
              <boxGeometry args={[0.1, 0.05, 0.52]} />
              <meshStandardMaterial map={metalTex} color="#4d575c" metalness={0.5} roughness={0.55} />
            </mesh>
          </group>
        ))}
        {/* 3 Ghế nhựa y tế xanh ngọc có tựa lưng */}
        {[-0.58, 0, 0.58].map((sx, idx) => (
          <group key={idx} position={[sx, 0.43, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.48, 0.045, 0.44]} />
              <meshStandardMaterial color="#1f8c6a" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.22, 0.2]} rotation={[0.16, 0, 0]} castShadow>
              <boxGeometry args={[0.46, 0.4, 0.04]} />
              <meshStandardMaterial color="#1f8c6a" roughness={0.72} />
            </mesh>
          </group>
        ))}
      </RigidBody>

      {/* 2. BÀN NHỎ ĐẶT MÁY ĐO HUYẾT ÁP TỰ ĐỘNG + CÂN SỨC KHỎE ĐIỆN TỬ (Cạnh băng ghế chờ) */}
      <RigidBody type="fixed" position={[3.95, 0, 5.02]} colliders={false}>
        <CuboidCollider args={[0.56, 0.42, 0.34]} position={[0, 0.42, 0]} />
        {/* Bàn y tế mặt trắng chân sắt */}
        <mesh position={[-0.14, 0.68, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.04, 0.56]} />
          <meshStandardMaterial color="#eaf2ef" roughness={0.75} />
        </mesh>
        {[
          [-0.44, -0.22],
          [0.16, -0.22],
          [-0.44, 0.22],
          [0.16, 0.22],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.34, lz]}>
            <cylinderGeometry args={[0.02, 0.02, 0.68, 8]} />
            <meshStandardMaterial map={metalTex} color="#7d8a8f" metalness={0.5} roughness={0.48} />
          </mesh>
        ))}
        {/* Máy đo huyết áp bắp tay tự động đặt trên bàn */}
        <group position={[-0.14, 0.75, 0]}>
          <mesh>
            <boxGeometry args={[0.24, 0.11, 0.2]} />
            <meshStandardMaterial color="#f2f7f5" roughness={0.7} />
          </mesh>
          <mesh position={[-0.04, 0.058, 0]}>
            <planeGeometry args={[0.1, 0.08]} />
            <meshStandardMaterial color="#a3e8d4" emissive="#47c49e" emissiveIntensity={0.5} />
          </mesh>
          {/* Vòng bít đo tay màu xám xanh */}
          <mesh position={[0.08, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.11, 12]} />
            <meshStandardMaterial color="#2b5968" roughness={0.8} />
          </mesh>
        </group>
        {/* Cân sức khỏe đặt sát nền bên phải bàn */}
        <group position={[0.38, 0.025, 0.05]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.34, 0.045, 0.34]} />
            <meshStandardMaterial color="#cde0da" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.026, -0.1]}>
            <boxGeometry args={[0.14, 0.01, 0.06]} />
            <meshStandardMaterial color="#1f2926" emissive="#39b88e" emissiveIntensity={0.4} />
          </mesh>
        </group>
      </RigidBody>

      {/* 3. KỆ ĐỨNG TỜ RƠI Y TẾ & NƯỚC RỬA TAY + THÙNG RÁC Y TẾ NẮP ĐẠP (Gần lối vào) */}
      <RigidBody type="fixed" position={[0.38, 0, 5.15]} colliders={false}>
        <CuboidCollider args={[0.52, 0.6, 0.26]} position={[0, 0.6, 0]} />
        {/* Kệ đứng tờ rơi & chai gel rửa tay */}
        <group position={[-0.24, 0, 0]}>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.36, 0.04, 0.34]} />
            <meshStandardMaterial map={metalTex} color="#4b5955" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.58, -0.06]}>
            <boxGeometry args={[0.06, 1.12, 0.05]} />
            <meshStandardMaterial map={metalTex} color="#768581" metalness={0.45} roughness={0.55} />
          </mesh>
          {/* 2 Khay tờ rơi + Mặt bàn nhỏ để chai nước rửa tay */}
          {[0.48, 0.78].map((ry, idx) => (
            <group key={idx} position={[0, ry, 0.04]} rotation={[-0.3, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.32, 0.22, 0.03]} />
                <meshStandardMaterial color="#d8e8e3" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.02, 0.02]}>
                <boxGeometry args={[0.24, 0.18, 0.015]} />
                <meshStandardMaterial color={idx === 0 ? '#24946e' : '#2d7fb8'} roughness={0.8} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 1.14, 0.02]}>
            <boxGeometry args={[0.24, 0.03, 0.22]} />
            <meshStandardMaterial color="#eaf2ef" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.24, 0.02]}>
            <cylinderGeometry args={[0.045, 0.05, 0.17, 10]} />
            <meshStandardMaterial color="#3bb896" roughness={0.55} />
          </mesh>
        </group>

        {/* Thùng rác y tế vàng nắp đạp có vạch cảnh báo */}
        <group position={[0.28, 0, 0.02]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.14, 0.52, 12]} />
            <meshStandardMaterial color="#e6b830" roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.53, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.05, 12]} />
            <meshStandardMaterial color="#d4a622" roughness={0.74} />
          </mesh>
          <mesh position={[0, 0.03, -0.16]}>
            <boxGeometry args={[0.09, 0.025, 0.08]} />
            <meshStandardMaterial color="#2f3634" roughness={0.8} />
          </mesh>
        </group>
      </RigidBody>

      {/* 4. PHÒNG KHO DƯỢC PHÍA SAU: BÀN DƯỢC SĨ + GHẾ + TỦ SẮT KHÓA KÍN + THÙNG RÁC PHÂN LOẠI */}
      {/* Bàn làm việc của Dược sĩ + Ghế xoay */}
      <RigidBody type="fixed" position={[3.2, 0, -5.05]} colliders={false}>
        <CuboidCollider args={[0.9, 0.4, 0.44]} position={[0, 0.4, 0]} />
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.05, 0.86]} />
          <meshStandardMaterial map={woodTex} color="#6b5645" roughness={0.86} />
        </mesh>
        {[
          [-0.78, -0.35],
          [0.78, -0.35],
          [-0.78, 0.35],
          [0.78, 0.35],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.38, lz]} castShadow>
            <boxGeometry args={[0.07, 0.76, 0.07]} />
            <meshStandardMaterial map={woodTex} color="#4f3e31" roughness={0.9} />
          </mesh>
        ))}
        {/* Khay inox phân loại thuốc & tập hồ sơ trên bàn dược sĩ */}
        <mesh position={[-0.36, 0.82, 0.08]}>
          <boxGeometry args={[0.38, 0.025, 0.28]} />
          <meshStandardMaterial color="#1f7a5c" roughness={0.82} />
        </mesh>
        <mesh position={[0.12, 0.82, -0.06]}>
          <boxGeometry args={[0.28, 0.03, 0.2]} />
          <meshStandardMaterial map={metalTex} color="#b8c4c0" metalness={0.55} roughness={0.42} />
        </mesh>
        {/* Ghế dược sĩ nệm xanh đặt trước bàn */}
        <group position={[-0.1, 0, 0.68]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.21, 0.21, 0.06, 12]} />
            <meshStandardMaterial color="#1b785a" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 0.42, 8]} />
            <meshStandardMaterial map={metalTex} color="#3b4542" roughness={0.7} />
          </mesh>
        </group>
      </RigidBody>

      {/* Tủ Sắt Đựng Thuốc Độc / Thuốc Kiểm Soát Khóa Kín (Góc Đông kho sau) */}
      <RigidBody type="fixed" position={[4.68, 0, -3.65]} rotation={[0, -Math.PI / 2, 0]} colliders={false}>
        <CuboidCollider args={[0.56, 0.96, 0.26]} position={[0, 0.96, 0]} />
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 1.92, 0.5]} />
          <meshStandardMaterial map={metalTex} color="#7c918b" roughness={0.68} metalness={0.42} />
        </mesh>
        {/* Khe chia 2 cánh cửa sắt + Ổ khóa móc */}
        <mesh position={[0, 0.96, 0.256]}>
          <boxGeometry args={[0.018, 1.82, 0.01]} />
          <meshStandardMaterial color="#34423e" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.0, 0.27]}>
          <boxGeometry args={[0.14, 0.1, 0.04]} />
          <meshStandardMaterial map={metalTex} color="#c99b38" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Chữ thập đỏ cảnh báo thuốc kiểm soát đặc biệt */}
        <mesh position={[-0.26, 1.42, 0.256]}>
          <boxGeometry args={[0.18, 0.06, 0.01]} />
          <meshStandardMaterial color="#c43b35" roughness={0.78} />
        </mesh>
        <mesh position={[-0.26, 1.42, 0.256]}>
          <boxGeometry args={[0.06, 0.18, 0.01]} />
          <meshStandardMaterial color="#c43b35" roughness={0.78} />
        </mesh>
      </RigidBody>

      {/* Chồng thùng thuốc y tế & Cặp thùng rác phân loại (Xanh - Vàng) góc Tây kho sau */}
      <RigidBody type="fixed" position={[-4.35, 0, -5.2]} colliders={false}>
        <CuboidCollider args={[0.62, 0.44, 0.46]} position={[0, 0.44, 0]} />
        {/* 2 Thùng rác phân loại y tế */}
        <mesh position={[-0.32, 0.3, 0.12]} castShadow>
          <boxGeometry args={[0.34, 0.6, 0.34]} />
          <meshStandardMaterial color="#1f8c65" roughness={0.76} />
        </mesh>
        <mesh position={[0.08, 0.3, 0.12]} castShadow>
          <boxGeometry args={[0.34, 0.6, 0.34]} />
          <meshStandardMaterial color="#e0b22b" roughness={0.76} />
        </mesh>
        {/* Chồng thùng carton vật tư y tế cạnh kệ kho */}
        <mesh position={[0.48, 0.22, -0.1]} castShadow>
          <boxGeometry args={[0.44, 0.44, 0.42]} />
          <meshStandardMaterial map={cardTex} color="#b89872" roughness={0.88} />
        </mesh>
        <mesh position={[0.46, 0.58, -0.12]} rotation={[0, 0.12, 0]}>
          <boxGeometry args={[0.38, 0.3, 0.36]} />
          <meshStandardMaterial map={cardTex} color="#c7a883" roughness={0.88} />
        </mesh>
      </RigidBody>
    </group>
  );
}

/**
 * Prefab #3: HIỆU THUỐC TÂY BẠCH DƯƠNG - ĐẠT CHUẨN GPP (10.4m x 12m: X ∈ [-5.2, 5.2], Z ∈ [-6.0, 6.0])
 * Không gian y tế sạch sẽ, sàn gạch men trắng, khu chờ khách, quầy chữ L vách kính chắn giọt bắn,
 * dãy 4 cột tủ dược ngăn kéo kịch trần sau quầy, tủ lạnh vắc-xin & phòng kho dược phía sau.
 */
export function PharmacyStoreScene() {
  const interactablesRef = useRef<THREE.Group>(null);
  const deskLampOn = useSceneLootStore((s) => Boolean(s.fixtures.ph_desk_lamp));
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);

  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const porcelainFloorTex = useMemo(() => getCustomFloorTexture('porcelain_white', 10, 12), []);
  const doorDecalTex = useMemo(() => getPharmacyDoorDecalTexture(), []);

  useEffect(() => {
    playerRuntime.interactablesRoot = interactablesRef.current;
    return () => {
      playerRuntime.interactablesRoot = null;
    };
  }, []);

  return (
    <Physics gravity={[0, -14.5, 0]}>
      <PrefabYardAndLighting
        yardSize={[26, 28]}
        indoorSize={[10.4, 12]}
        indoorColor="#edf5f2"
        customIndoorTexture={porcelainFloorTex}
        indoorRoughness={0.62}
        mainTubePos={[0, 3.06, 1.4]}
        nightTubeColor="#e3faf2"
        nightTubeIntensity={30}
        auxNightLights={AUX_NIGHT_LIGHTS}
      />
      <StaticChunk>
        <PharmacyExteriorProps />
      </StaticChunk>
      <PlayerController spawnPosition={[-1.5, 0.5, 9.6]} />

      {/* KẾT CẤU TƯỜNG Y TẾ TRẮNG - XANH LÁ & TRẦN CUTAWAY THÔNG MINH */}
      <group>
        <ModularWall position={[-5.2, 1.6, 0]} size={[0.22, 3.2, 12.2]} color="#dcebe6" />
        <ModularWall position={[5.2, 1.6, 0]} size={[0.22, 3.2, 12.2]} color="#dcebe6" />
        <ModularWall position={[0, 1.6, -6.0]} size={[10.6, 3.2, 0.22]} color="#d0e0da" />

        {/* Tường ngăn phòng kho dược phía sau (Z = -2.6, tự hạ thấp ở góc 3/4) chừa cửa ở X = -3.65 */}
        <ModularWall
          position={[-4.7, 1.6, -2.6]}
          size={[1.0, 3.2, 0.2]}
          color="#d6e6e0"
          cutawayInLowAngle
        />
        <ModularWall
          position={[1.05, 1.6, -2.6]}
          size={[8.3, 3.2, 0.2]}
          color="#d6e6e0"
          cutawayInLowAngle
        />
        <ModularWall
          position={[-3.65, 2.7, -2.6]}
          size={[1.12, 1.0, 0.2]}
          color="#d6e6e0"
          cutawayInLowAngle
        />

        {/* Mặt tiền Trắng - Xanh Lá Y Tế (Z = +5.9, tự hạ thấp ở góc 3/4) */}
        {/* Trụ trái X ∈ [-5.2, -3.9] */}
        <ModularWall
          position={[-4.55, 1.6, 5.9]}
          size={[1.3, 3.2, 0.22]}
          color="#e8f4f0"
          cutawayInLowAngle
        />
        {/* Trụ phải X ∈ [4.3, 5.2] */}
        <ModularWall
          position={[4.75, 1.6, 5.9]}
          size={[0.9, 3.2, 0.22]}
          color="#e8f4f0"
          cutawayInLowAngle
        />
        {/* Tường lanh-tô trên cửa cuốn & vách kính khớp khít X ∈ [-3.9, 4.3] */}
        <ModularWall
          position={[0.2, 2.85, 5.88]}
          size={[8.2, 0.7, 0.18]}
          color="#16805c"
          cutawayInLowAngle
        />

        {/* Vách kính lớn bên phải cửa chính (X ∈ [-0.5, 4.3], rộng 4.8m): Bệ xanh lá 0.72m + Kính trên */}
        <RigidBody type="fixed" position={[1.9, 1.25, 5.86]} colliders={false}>
          <CuboidCollider args={[2.4, 1.25, 0.07]} />
        </RigidBody>
        <ModularWall
          position={[1.9, 0.36, 5.86]}
          size={[4.8, 0.72, 0.16]}
          color="#157a58"
          withCollider={false}
        />
        <UpperCutawayGroup>
          <mesh position={[1.9, 1.62, 5.86]}>
            <boxGeometry args={[4.74, 1.78, 0.04]} />
            <meshStandardMaterial color="#bce6dc" transparent opacity={0.28} roughness={0.18} />
          </mesh>
          {/* Khung nhôm dọc chia ô vách kính + Decal chữ thập & giờ mở cửa */}
          {[0.7, 1.9, 3.1].map((mx, idx) => (
            <mesh key={idx} position={[mx, 1.62, 5.86]}>
              <boxGeometry args={[0.05, 1.8, 0.07]} />
              <meshStandardMaterial map={metalTex} color="#cad6d2" metalness={0.45} roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0.1, 1.56, 5.89]}>
            <planeGeometry args={[0.66, 0.66]} />
            <meshStandardMaterial map={doorDecalTex} roughness={0.75} />
          </mesh>
        </UpperCutawayGroup>

        {/* Ô kính hẹp kẹp bên trái cửa kính ra vào (X ∈ [-3.9, -1.78], rộng 2.12m) */}
        <RigidBody type="fixed" position={[-2.84, 1.25, 5.84]} colliders={false}>
          <CuboidCollider args={[1.06, 1.25, 0.07]} />
        </RigidBody>
        <ModularWall
          position={[-2.84, 0.36, 5.84]}
          size={[2.12, 0.72, 0.14]}
          color="#157a58"
          withCollider={false}
        />
        <UpperCutawayGroup>
          <mesh position={[-2.84, 1.62, 5.84]}>
            <boxGeometry args={[2.08, 1.78, 0.04]} />
            <meshStandardMaterial color="#bce6dc" transparent opacity={0.28} roughness={0.18} />
          </mesh>
          <mesh position={[-2.84, 1.58, 5.87]}>
            <planeGeometry args={[0.68, 0.68]} />
            <meshStandardMaterial map={doorDecalTex} roughness={0.75} />
          </mesh>
        </UpperCutawayGroup>

        <StaticChunk>
          <PharmacyInteriorStaticProps />
        </StaticChunk>
        <ModularCeiling position={[0, 3.22, 0]} size={[10.64, 12.24]} />
      </group>

      {/* TOÀN BỘ VẬT THỂ & CONTAINER TƯƠNG TÁC */}
      <group ref={interactablesRef}>
        {/* Cửa cuốn 1: Che phần cửa kính ra vào + ô kính nhỏ, công tắc gắn trụ trắng phải (-4.12) */}
        <RollerShutter
          fixtureId="ph_roller_shutter"
          label="Cửa Cuốn Lối Vào Hiệu Thuốc"
          switchLabel="Công Tắc Cửa Cuốn Lối Vào"
          position={[-2.23, 0, 6.08]}
          width={3.34}
          height={2.55}
          switchSide="left"
          switchOffsetZ={-0.18}
        />
        {/* Cửa cuốn 2: Che toàn bộ vách kính lớn, công tắc gắn trụ trắng trái (4.47) */}
        <RollerShutter
          fixtureId="ph_roller_shutter_window"
          label="Cửa Cuốn Vách Kính Hiệu Thuốc"
          switchLabel="Công Tắc Cửa Cuốn Vách Kính"
          position={[1.95, 0, 6.08]}
          width={4.6}
          height={2.55}
          switchSide="right"
          switchOffsetZ={-0.18}
        />
        <HingedRoomDoor
          fixtureId="ph_front_door"
          label="Cửa Kính Nhôm Hiệu Thuốc"
          position={[-1.14, 0, 5.84]}
          width={1.24}
          isGlass
          swingSign={1}
          outerBlockedByFixtureId="ph_roller_shutter"
        />
        <HingedRoomDoor
          fixtureId="ph_back_door"
          label="Cửa Phòng Kho Dược"
          position={[-3.65, 0, -2.6]}
          width={1.08}
          color="#dcebe5"
          swingSign={1}
        />

        {/* Quầy Kính Bán Thuốc Chữ L Dài (Giữ nguyên slot cố định Sổ Theo Dõi Đơn Thuốc) */}
        <PharmacyGlassCounter
          position={PHARMACY_CONTAINERS.glassCounter.position}
          topSlots={PHARMACY_CONTAINERS.glassCounter.topSlots}
          drawerSlots={PHARMACY_CONTAINERS.glassCounter.drawerSlots}
          fixtureId="ph_counter_drawer"
        />

        {/* Hệ 4 Cột Tủ Thuốc Ngăn Kéo Chia Ô Áp Kín Tường Sau Quầy */}
        <MedicineDrawerCabinet
          position={PHARMACY_CONTAINERS.apothCol1.position}
          slots={PHARMACY_CONTAINERS.apothCol1.slots}
          tallToCeiling
        />
        <MedicineDrawerCabinet
          position={PHARMACY_CONTAINERS.apothCol2.position}
          slots={PHARMACY_CONTAINERS.apothCol2.slots}
          tallToCeiling
        />
        <MedicineDrawerCabinet
          position={PHARMACY_CONTAINERS.apothCol3.position}
          slots={PHARMACY_CONTAINERS.apothCol3.slots}
          tallToCeiling
        />
        <MedicineDrawerCabinet
          position={PHARMACY_CONTAINERS.apothCol4.position}
          slots={PHARMACY_CONTAINERS.apothCol4.slots}
          tallToCeiling
        />

        {/* Khu Thực Phẩm Chức Năng / OTC Tường Bên + Tủ Lạnh Bảo Quản Vắc-Xin Cửa Kính */}
        <MedicineDrawerCabinet
          position={PHARMACY_CONTAINERS.cabWestA.position}
          rotationY={PHARMACY_CONTAINERS.cabWestA.rotationY}
          slots={PHARMACY_CONTAINERS.cabWestA.slots}
        />
        <MedicineDrawerCabinet
          position={PHARMACY_CONTAINERS.cabWestB.position}
          rotationY={PHARMACY_CONTAINERS.cabWestB.rotationY}
          slots={PHARMACY_CONTAINERS.cabWestB.slots}
        />
        <GlassDoorFridge
          position={PHARMACY_CONTAINERS.vaccineFridge.position}
          rotationY={PHARMACY_CONTAINERS.vaccineFridge.rotationY}
          slots={PHARMACY_CONTAINERS.vaccineFridge.slots}
          fixtureId="ph_vaccine_fridge"
          withPointLight={false}
          headerColor="#158265"
          doorLabel="Tủ Lạnh Bảo Quản Vắc-Xin (2°C - 8°C)"
          width={1.08}
        />
        <MedicineDrawerCabinet
          position={PHARMACY_CONTAINERS.cabEast.position}
          rotationY={PHARMACY_CONTAINERS.cabEast.rotationY}
          slots={PHARMACY_CONTAINERS.cabEast.slots}
        />

        {/* 2 Kệ Kho Chất Thùng Thuốc Y Tế Phòng Sau + Đèn Bàn Dược Sĩ */}
        <RetailShelfUnit
          position={PHARMACY_CONTAINERS.backStorageRackA.position}
          slots={PHARMACY_CONTAINERS.backStorageRackA.slots}
          topDecorKind="warehouse"
        />
        <RetailShelfUnit
          position={PHARMACY_CONTAINERS.backStorageRackB.position}
          slots={PHARMACY_CONTAINERS.backStorageRackB.slots}
          topDecorKind="warehouse"
        />

        <group
          position={[3.72, 0.81, -5.12]}
          userData={{
            interactTarget: {
              id: 'ph_desk_lamp',
              label: 'Đèn Bàn Dược Sĩ',
              actionHint: `Nhấn [E] để ${deskLampOn ? 'tắt' : 'bật'} Đèn Bàn Dược Sĩ`,
              kind: 'toggle_fixture',
              payload: { fixtureId: 'ph_desk_lamp' },
            },
          }}
        >
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.018, 0.024, 0.4, 8]} />
            <meshStandardMaterial
              map={metalTex}
              color="#2c6b56"
              roughness={0.7}
              emissive={hoveredId === 'ph_desk_lamp' ? '#5c4626' : '#000000'}
              emissiveIntensity={hoveredId === 'ph_desk_lamp' ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[-0.04, 0.41, 0]} rotation={[0, 0, 0.35]}>
            <coneGeometry args={[0.13, 0.15, 12, 1, true]} />
            <meshStandardMaterial
              color="#256b54"
              emissive={deskLampOn ? '#9ef0d0' : '#000000'}
              emissiveIntensity={deskLampOn ? 0.6 : 0}
            />
          </mesh>
          {deskLampOn && (
            <pointLight position={[-0.08, 0.36, 0.08]} color="#ffe5ad" intensity={4.6} distance={5.2} />
          )}
        </group>

        <DroppedLootBodies />
      </group>
    </Physics>
  );
}
