import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { StaticChunk } from '../../engine/WorldChunkManager';
import { TestItemDefinition } from '../../types/game';
import {
  getBottleLabelTexture,
  getMatteSurfaceTexture,
} from '../../engine/proceduralTextures';

function ClueBottleProp({ item }: { item: TestItemDefinition }) {
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const isHovered = hoveredId === item.id;
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);

  const shortCode = item.id.includes('k00') ? 'LÔ K-00' : 'LÔ K-09';
  const labelTex = useMemo(
    () => getBottleLabelTexture(shortCode, item.accentColor ?? '#c95b42'),
    [shortCode, item.accentColor]
  );

  const hoverEmissive = isHovered ? '#66522e' : '#000000';
  const hoverIntensity = isHovered ? 0.6 : 0;
  const accent = item.accentColor ?? '#c95b42';

  return (
    <group
      position={item.initialPosition}
      userData={{
        interactTarget: {
          id: item.id,
          label: item.name,
          actionHint: `Nhấn [E] để soi cận cảnh "${item.name}"`,
          kind: 'inspect_clue',
        },
      }}
    >
      {/* Đế chai bo gờ chống trượt */}
      <mesh position={[0, 0.018, 0]} receiveShadow>
        <cylinderGeometry args={[0.056, 0.052, 0.036, 14]} />
        <meshStandardMaterial
          map={plasticTex}
          color={item.color}
          roughness={0.78}
          emissive={hoverEmissive}
          emissiveIntensity={hoverIntensity}
        />
      </mesh>
      {/* Thân chai nước khoáng 500ml */}
      <mesh position={[0, 0.145, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.052, 0.055, 0.225, 14]} />
        <meshStandardMaterial
          map={plasticTex}
          color={item.color}
          roughness={0.75}
          emissive={hoverEmissive}
          emissiveIntensity={hoverIntensity}
        />
      </mesh>
      {/* 2 Gờ gân tăng cứng trên thân nhựa */}
      {[0.062, 0.205].map((gy, idx) => (
        <mesh key={idx} position={[0, gy, 0]}>
          <cylinderGeometry args={[0.0565, 0.0565, 0.012, 14]} />
          <meshStandardMaterial map={plasticTex} color={item.color} roughness={0.76} />
        </mesh>
      ))}
      {/* Nhãn giấy in rõ mã Lô K-00 / Lô K-09 */}
      <mesh position={[0, 0.132, 0]}>
        <cylinderGeometry args={[0.0555, 0.057, 0.105, 16, 1, true]} />
        <meshStandardMaterial map={labelTex} roughness={0.88} />
      </mesh>
      {/* Vai chai vát thuôn lên cổ */}
      <mesh position={[0, 0.275, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.051, 0.042, 14]} />
        <meshStandardMaterial
          map={plasticTex}
          color={item.color}
          roughness={0.76}
          emissive={hoverEmissive}
          emissiveIntensity={hoverIntensity}
        />
      </mesh>
      {/* Cổ chai & Vòng đai niêm phong */}
      <mesh position={[0, 0.304, 0]}>
        <cylinderGeometry args={[0.023, 0.025, 0.022, 12]} />
        <meshStandardMaterial color={item.color} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.312, 0]}>
        <cylinderGeometry args={[0.0275, 0.0275, 0.008, 12]} />
        <meshStandardMaterial color={accent} roughness={0.75} />
      </mesh>
      {/* Nắp niêm phong giật cấp */}
      <mesh position={[0, 0.33, 0]} castShadow>
        <cylinderGeometry args={[0.0265, 0.0265, 0.028, 12]} />
        <meshStandardMaterial color={accent} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.345, 0]}>
        <cylinderGeometry args={[0.023, 0.025, 0.006, 12]} />
        <meshStandardMaterial color={accent} roughness={0.78} />
      </mesh>
    </group>
  );
}

function OldRadioProp({ item }: { item: TestItemDefinition }) {
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const radioFrequency = useGameStore((s) => s.radioFrequency);
  const isHovered = hoveredId === item.id;
  const locked945 = Math.abs(radioFrequency - TEST_DB.radioConfig.targetFreq) <= 0.3;

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const [w, h, d] = item.dimensions;

  const footH = 0.012;
  const bodyCenterY = footH + h / 2;
  const dialW = w * 0.82;
  const freqRatio = THREE.MathUtils.clamp((radioFrequency - 88) / 20, 0, 1);
  const needleX = (freqRatio - 0.5) * (dialW * 0.86);

  const hoverEmissive = isHovered ? '#5c4626' : '#000000';
  const hoverIntensity = isHovered ? 0.55 : 0;

  return (
    <group
      position={item.initialPosition}
      rotation={[0, 0.15, 0]}
      userData={{
        interactTarget: {
          id: item.id,
          label: item.name,
          actionHint: `Nhấn [E] để dò tần số ${item.name} (${radioFrequency.toFixed(1)} MHz)`,
          kind: 'open_radio',
        },
      }}
    >
      {/* 4 Chân đế cao su nâng thân máy khỏi mặt bàn */}
      {[
        [-w * 0.38, -d * 0.34],
        [w * 0.38, -d * 0.34],
        [-w * 0.38, d * 0.34],
        [w * 0.38, d * 0.34],
      ].map(([fx, fz], idx) => (
        <mesh key={idx} position={[fx, footH / 2, fz]}>
          <cylinderGeometry args={[0.016, 0.018, footH, 8]} />
          <meshStandardMaterial color="#22252a" roughness={0.92} />
        </mesh>
      ))}

      {/* Thân vỏ gỗ chính */}
      <mesh position={[0, bodyCenterY, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          map={woodTex}
          color={item.color}
          roughness={0.86}
          emissive={hoverEmissive}
          emissiveIntensity={hoverIntensity}
        />
      </mesh>

      {/* Viền khung gỗ giật cấp bao quanh mặt tiền tạo độ sâu hốc mặt máy */}
      {/* Nẹp trên & dưới mặt trước */}
      <mesh position={[0, footH + h - 0.01, d / 2 + 0.007]}>
        <boxGeometry args={[w + 0.008, 0.022, 0.014]} />
        <meshStandardMaterial map={woodTex} color="#473629" roughness={0.88} />
      </mesh>
      <mesh position={[0, footH + 0.01, d / 2 + 0.007]}>
        <boxGeometry args={[w + 0.008, 0.022, 0.014]} />
        <meshStandardMaterial map={woodTex} color="#473629" roughness={0.88} />
      </mesh>
      {/* Nẹp trái & phải mặt trước */}
      <mesh position={[-w / 2 + 0.01, bodyCenterY, d / 2 + 0.007]}>
        <boxGeometry args={[0.022, h, 0.014]} />
        <meshStandardMaterial map={woodTex} color="#473629" roughness={0.88} />
      </mesh>
      <mesh position={[w / 2 - 0.01, bodyCenterY, d / 2 + 0.007]}>
        <boxGeometry args={[0.022, h, 0.014]} />
        <meshStandardMaterial map={woodTex} color="#473629" roughness={0.88} />
      </mesh>

      {/* 4 Ốp bo góc kim loại xước ở 4 cạnh đứng */}
      {[
        [-w / 2 - 0.002, -d / 2 - 0.002],
        [w / 2 + 0.002, -d / 2 - 0.002],
        [-w / 2 - 0.002, d / 2 + 0.002],
        [w / 2 + 0.002, d / 2 + 0.002],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, bodyCenterY, cz]}>
          <boxGeometry args={[0.018, h + 0.006, 0.018]} />
          <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.62} metalness={0.46} />
        </mesh>
      ))}

      {/* Mặt tấm điều khiển âm phía trong mặt tiền */}
      <mesh position={[0, bodyCenterY, d / 2 + 0.002]}>
        <boxGeometry args={[w - 0.036, h - 0.036, 0.004]} />
        <meshStandardMaterial map={metalTex} color="#262a2e" roughness={0.82} metalness={0.22} />
      </mesh>

      {/* Hốc lưới loa nổi 3D (nền tối + khung viền + 5 thanh nan ngang) */}
      <group position={[-w * 0.14, footH + h * 0.38, d / 2 + 0.006]}>
        {/* Nền màng loa tối */}
        <mesh>
          <boxGeometry args={[w * 0.52, h * 0.52, 0.004]} />
          <meshStandardMaterial color="#181a1d" roughness={0.94} />
        </mesh>
        {/* 5 Thanh nan lưới loa nổi */}
        {[-0.4, -0.2, 0, 0.2, 0.4].map((ratio, idx) => (
          <mesh key={idx} position={[0, ratio * h * 0.44, 0.005]}>
            <boxGeometry args={[w * 0.51, 0.007, 0.006]} />
            <meshStandardMaterial map={metalTex} color="#585f66" roughness={0.62} metalness={0.44} />
          </mesh>
        ))}
        {/* Thanh nẹp đứng giữa mặt loa */}
        <mesh position={[0, 0, 0.006]}>
          <boxGeometry args={[0.008, h * 0.5, 0.006]} />
          <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.56} metalness={0.48} />
        </mesh>
      </group>

      {/* Cụm thang dò tần số có khung viền & kim đỏ trượt theo tần số thực */}
      <group position={[0, footH + h * 0.78, d / 2 + 0.007]}>
        {/* Khung viền cửa sổ tần số */}
        <mesh>
          <boxGeometry args={[dialW + 0.016, 0.048, 0.006]} />
          <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.6} metalness={0.45} />
        </mesh>
        {/* Mặt băng tần phát sáng ấm (chuyển xanh khi khóa 94.5 MHz) */}
        <mesh position={[0, 0, 0.004]}>
          <planeGeometry args={[dialW, 0.034]} />
          <meshStandardMaterial
            color="#f5deb3"
            emissive={locked945 ? '#52e088' : '#e0a94f'}
            emissiveIntensity={locked945 ? 1.4 : 0.75}
            roughness={0.78}
          />
        </mesh>
        {/* Vạch chia ngang mờ trên băng tần */}
        <mesh position={[0, -0.004, 0.005]}>
          <boxGeometry args={[dialW * 0.9, 0.0025, 0.001]} />
          <meshStandardMaterial color="#3b2f22" roughness={0.9} />
        </mesh>
        {/* Kim chỉ tần số màu đỏ trượt trực tiếp theo radioFrequency */}
        <mesh position={[needleX, 0, 0.006]}>
          <boxGeometry args={[0.0045, 0.032, 0.003]} />
          <meshStandardMaterial color="#c94436" roughness={0.7} />
        </mesh>
      </group>

      {/* Hai núm vặn analog giật cấp (đế + thân núm + vạch chỉ hướng) */}
      {[footH + h * 0.48, footH + h * 0.22].map((ny, idx) => (
        <group key={idx} position={[w * 0.31, ny, d / 2 + 0.006]}>
          {/* Vòng đế ốp núm */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.027, 0.029, 0.006, 12]} />
            <meshStandardMaterial map={metalTex} color="#3c4248" roughness={0.6} metalness={0.48} />
          </mesh>
          {/* Thân núm vặn đồng mờ */}
          <mesh position={[0, 0, 0.011]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.021, 0.023, 0.02, 12]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.5} />
          </mesh>
          {/* Vạch định vị trên mặt núm */}
          <mesh position={[0, 0.009, 0.022]}>
            <boxGeometry args={[0.004, 0.012, 0.003]} />
            <meshStandardMaterial color="#232528" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Đèn báo nguồn nhỏ & Công tắc gạt */}
      <mesh position={[w * 0.22, footH + h * 0.62, d / 2 + 0.007]}>
        <sphereGeometry args={[0.006, 8, 8]} />
        <meshStandardMaterial
          color={locked945 ? '#6ee7a0' : '#f2b85c'}
          emissive={locked945 ? '#52e088' : '#e09b3d'}
          emissiveIntensity={1.2}
        />
      </mesh>
      <mesh position={[w * 0.35, footH + h * 0.62, d / 2 + 0.011]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[0.0035, 0.0045, 0.016, 8]} />
        <meshStandardMaterial map={metalTex} color="#9aa3ac" roughness={0.52} metalness={0.55} />
      </mesh>

      {/* Quai xách kim loại gập trên đỉnh máy */}
      <group position={[0, footH + h, 0]}>
        {[-w * 0.34, w * 0.34].map((hx, idx) => (
          <group key={idx} position={[hx, 0, 0]}>
            <mesh position={[0, 0.008, 0]}>
              <boxGeometry args={[0.022, 0.016, 0.024]} />
              <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.6} metalness={0.48} />
            </mesh>
            <mesh position={[0, 0.032, 0]}>
              <boxGeometry args={[0.008, 0.044, 0.01]} />
              <meshStandardMaterial map={metalTex} color="#7c858e" roughness={0.55} metalness={0.52} />
            </mesh>
          </group>
        ))}
        {/* Thanh tay cầm bọc nhựa nhám */}
        <mesh position={[0, 0.054, 0]}>
          <boxGeometry args={[w * 0.72, 0.014, 0.018]} />
          <meshStandardMaterial color="#34383d" roughness={0.84} />
        </mesh>
      </group>

      {/* Ăng-ten rút 2 khúc có khớp xoay & đầu bi */}
      <group position={[-w * 0.38, footH + h, -d * 0.28]}>
        <mesh position={[0, 0.009, 0]}>
          <cylinderGeometry args={[0.013, 0.015, 0.018, 10]} />
          <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.58} metalness={0.5} />
        </mesh>
        <group rotation={[0, 0, -0.26]}>
          {/* Khúc dưới */}
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.007, 0.0085, 0.24, 8]} />
            <meshStandardMaterial map={metalTex} color="#8f98a1" roughness={0.52} metalness={0.56} />
          </mesh>
          {/* Khúc trên mảnh hơn */}
          <mesh position={[0, 0.32, 0]}>
            <cylinderGeometry args={[0.0045, 0.0055, 0.22, 8]} />
            <meshStandardMaterial map={metalTex} color="#adb6bf" roughness={0.5} metalness={0.58} />
          </mesh>
          {/* Đầu bi ăng-ten */}
          <mesh position={[0, 0.435, 0]}>
            <sphereGeometry args={[0.008, 8, 8]} />
            <meshStandardMaterial map={metalTex} color="#c4ccd4" roughness={0.5} metalness={0.58} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function StandingLampProp({ item }: { item: TestItemDefinition }) {
  const deskLampOn = useGameStore((s) => s.deskLampOn);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const isHovered = hoveredId === item.id;
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const hoverEmissive = isHovered ? '#5c4626' : '#000000';
  const hoverIntensity = isHovered ? 0.55 : 0;

  return (
    <RigidBody type="fixed" position={item.initialPosition} colliders={false}>
      <CuboidCollider args={[0.18, 0.79, 0.18]} position={[0, 0.79, 0]} />

      <group
        userData={{
          interactTarget: {
            id: item.id,
            label: item.name,
            actionHint: `Nhấn [E] để ${deskLampOn ? 'tắt' : 'bật'} ${item.name}`,
            kind: 'toggle_lamp',
          },
        }}
      >
        {/* Đế sắt đúc giật 2 tầng + cổ trụ giữ ống */}
        <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.205, 0.22, 0.04, 16]} />
          <meshStandardMaterial
            map={metalTex}
            color="#353a40"
            roughness={0.74}
            metalness={0.38}
            emissive={hoverEmissive}
            emissiveIntensity={hoverIntensity}
          />
        </mesh>
        <mesh position={[0, 0.052, 0]} receiveShadow>
          <cylinderGeometry args={[0.13, 0.17, 0.028, 14]} />
          <meshStandardMaterial
            map={metalTex}
            color={item.color}
            roughness={0.7}
            metalness={0.42}
            emissive={hoverEmissive}
            emissiveIntensity={hoverIntensity}
          />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.042, 0.052, 0.055, 12]} />
          <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.62} metalness={0.48} />
        </mesh>

        {/* Thân trụ đèn 2 đoạn có khớp khóa chiều cao ở giữa */}
        <mesh position={[0, 0.44, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.032, 0.72, 10]} />
          <meshStandardMaterial map={metalTex} color={item.color} roughness={0.72} metalness={0.38} />
        </mesh>
        {/* Khớp vòng khóa đồng mờ giữa trụ */}
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.048, 12]} />
          <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.56} metalness={0.5} />
        </mesh>
        {/* Đoạn ống trên mảnh hơn */}
        <mesh position={[0, 1.16, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.022, 0.7, 10]} />
          <meshStandardMaterial map={metalTex} color="#545c65" roughness={0.66} metalness={0.44} />
        </mesh>

        {/* Khớp cổ ngỗng & ốc siết trên đỉnh trụ */}
        <group position={[0, 1.52, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 10]} />
            <meshStandardMaterial map={metalTex} color="#3b4148" roughness={0.64} metalness={0.46} />
          </mesh>
          <mesh position={[0, 0, 0.038]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.018, 8]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.52} />
          </mesh>
          {/* Tay đòn ngang nối sang chụp đèn */}
          <mesh position={[-0.075, 0.02, 0]} rotation={[0, 0, -0.22]}>
            <cylinderGeometry args={[0.014, 0.014, 0.16, 8]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.66} metalness={0.44} />
          </mesh>
        </group>

        {/* Chụp đèn công nghiệp giật cấp có khe tản nhiệt & viền chóa */}
        <group position={[-0.16, 1.49, 0]} rotation={[0, 0, 0.45]}>
          {/* Gờ tản nhiệt phía trên lưng chụp */}
          <mesh position={[0, 0.046, 0]}>
            <boxGeometry args={[0.26, 0.028, 0.11]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.68} metalness={0.42} />
          </mesh>
          {/* Thân vỏ chụp đèn chính */}
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.07, 0.17]} />
            <meshStandardMaterial
              map={metalTex}
              color="#343940"
              roughness={0.72}
              metalness={0.38}
              emissive={hoverEmissive}
              emissiveIntensity={hoverIntensity}
            />
          </mesh>
          {/* Vành viền dưới miệng chụp */}
          <mesh position={[0, -0.036, 0]}>
            <boxGeometry args={[0.41, 0.014, 0.195]} />
            <meshStandardMaterial map={metalTex} color="#4c535c" roughness={0.65} metalness={0.44} />
          </mesh>
          {/* Bóng đèn LED/tuýp ấm âm bên trong chóa */}
          <mesh position={[0, -0.04, 0]}>
            <boxGeometry args={[0.32, 0.018, 0.11]} />
            <meshStandardMaterial
              color="#fff2d6"
              emissive={deskLampOn ? '#ffc46b' : '#1c1c1c'}
              emissiveIntensity={deskLampOn ? 2.2 : 0}
            />
          </mesh>
        </group>

        {/* Đèn điểm ấm không castShadow để bảo toàn 60fps trên card tích hợp */}
        {deskLampOn && (
          <pointLight
            position={[-0.3, 1.38, 0]}
            color="#ffc875"
            intensity={5.5}
            distance={5.2}
            decay={1.8}
          />
        )}
      </group>
    </RigidBody>
  );
}

export function CluesAndDevicesGroup() {
  const [tx, ty, tz] = TEST_DB.fixtures.inspectionTablePosition;
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const bottles = TEST_DB.cluesAndDevices.filter((i) => i.category === 'clue_inspect');
  const radio = TEST_DB.cluesAndDevices.find((i) => i.category === 'device_radio');
  const lamp = TEST_DB.cluesAndDevices.find((i) => i.category === 'device_lamp');

  const tableW = 1.9;
  const tableD = 0.96;

  return (
    <group>
      {/* Bàn Gỗ Kiểm Chứng đặt Chai nước Lô K-00, K-09 và Radio (mặt trên giữ đúng y = 0.84) */}
      <RigidBody type="fixed" position={[tx, ty, tz]} colliders={false}>
        <CuboidCollider args={[0.95, 0.42, 0.48]} position={[0, 0.42, 0]} />

        <StaticChunk>
        {/* Mặt bàn gỗ 2 lớp giật cấp (mặt trên y = 0.84 khớp đồ vật đặt trên bàn) */}
        <mesh position={[0, 0.822, 0]} castShadow receiveShadow>
          <boxGeometry args={[tableW, 0.036, tableD]} />
          <meshStandardMaterial map={woodTex} color="#634f3f" roughness={0.86} />
        </mesh>
        {/* Lớp nẹp viền vát dưới mặt bàn */}
        <mesh position={[0, 0.794, 0]} receiveShadow>
          <boxGeometry args={[tableW - 0.04, 0.022, tableD - 0.04]} />
          <meshStandardMaterial map={woodTex} color="#4c3c2f" roughness={0.89} />
        </mesh>
        {/* 2 Đường chỉ rãnh ghép ván trên mặt bàn */}
        {[-0.16, 0.16].map((sz, idx) => (
          <mesh key={idx} position={[0, 0.8405, sz]}>
            <boxGeometry args={[tableW - 0.04, 0.002, 0.006]} />
            <meshStandardMaterial color="#3c2e24" roughness={0.94} />
          </mesh>
        ))}

        {/* 4 Ốp bo góc kim loại xước ở 4 góc mặt bàn */}
        {[
          [-tableW / 2 + 0.02, -tableD / 2 + 0.02],
          [tableW / 2 - 0.02, -tableD / 2 + 0.02],
          [-tableW / 2 + 0.02, tableD / 2 - 0.02],
          [tableW / 2 - 0.02, tableD / 2 - 0.02],
        ].map(([bx, bz], idx) => (
          <mesh key={idx} position={[bx, 0.822, bz]}>
            <boxGeometry args={[0.056, 0.042, 0.056]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.62} metalness={0.46} />
          </mesh>
        ))}

        {/* Khung yếm bàn 4 phía kết nối chắc chắn với 4 chân */}
        <mesh position={[0, 0.735, -0.38]} receiveShadow>
          <boxGeometry args={[1.64, 0.095, 0.035]} />
          <meshStandardMaterial map={woodTex} color="#4f3e31" roughness={0.89} />
        </mesh>
        <mesh position={[0, 0.735, 0.38]} receiveShadow>
          <boxGeometry args={[1.64, 0.095, 0.035]} />
          <meshStandardMaterial map={woodTex} color="#4f3e31" roughness={0.89} />
        </mesh>
        <mesh position={[-0.84, 0.735, 0]} receiveShadow>
          <boxGeometry args={[0.035, 0.095, 0.72]} />
          <meshStandardMaterial map={woodTex} color="#4a3a2e" roughness={0.89} />
        </mesh>
        <mesh position={[0.84, 0.735, 0]} receiveShadow>
          <boxGeometry args={[0.035, 0.095, 0.72]} />
          <meshStandardMaterial map={woodTex} color="#4a3a2e" roughness={0.89} />
        </mesh>

        {/* 4 Chân gỗ + Ke sắt góc trên + Ống đế sắt chống ẩm sát sàn */}
        {[
          [-0.84, -0.38],
          [0.84, -0.38],
          [-0.84, 0.38],
          [0.84, 0.38],
        ].map(([lx, lz], idx) => (
          <group key={idx} position={[lx, 0, lz]}>
            {/* Thân chân bàn */}
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.076, 0.72, 0.076]} />
              <meshStandardMaterial map={woodTex} color="#47382c" roughness={0.9} />
            </mesh>
            {/* Vòng đai sắt ốp đầu chân sát yếm */}
            <mesh position={[0, 0.735, 0]}>
              <boxGeometry args={[0.084, 0.065, 0.084]} />
              <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.64} metalness={0.44} />
            </mesh>
            {/* Đế chân bọc sắt sát sàn */}
            <mesh position={[0, 0.032, 0]} receiveShadow>
              <boxGeometry args={[0.084, 0.064, 0.084]} />
              <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.66} metalness={0.42} />
            </mesh>
          </group>
        ))}

        {/* Khung giằng ngang chữ H liên kết 4 chân ở tầm thấp */}
        <mesh position={[-0.84, 0.2, 0]} receiveShadow>
          <boxGeometry args={[0.045, 0.05, 0.72]} />
          <meshStandardMaterial map={woodTex} color="#45362b" roughness={0.9} />
        </mesh>
        <mesh position={[0.84, 0.2, 0]} receiveShadow>
          <boxGeometry args={[0.045, 0.05, 0.72]} />
          <meshStandardMaterial map={woodTex} color="#45362b" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.2, 0]} receiveShadow>
          <boxGeometry args={[1.64, 0.05, 0.055]} />
          <meshStandardMaterial map={woodTex} color="#45362b" roughness={0.9} />
        </mesh>
        </StaticChunk>
      </RigidBody>

      {bottles.map((b) => (
        <ClueBottleProp key={b.id} item={b} />
      ))}
      {radio && <OldRadioProp item={radio} />}
      {lamp && <StandingLampProp item={lamp} />}
    </group>
  );
}
