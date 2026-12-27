import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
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
      {/* Thân chai nước khoáng 500ml */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.052, 0.056, 0.25, 14]} />
        <meshStandardMaterial
          map={plasticTex}
          color={item.color}
          roughness={0.72}
          emissive={isHovered ? '#66522e' : '#000000'}
          emissiveIntensity={isHovered ? 0.6 : 0}
        />
      </mesh>
      {/* Nhãn giấy in rõ mã Lô K-00 / Lô K-09 */}
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.055, 0.057, 0.105, 16, 1, true]} />
        <meshStandardMaterial map={labelTex} roughness={0.88} />
      </mesh>
      {/* Cổ chai & Nắp niêm phong phân biệt màu */}
      <mesh position={[0, 0.29, 0]} castShadow>
        <cylinderGeometry args={[0.024, 0.038, 0.055, 12]} />
        <meshStandardMaterial color={item.color} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.33, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 0.032, 12]} />
        <meshStandardMaterial color={item.accentColor ?? '#c95b42'} roughness={0.68} />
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
      {/* Thân máy Radio bán dẫn */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          map={woodTex}
          color={item.color}
          roughness={0.85}
          emissive={isHovered ? '#5c4626' : '#000000'}
          emissiveIntensity={isHovered ? 0.55 : 0}
        />
      </mesh>
      {/* Mặt lưới loa & Thang tần số phát sáng nhẹ */}
      <mesh position={[-0.05, h * 0.45, d / 2 + 0.004]}>
        <planeGeometry args={[w * 0.54, h * 0.56]} />
        <meshStandardMaterial map={metalTex} color="#282a2e" roughness={0.82} />
      </mesh>
      <mesh position={[0, h * 0.82, d / 2 + 0.005]}>
        <planeGeometry args={[w * 0.84, 0.038]} />
        <meshStandardMaterial
          color="#f5deb3"
          emissive={locked945 ? '#52e088' : '#e0a94f'}
          emissiveIntensity={locked945 ? 1.4 : 0.75}
        />
      </mesh>
      {/* Hai núm vặn analog */}
      {[0.14, 0.07].map((ny, idx) => (
        <mesh key={idx} position={[w * 0.34, ny, d / 2 + 0.014]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.024, 0.024, 0.026, 12]} />
          <meshStandardMaterial map={metalTex} color="#c2b28f" roughness={0.55} metalness={0.5} />
        </mesh>
      ))}
      {/* Ăng-ten rút nghiêng */}
      <mesh position={[-w * 0.38, h + 0.18, -d * 0.3]} rotation={[0, 0, -0.28]}>
        <cylinderGeometry args={[0.005, 0.008, 0.44, 8]} />
        <meshStandardMaterial map={metalTex} color="#b8c0c8" roughness={0.4} metalness={0.7} />
      </mesh>
    </group>
  );
}

function StandingLampProp({ item }: { item: TestItemDefinition }) {
  const deskLampOn = useGameStore((s) => s.deskLampOn);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const isHovered = hoveredId === item.id;
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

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
        {/* Đế tròn & Thân đèn sắt sơn tĩnh điện */}
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.19, 0.21, 0.06, 14]} />
          <meshStandardMaterial
            map={metalTex}
            color={item.color}
            roughness={0.72}
            metalness={0.38}
            emissive={isHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={isHovered ? 0.55 : 0}
          />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 1.46, 10]} />
          <meshStandardMaterial map={metalTex} color={item.color} roughness={0.72} metalness={0.38} />
        </mesh>
        {/* Chụp đèn nghiêng chiếu xuống mặt bàn đối chứng */}
        <group position={[-0.14, 1.5, 0]} rotation={[0, 0, 0.45]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.07, 0.16]} />
            <meshStandardMaterial map={metalTex} color="#343940" roughness={0.74} metalness={0.35} />
          </mesh>
          <mesh position={[0, -0.036, 0]}>
            <boxGeometry args={[0.32, 0.022, 0.11]} />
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

  const bottles = TEST_DB.cluesAndDevices.filter((i) => i.category === 'clue_inspect');
  const radio = TEST_DB.cluesAndDevices.find((i) => i.category === 'device_radio');
  const lamp = TEST_DB.cluesAndDevices.find((i) => i.category === 'device_lamp');

  return (
    <group>
      {/* Bàn Gỗ Kiểm Chứng đặt Chai nước Lô K-00, K-09 và Radio */}
      <RigidBody type="fixed" position={[tx, ty, tz]} colliders={false}>
        <CuboidCollider args={[0.95, 0.42, 0.48]} position={[0, 0.42, 0]} />
        <mesh position={[0, 0.81, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.06, 0.96]} />
          <meshStandardMaterial map={woodTex} color="#5e4b3c" roughness={0.86} />
        </mesh>
        {[
          [-0.84, -0.38],
          [0.84, -0.38],
          [-0.84, 0.38],
          [0.84, 0.38],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.39, lz]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 0.78, 0.08]} />
            <meshStandardMaterial map={woodTex} color="#45372c" roughness={0.9} />
          </mesh>
        ))}
      </RigidBody>

      {bottles.map((b) => (
        <ClueBottleProp key={b.id} item={b} />
      ))}
      {radio && <OldRadioProp item={radio} />}
      {lamp && <StandingLampProp item={lamp} />}
    </group>
  );
}
