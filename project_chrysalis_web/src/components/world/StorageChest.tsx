import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { getMatteSurfaceTexture } from '../../engine/proceduralTextures';

interface StorageChestProps {
  chestId: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  maxSlots?: number;
}

/**
 * Rương tiếp tế gỗ bọc sắt đặt cố định (Static Collider, 60fps).
 * - Thân rương rỗng (4 vách + đáy + vách ngăn thấp bên trong) để mở nắp thấy chiều sâu.
 * - Mặt trước hướng -Z (hướng về điểm spawn), bản lề cố định ở mặt sau (+Z).
 * - Nắp xoay quanh bản lề +Z với góc X dương (+75°) để bật ngửa lên trên, không xuyên thân.
 */
export function StorageChest({
  chestId,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  maxSlots = 12,
}: StorageChestProps) {
  void maxSlots;

  const woodTex = getMatteSurfaceTexture('wood');
  const metalTex = getMatteSurfaceTexture('metal');

  const isOpen = useGameStore((s) => s.chests[chestId]?.isOpen ?? false);
  const chestOpenId = useGameStore((s) => s.chestOpenId);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const isChestHovered = hoveredId === chestId;
  const isActiveChest = chestOpenId === chestId;

  const lidRef = useRef<THREE.Group>(null);
  const currentLidAngle = useRef(0);

  // Kích thước tổng thể cân đối kiểu hòm tiếp tế sinh tồn
  const W = 1.2;      // Rộng (X)
  const D = 0.74;     // Sâu (Z)
  const baseH = 0.56; // Chiều cao thân dưới
  const lidH = 0.16;  // Chiều cao phần nắp
  const totalH = baseH + lidH;
  const wallT = 0.06; // Độ dày vách gỗ
  const footH = 0.05; // Chiều cao 2 thanh đế gỗ
  const wallH = baseH - footH;
  const wallCenterY = footH + wallH / 2;

  const strapXs = [-W * 0.28, W * 0.28];

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // Bản lề nằm ở +Z, thân nắp hướng về -Z => xoay X dương (+75°) sẽ nâng nắp ngửa LÊN TRÊN
    const targetAngle = isOpen ? (75 * Math.PI) / 180 : 0;
    currentLidAngle.current = THREE.MathUtils.damp(currentLidAngle.current, targetAngle, 10, dt);

    if (lidRef.current) {
      lidRef.current.rotation.x = currentLidAngle.current;
    }
  });

  // Bảng màu tách lớp gỗ / lòng trong / sắt / đồng
  const woodOuter = isChestHovered ? '#7d5235' : '#6b442a';
  const woodLid = isChestHovered ? '#875a3b' : '#744b2f';
  const woodLidCap = isChestHovered ? '#916342' : '#7e5335';
  const woodInner = '#2c1d14';
  const woodFoot = '#3b2619';
  const ironColor = '#3a3f47';
  const ironDark = '#2a2e35';
  const brassColor = '#c49b45';

  const hoverEmissive = isChestHovered ? '#4a3319' : '#000000';
  const hoverEmissiveIntensity = isChestHovered ? 0.35 : 0;

  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={rotation}
      colliders={false}
      userData={{
        interactTarget: {
          id: chestId,
          label: 'Rương Tiếp Tế',
          actionHint: isActiveChest ? 'Nhấn [E] để đóng rương' : 'Nhấn [E] để mở rương',
          kind: 'open_chest' as const,
          payload: { chestId },
        },
      }}
    >
      {/* 1 Static collider duy nhất khớp đúng kích thước rương */}
      <CuboidCollider args={[W / 2, totalH / 2, D / 2]} position={[0, totalH / 2, 0]} />

      {/* Không truyền lại position vào group con để tránh bị lệch x2 so với collider */}
      <group>
        {/* ==================== CHÂN ĐẾ GỖ ==================== */}
        {[-W / 2 + 0.14, W / 2 - 0.14].map((fx, i) => (
          <mesh key={`foot-${i}`} position={[fx, footH / 2, 0]} receiveShadow>
            <boxGeometry args={[0.14, footH, D - 0.04]} />
            <meshStandardMaterial map={woodTex} color={woodFoot} roughness={0.95} />
          </mesh>
        ))}

        {/* ==================== THÂN RƯƠNG RỖNG ==================== */}
        {/* Đáy rương (tối màu tạo chiều sâu khi mở nắp) */}
        <mesh position={[0, footH + 0.03, 0]} receiveShadow>
          <boxGeometry args={[W - 0.02, 0.06, D - 0.02]} />
          <meshStandardMaterial map={woodTex} color={woodInner} roughness={0.95} />
        </mesh>

        {/* Thanh chia ngăn thấp bên trong đáy rương */}
        <mesh position={[0, footH + 0.11, 0]} receiveShadow>
          <boxGeometry args={[0.03, 0.1, D - wallT * 2 - 0.02]} />
          <meshStandardMaterial map={woodTex} color="#3d291c" roughness={0.92} />
        </mesh>

        {/* 4 Vách thân rương */}
        {/* Vách trước (-Z) */}
        <mesh position={[0, wallCenterY, -(D / 2 - wallT / 2)]} receiveShadow>
          <boxGeometry args={[W, wallH, wallT]} />
          <meshStandardMaterial
            map={woodTex}
            color={woodOuter}
            roughness={0.88}
            emissive={hoverEmissive}
            emissiveIntensity={hoverEmissiveIntensity}
          />
        </mesh>
        {/* Vách sau (+Z) */}
        <mesh position={[0, wallCenterY, D / 2 - wallT / 2]} receiveShadow>
          <boxGeometry args={[W, wallH, wallT]} />
          <meshStandardMaterial
            map={woodTex}
            color={woodOuter}
            roughness={0.88}
            emissive={hoverEmissive}
            emissiveIntensity={hoverEmissiveIntensity}
          />
        </mesh>
        {/* Vách trái (-X) */}
        <mesh position={[-(W / 2 - wallT / 2), wallCenterY, 0]} receiveShadow>
          <boxGeometry args={[wallT, wallH, D - wallT * 2]} />
          <meshStandardMaterial
            map={woodTex}
            color={woodOuter}
            roughness={0.88}
            emissive={hoverEmissive}
            emissiveIntensity={hoverEmissiveIntensity}
          />
        </mesh>
        {/* Vách phải (+X) */}
        <mesh position={[W / 2 - wallT / 2, wallCenterY, 0]} receiveShadow>
          <boxGeometry args={[wallT, wallH, D - wallT * 2]} />
          <meshStandardMaterial
            map={woodTex}
            color={woodOuter}
            roughness={0.88}
            emissive={hoverEmissive}
            emissiveIntensity={hoverEmissiveIntensity}
          />
        </mesh>

        {/* Lớp lót tối màu sát mặt trong 4 vách */}
        <mesh position={[0, wallCenterY, -(D / 2 - wallT - 0.004)]} receiveShadow>
          <boxGeometry args={[W - wallT * 2, wallH - 0.04, 0.008]} />
          <meshStandardMaterial map={woodTex} color={woodInner} roughness={0.96} />
        </mesh>
        <mesh position={[0, wallCenterY, D / 2 - wallT - 0.004]} receiveShadow>
          <boxGeometry args={[W - wallT * 2, wallH - 0.04, 0.008]} />
          <meshStandardMaterial map={woodTex} color={woodInner} roughness={0.96} />
        </mesh>
        <mesh position={[-(W / 2 - wallT - 0.004), wallCenterY, 0]} receiveShadow>
          <boxGeometry args={[0.008, wallH - 0.04, D - wallT * 2]} />
          <meshStandardMaterial map={woodTex} color={woodInner} roughness={0.96} />
        </mesh>
        <mesh position={[W / 2 - wallT - 0.004, wallCenterY, 0]} receiveShadow>
          <boxGeometry args={[0.008, wallH - 0.04, D - wallT * 2]} />
          <meshStandardMaterial map={woodTex} color={woodInner} roughness={0.96} />
        </mesh>

        {/* ==================== ĐAI SẮT, BO GÓC & PHỤ KIỆN NGOẠI THẤT ==================== */}
        {/* 4 Thanh bo góc kim loại (nhô ra ngoài vách 1cm, không bị chìm) */}
        {[
          [-(W / 2 - 0.02), -(D / 2 - 0.02)],
          [W / 2 - 0.02, -(D / 2 - 0.02)],
          [-(W / 2 - 0.02), D / 2 - 0.02],
          [W / 2 - 0.02, D / 2 - 0.02],
        ].map(([bx, bz], i) => (
          <mesh key={`corner-${i}`} position={[bx, wallCenterY, bz]} receiveShadow>
            <boxGeometry args={[0.06, wallH + 0.008, 0.06]} />
            <meshStandardMaterial map={metalTex} color={ironDark} roughness={0.42} metalness={0.75} />
          </mesh>
        ))}

        {/* Viền sắt ngang trên & dưới (4 mặt ngoài) */}
        {[footH + 0.025, baseH - 0.022].map((ry, idx) => (
          <group key={`rim-${idx}`}>
            {/* Trước & Sau */}
            <mesh position={[0, ry, -(D / 2 + 0.006)]} receiveShadow>
              <boxGeometry args={[W + 0.02, 0.042, 0.012]} />
              <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, ry, D / 2 + 0.006]} receiveShadow>
              <boxGeometry args={[W + 0.02, 0.042, 0.012]} />
              <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.4} metalness={0.75} />
            </mesh>
            {/* Trái & Phải */}
            <mesh position={[-(W / 2 + 0.006), ry, 0]} receiveShadow>
              <boxGeometry args={[0.012, 0.042, D + 0.02]} />
              <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[W / 2 + 0.006, ry, 0]} receiveShadow>
              <boxGeometry args={[0.012, 0.042, D + 0.02]} />
              <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.4} metalness={0.75} />
            </mesh>
          </group>
        ))}

        {/* 2 Đai sắt dọc ốp mặt trước & mặt sau (thẳng hàng với đai trên nắp và bản lề) */}
        {strapXs.map((sx, i) => (
          <group key={`body-strap-${i}`}>
            <mesh position={[sx, wallCenterY, -(D / 2 + 0.009)]} receiveShadow>
              <boxGeometry args={[0.075, wallH, 0.014]} />
              <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.38} metalness={0.78} />
            </mesh>
            <mesh position={[sx, wallCenterY, D / 2 + 0.009]} receiveShadow>
              <boxGeometry args={[0.075, wallH, 0.014]} />
              <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.38} metalness={0.78} />
            </mesh>
            {/* 2 Bản lề sắt cố định nằm sát mép sau (+Z) ngay trục xoay nắp */}
            <mesh position={[sx, baseH, D / 2 + 0.016]} receiveShadow>
              <boxGeometry args={[0.105, 0.045, 0.032]} />
              <meshStandardMaterial map={metalTex} color={ironDark} roughness={0.38} metalness={0.8} />
            </mesh>
          </group>
        ))}

        {/* 2 Tay cầm kim loại gắn bên ngoài 2 hông (-X và +X) */}
        {[-1, 1].map((side) => (
          <group key={`handle-${side}`} position={[side * (W / 2 + 0.008), wallCenterY + 0.04, 0]}>
            {/* Đế ốp tay cầm */}
            <mesh receiveShadow>
              <boxGeometry args={[0.016, 0.14, 0.24]} />
              <meshStandardMaterial map={metalTex} color={ironDark} roughness={0.42} metalness={0.75} />
            </mesh>
            {/* 2 Khớp giữ tay cầm */}
            {[-0.075, 0.075].map((hz, i) => (
              <mesh key={i} position={[side * 0.018, -0.01, hz]} receiveShadow>
                <boxGeometry args={[0.024, 0.035, 0.024]} />
                <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.4} metalness={0.75} />
              </mesh>
            ))}
            {/* Thanh nắm tay cầm */}
            <mesh position={[side * 0.032, -0.025, 0]} receiveShadow>
              <boxGeometry args={[0.022, 0.024, 0.19]} />
              <meshStandardMaterial map={metalTex} color={brassColor} roughness={0.35} metalness={0.75} />
            </mesh>
          </group>
        ))}

        {/* Ổ khóa mặt trước - Phần dưới (cố định trên thân) */}
        <group position={[0, baseH - 0.075, -(D / 2 + 0.014)]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.15, 0.13, 0.016]} />
            <meshStandardMaterial map={metalTex} color={brassColor} roughness={0.32} metalness={0.78} />
          </mesh>
          {/* Khe ổ khóa */}
          <mesh position={[0, -0.018, -0.01]} receiveShadow>
            <boxGeometry args={[0.024, 0.045, 0.006]} />
            <meshStandardMaterial color="#171412" roughness={0.9} />
          </mesh>
        </group>

        {/* ==================== NẮP RƯƠNG (Pivot tại mép bản lề sau +Z) ==================== */}
        <group ref={lidRef} position={[0, baseH, D / 2]}>
          {/* Khung viền nắp chính (nhô rộng hơn thân 2cm tạo gờ đẹp) */}
          <mesh position={[0, 0.04, -D / 2]} receiveShadow>
            <boxGeometry args={[W + 0.04, 0.08, D + 0.04]} />
            <meshStandardMaterial
              map={woodTex}
              color={woodLid}
              roughness={0.86}
              emissive={hoverEmissive}
              emissiveIntensity={hoverEmissiveIntensity}
            />
          </mesh>

          {/* Mặt nắp gờ nổi giật cấp ở trên */}
          <mesh position={[0, 0.11, -D / 2]} receiveShadow>
            <boxGeometry args={[W - 0.06, 0.065, D - 0.06]} />
            <meshStandardMaterial
              map={woodTex}
              color={woodLidCap}
              roughness={0.84}
              emissive={hoverEmissive}
              emissiveIntensity={hoverEmissiveIntensity}
            />
          </mesh>

          {/* 2 Đai sắt ôm trùm qua nắp (khớp thẳng với đai thân) */}
          {strapXs.map((sx, i) => (
            <group key={`lid-strap-${i}`}>
              {/* Phần ôm mặt trên gờ nổi */}
              <mesh position={[sx, 0.148, -D / 2]} receiveShadow>
                <boxGeometry args={[0.078, 0.016, D - 0.04]} />
                <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.38} metalness={0.78} />
              </mesh>
              {/* Phần ôm gờ xuống mặt trước nắp */}
              <mesh position={[sx, 0.065, -(D + 0.024)]} receiveShadow>
                <boxGeometry args={[0.078, 0.11, 0.014]} />
                <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.38} metalness={0.78} />
              </mesh>
              {/* Phần ôm gờ xuống mặt sau nắp (nối vào bản lề) */}
              <mesh position={[sx, 0.065, 0.024]} receiveShadow>
                <boxGeometry args={[0.078, 0.11, 0.014]} />
                <meshStandardMaterial map={metalTex} color={ironColor} roughness={0.38} metalness={0.78} />
              </mesh>
            </group>
          ))}

          {/* Chốt khóa phần trên (gắn theo nắp, sẽ bật theo khi mở nắp) */}
          <mesh position={[0, 0.012, -(D + 0.032)]} receiveShadow>
            <boxGeometry args={[0.068, 0.11, 0.016]} />
            <meshStandardMaterial map={metalTex} color="#d6ad52" roughness={0.3} metalness={0.82} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}
