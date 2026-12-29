import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { ContainerSlotSpec } from '../../../types/game';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { SlotLootNode } from './CatalogItemMesh';
import { StaticChunk } from '../../../engine/WorldChunkManager';

/**
 * Quầy thu ngân kết cấu mộc kín giật cấp:
 * - Mặt tiền (+Z) chia 3 ô pano khung nổi, nẹp góc gỗ và chân đế thụt gờ.
 * - Mặt bàn quầy bo viền 2 lớp kèm nẹp kim loại chống va chạm.
 * - Máy tính tiền cổ điển có bệ phím vát nghiêng, dãy phím nổi, màn hình giá khách & cuộn giấy hóa đơn.
 * - Hộc ngăn kéo trượt đủ 5 mặt + ray trượt kim loại + tay nắm đồng chi tiết.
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

      <StaticChunk>
      {/* Mặt bàn quầy trên cùng giật cấp 2 lớp (đỉnh giữ nguyên y = 0.97) */}
      <mesh position={[0, 0.945, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.86, 0.05, 0.8]} />
        <meshStandardMaterial map={woodTex} color="#5a4536" roughness={0.85} />
      </mesh>
      {/* Chỉ phào đỡ sát dưới mặt quầy */}
      <mesh position={[0, 0.908, 0]}>
        <boxGeometry args={[1.81, 0.024, 0.76]} />
        <meshStandardMaterial map={woodTex} color="#47362a" roughness={0.89} />
      </mesh>
      {/* Nẹp kim loại chống va đập dọc mép mặt tiền quầy */}
      <mesh position={[0, 0.945, 0.404]}>
        <boxGeometry args={[1.86, 0.026, 0.01]} />
        <meshStandardMaterial map={metalTex} color="#586068" roughness={0.6} metalness={0.46} />
      </mesh>

      {/* Yếm gỗ che kín mặt tiền (+Z) và 2 vách hông */}
      <mesh position={[0, 0.46, 0.34]} castShadow receiveShadow>
        <boxGeometry args={[1.78, 0.9, 0.07]} />
        <meshStandardMaterial map={woodTex} color="#6b5341" roughness={0.88} />
      </mesh>

      {/* Trang trí mặt tiền khách nhìn (+Z): 3 ô pano giật cấp + 4 trụ nẹp đứng + chân đế bảo vệ */}
      <mesh position={[0, 0.055, 0.38]} receiveShadow>
        <boxGeometry args={[1.8, 0.11, 0.018]} />
        <meshStandardMaterial map={woodTex} color="#3d2f24" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.865, 0.38]}>
        <boxGeometry args={[1.8, 0.06, 0.018]} />
        <meshStandardMaterial map={woodTex} color="#4e3c2f" roughness={0.88} />
      </mesh>
      {[-0.87, -0.29, 0.29, 0.87].map((px, idx) => (
        <mesh key={`front-post-${idx}`} position={[px, 0.46, 0.38]}>
          <boxGeometry args={[0.065, 0.86, 0.022]} />
          <meshStandardMaterial map={woodTex} color="#4d3b2e" roughness={0.89} />
        </mesh>
      ))}
      {[-0.58, 0, 0.58].map((ox, idx) => (
        <group key={`front-panel-${idx}`} position={[ox, 0.47, 0.378]}>
          {/* Viền pano */}
          <mesh>
            <boxGeometry args={[0.46, 0.62, 0.012]} />
            <meshStandardMaterial map={woodTex} color="#574334" roughness={0.88} />
          </mesh>
          {/* Tâm pano nổi nhẹ */}
          <mesh position={[0, 0, 0.007]}>
            <boxGeometry args={[0.38, 0.53, 0.008]} />
            <meshStandardMaterial map={woodTex} color="#735a46" roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* 2 Vách hông kèm khung ốp trang trí & bo góc sắt */}
      {[-1, 1].map((side) => (
        <group key={`side-${side}`}>
          <mesh position={[side * 0.85, 0.46, 0]} castShadow>
            <boxGeometry args={[0.08, 0.9, 0.74]} />
            <meshStandardMaterial map={woodTex} color="#614b3a" roughness={0.88} />
          </mesh>
          <mesh position={[side * 0.894, 0.47, 0]}>
            <boxGeometry args={[0.012, 0.64, 0.56]} />
            <meshStandardMaterial map={woodTex} color="#544032" roughness={0.89} />
          </mesh>
          <mesh position={[side * 0.888, 0.06, 0.365]}>
            <boxGeometry args={[0.04, 0.11, 0.04]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.62} metalness={0.46} />
          </mesh>
        </group>
      ))}

      {/* Bệ chân đế sát sàn & mặt đáy hộc gầm quầy */}
      <mesh position={[0, 0.08, -0.02]} receiveShadow>
        <boxGeometry args={[1.72, 0.16, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#3d2f24" roughness={0.92} />
      </mesh>

      {/* KẾT CẤU ĐỠ BÊN TRONG QUẦY (Chống cảm giác ngăn kéo bay lơ lửng!) */}
      <mesh position={[-0.08, 0.54, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.76, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#523f31" roughness={0.9} />
      </mesh>
      <mesh position={[0.38, 0.63, -0.02]} receiveShadow>
        <boxGeometry args={[0.88, 0.045, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#4d3b2e" roughness={0.89} />
      </mesh>
      <mesh position={[-0.46, 0.63, -0.02]} receiveShadow>
        <boxGeometry args={[0.72, 0.045, 0.68]} />
        <meshStandardMaterial map={woodTex} color="#4d3b2e" roughness={0.89} />
      </mesh>
      <mesh position={[-0.46, 0.77, -0.34]}>
        <boxGeometry args={[0.72, 0.24, 0.04]} />
        <meshStandardMaterial map={woodTex} color="#5c4738" roughness={0.88} />
      </mesh>

      {/* Máy tính tiền cổ điển chi tiết trên mặt quầy (đáy tại y = 0.97, phím quay về thu ngân -Z) */}
      <group position={[-0.45, 0.97, 0.06]}>
        {/* Đế khay đựng tiền mặt phía dưới */}
        <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 0.09, 0.36]} />
          <meshStandardMaterial color="#b5aea0" roughness={0.84} />
        </mesh>
        {/* Khe mặt ngăn tiền & ổ khóa nhỏ hướng về thu ngân (-Z) */}
        <mesh position={[0, 0.045, -0.182]}>
          <boxGeometry args={[0.36, 0.066, 0.008]} />
          <meshStandardMaterial color="#9e9789" roughness={0.86} />
        </mesh>
        <mesh position={[0.13, 0.048, -0.188]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.011, 0.011, 0.01, 8]} />
          <meshStandardMaterial map={metalTex} color="#636c75" roughness={0.56} metalness={0.5} />
        </mesh>

        {/* Thân máy trên giật cấp (phần hậu cao hơn chứa bộ in hóa đơn) */}
        <mesh position={[0, 0.155, 0.05]} castShadow>
          <boxGeometry args={[0.37, 0.13, 0.22]} />
          <meshStandardMaterial color="#c9c2b2" roughness={0.82} />
        </mesh>

        {/* Mặt bàn phím vát nghiêng hướng về phía thu ngân (-Z) */}
        <group position={[0.03, 0.145, -0.075]} rotation={[-0.48, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.26, 0.025, 0.17]} />
            <meshStandardMaterial color="#3c4248" roughness={0.82} />
          </mesh>
          {/* 3 Hàng phím bấm số + phím thanh toán màu nổi */}
          {[-0.045, 0, 0.045].map((kz, rowIdx) => (
            <mesh key={rowIdx} position={[-0.025, 0.016, kz]}>
              <boxGeometry args={[0.16, 0.012, 0.028]} />
              <meshStandardMaterial color="#dad4c6" roughness={0.86} />
            </mesh>
          ))}
          <mesh position={[0.09, 0.017, -0.025]}>
            <boxGeometry args={[0.045, 0.014, 0.065]} />
            <meshStandardMaterial color="#4e7a5b" roughness={0.82} />
          </mesh>
          <mesh position={[0.09, 0.017, 0.042]}>
            <boxGeometry args={[0.045, 0.014, 0.032]} />
            <meshStandardMaterial color="#b85d43" roughness={0.82} />
          </mesh>
        </group>

        {/* Khe in hóa đơn & tờ giấy hóa đơn nhô cong phía trên bên trái */}
        <group position={[-0.12, 0.225, 0.02]}>
          <mesh>
            <boxGeometry args={[0.095, 0.014, 0.065]} />
            <meshStandardMaterial color="#2b3036" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.032, -0.008]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.068, 0.062, 0.004]} />
            <meshStandardMaterial color="#ece6d8" roughness={0.94} />
          </mesh>
        </group>

        {/* Trụ màn hình hiển thị giá tiền phía trên (+Z) */}
        <group position={[0.05, 0.26, 0.09]}>
          <mesh position={[0, -0.025, 0]}>
            <cylinderGeometry args={[0.018, 0.022, 0.06, 8]} />
            <meshStandardMaterial map={metalTex} color="#3c4248" roughness={0.7} metalness={0.38} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.24, 0.095, 0.065]} />
            <meshStandardMaterial color="#2b3036" roughness={0.76} />
          </mesh>
          {/* Mặt màn hình LED xanh dịu 2 mặt (thu ngân & khách đều thấy) */}
          <mesh position={[0, 0.032, 0.034]}>
            <planeGeometry args={[0.19, 0.054]} />
            <meshStandardMaterial
              color="#9fd9b2"
              emissive="#4da872"
              emissiveIntensity={0.75}
              roughness={0.8}
            />
          </mesh>
          <mesh position={[0, 0.032, -0.034]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.19, 0.054]} />
            <meshStandardMaterial
              color="#9fd9b2"
              emissive="#4da872"
              emissiveIntensity={0.75}
              roughness={0.8}
            />
          </mesh>
        </group>
      </group>

      </StaticChunk>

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
            <meshStandardMaterial map={metalTex} color="#8f979e" roughness={0.54} metalness={0.52} />
          </mesh>
          <mesh position={[0.38, -0.03, -0.04]}>
            <boxGeometry args={[0.014, 0.032, 0.54]} />
            <meshStandardMaterial map={metalTex} color="#8f979e" roughness={0.54} metalness={0.52} />
          </mesh>
          {/* Vách hậu chắn lưng ngăn kéo */}
          <mesh position={[0, -0.01, 0.22]}>
            <boxGeometry args={[0.74, 0.15, 0.03]} />
            <meshStandardMaterial map={woodTex} color="#574334" roughness={0.89} />
          </mesh>

          {/* Mặt tiền ngăn kéo giật cấp 2 lớp */}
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
          <mesh position={[0, 0.01, -0.372]}>
            <boxGeometry args={[0.74, 0.165, 0.01]} />
            <meshStandardMaterial
              map={woodTex}
              color="#80654f"
              roughness={0.84}
              emissive={isDrawerHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isDrawerHovered ? 0.5 : 0}
            />
          </mesh>

          {/* Tay nắm đồng có đế ốp + 2 trụ đỡ & ổ khóa nhỏ */}
          <group position={[0, 0.01, -0.38]}>
            <mesh>
              <boxGeometry args={[0.24, 0.052, 0.008]} />
              <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.6} metalness={0.46} />
            </mesh>
            {[-0.075, 0.075].map((px, idx) => (
              <mesh key={idx} position={[px, 0, -0.015]}>
                <boxGeometry args={[0.018, 0.022, 0.024]} />
                <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.52} metalness={0.52} />
              </mesh>
            ))}
            <mesh position={[0, 0, -0.03]}>
              <boxGeometry args={[0.19, 0.022, 0.018]} />
              <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.5} metalness={0.54} />
            </mesh>
          </group>
          <mesh position={[0.28, 0.062, -0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.013, 0.013, 0.012, 10]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.52} metalness={0.52} />
          </mesh>
        </group>

        {drawerOpen &&
          drawerSlots.map((slot) => <SlotLootNode key={slot.slotId} slot={slot} />)}
      </group>
    </RigidBody>
  );
}
