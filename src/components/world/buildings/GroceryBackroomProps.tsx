import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { TEST_DB, useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { playerRuntime } from '../../../engine/interactionRegistry';
import { StaticChunk } from '../../../engine/WorldChunkManager';

interface BackroomCrateSpec {
  id: string;
  name: string;
  size: [number, number, number];
  pos: [number, number, number];
  color: string;
}

const BACKROOM_CRATES: BackroomCrateSpec[] = [
  { id: 'grocery_box_01', name: 'Thùng Carton Hàng Tồn #1', size: [0.54, 0.42, 0.48], pos: [-0.75, 0.35, -4.85], color: '#a67f58' },
  { id: 'grocery_box_02', name: 'Thùng Carton Mì Khô #2', size: [0.48, 0.36, 0.44], pos: [-0.72, 0.85, -4.82], color: '#96714c' },
  { id: 'grocery_box_03', name: 'Kiện Hàng Gia Vị #3', size: [0.5, 0.38, 0.46], pos: [-0.1, 0.35, -5.05], color: '#8c6947' },
];

function BackroomDynamicBox({ spec }: { spec: BackroomCrateSpec }) {
  const rbRef = useRef<RapierRigidBody>(null);
  const heldDynamicId = useGameStore((s) => s.heldDynamicId);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);

  const isHeld = heldDynamicId === spec.id;
  const isHovered = hoveredId === spec.id && !isHeld;
  const [w, h, d] = spec.size;

  useFrame(() => {
    const rb = rbRef.current;
    if (!rb) return;
    const store = useGameStore.getState();

    if (store.heldDynamicId !== spec.id) {
      rb.setGravityScale(1, false);
      return;
    }

    if (store.pendingThrowAction) {
      const act = store.pendingThrowAction;
      rb.setGravityScale(1, true);
      if (act === 'throw') {
        const dir = playerRuntime.throwDirection;
        rb.setLinvel({ x: dir.x * 10.8, y: dir.y * 8.8 + 1.2, z: dir.z * 10.8 }, true);
        rb.setAngvel({ x: 2.0, y: 1.2, z: -1.6 }, true);
      } else {
        rb.setLinvel(
          { x: playerRuntime.forward.x * 0.6, y: -0.35, z: playerRuntime.forward.z * 0.6 },
          true
        );
        rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }
      store.clearHeldAction();
      store.setHeldDynamicId(null);
      return;
    }

    rb.setGravityScale(0, true);
    const cur = rb.translation();
    const target = playerRuntime.holdPoint;
    rb.setLinvel(
      { x: (target.x - cur.x) * 16, y: (target.y - cur.y) * 16, z: (target.z - cur.z) * 16 },
      true
    );
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
  });

  const emColor = isHovered ? '#66522e' : '#000000';
  const emInt = isHovered ? 0.52 : 0;

  return (
    <RigidBody
      ref={rbRef}
      type="dynamic"
      position={spec.pos}
      colliders={false}
      mass={2.1}
      linearDamping={0.7}
      angularDamping={0.85}
      ccd
    >
      <CuboidCollider args={[w / 2, h / 2, d / 2]} friction={0.85} />
      <group
        userData={{
          interactTarget: {
            id: spec.id,
            label: spec.name,
            actionHint: `Nhấn [E] để nhặt ${spec.name}`,
            kind: 'pickup_dynamic',
          },
        }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            map={cardTex}
            color={spec.color}
            roughness={0.9}
            emissive={emColor}
            emissiveIntensity={emInt}
          />
        </mesh>
        {/* 2 Cánh nắp gập đỉnh thùng */}
        {[-d * 0.245, d * 0.245].map((fz, idx) => (
          <mesh key={idx} position={[0, h / 2 + 0.002, fz]}>
            <boxGeometry args={[w - 0.008, 0.004, d * 0.475]} />
            <meshStandardMaterial map={cardTex} color={spec.color} roughness={0.9} />
          </mesh>
        ))}
        {/* Băng keo dán nắp & gập mép 2 hông */}
        <mesh position={[0, h / 2 + 0.005, 0]}>
          <boxGeometry args={[w + 0.006, 0.004, 0.068]} />
          <meshStandardMaterial color="#5e432a" roughness={0.76} />
        </mesh>
        {[-w / 2 - 0.003, w / 2 + 0.003].map((tx, idx) => (
          <mesh key={idx} position={[tx, h * 0.36, 0]}>
            <boxGeometry args={[0.004, h * 0.26, 0.068]} />
            <meshStandardMaterial color="#5e432a" roughness={0.76} />
          </mesh>
        ))}
        {/* 2 Khe tay cầm khoét âm & 2 dây đai đóng hàng */}
        {[-w / 2 - 0.002, w / 2 + 0.002].map((hx, idx) => (
          <mesh key={`grip-${idx}`} position={[hx, h * 0.14, 0]}>
            <boxGeometry args={[0.004, 0.034, 0.11]} />
            <meshStandardMaterial color="#36281c" roughness={0.94} />
          </mesh>
        ))}
        {[-w * 0.28, w * 0.28].map((sx, idx) => (
          <mesh key={`strap-${idx}`} position={[sx, 0, 0]}>
            <boxGeometry args={[0.012, h + 0.01, d + 0.008]} />
            <meshStandardMaterial color="#3c4045" roughness={0.82} />
          </mesh>
        ))}
        {/* Nhãn kho hàng mặt trước */}
        <mesh position={[w * 0.12, 0.03, d / 2 + 0.003]}>
          <planeGeometry args={[w * 0.38, h * 0.32]} />
          <meshStandardMaterial color="#e3dac9" roughness={0.92} />
        </mesh>
      </group>
    </RigidBody>
  );
}

/**
 * Bàn sinh hoạt phòng kho sau: Đồng bộ chuẩn chi tiết giật cấp với TestGym (Bàn + Radio + Đèn bàn + Thùng carton).
 */
export function GroceryBackroomProps() {
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const radioFreq = useGameStore((s) => s.radioFrequency);
  const lampOn = useSceneLootStore((s) => Boolean(s.fixtures.backroom_lamp));

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const locked945 = Math.abs(radioFreq - TEST_DB.radioConfig.targetFreq) <= 0.3;
  const radioHovered = hoveredId === 'backroom_radio';
  const lampHovered = hoveredId === 'backroom_lamp';

  const rw = 0.4;
  const rh = 0.24;
  const rd = 0.17;
  const dialW = rw * 0.82;
  const freqRatio = THREE.MathUtils.clamp((radioFreq - 88) / 20, 0, 1);
  const needleX = (freqRatio - 0.5) * (dialW * 0.86);

  return (
    <group>
      {/* Bàn gỗ phòng trực kho sau (giữ đỉnh mặt bàn đúng y = 0.81 khớp Radio & Đèn bàn) */}
      <RigidBody type="fixed" position={[3.15, 0, -5.05]} colliders={false}>
        <CuboidCollider args={[0.85, 0.4, 0.42]} position={[0, 0.4, 0]} />
        <StaticChunk>
        {/* Mặt bàn 2 lớp giật cấp */}
        <mesh position={[0, 0.792, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.7, 0.036, 0.84]} />
          <meshStandardMaterial map={woodTex} color="#5c4838" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.764, 0]} receiveShadow>
          <boxGeometry args={[1.66, 0.022, 0.8]} />
          <meshStandardMaterial map={woodTex} color="#47372a" roughness={0.89} />
        </mesh>
        {/* 4 Bo góc sắt mặt bàn */}
        {[
          [-0.83, -0.4],
          [0.83, -0.4],
          [-0.83, 0.4],
          [0.83, 0.4],
        ].map(([bx, bz], idx) => (
          <mesh key={idx} position={[bx, 0.792, bz]}>
            <boxGeometry args={[0.052, 0.04, 0.052]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.62} metalness={0.46} />
          </mesh>
        ))}
        {/* Khung yếm bàn 4 phía */}
        <mesh position={[0, 0.708, -0.34]}>
          <boxGeometry args={[1.46, 0.088, 0.032]} />
          <meshStandardMaterial map={woodTex} color="#4a392c" roughness={0.89} />
        </mesh>
        <mesh position={[0, 0.708, 0.34]}>
          <boxGeometry args={[1.46, 0.088, 0.032]} />
          <meshStandardMaterial map={woodTex} color="#4a392c" roughness={0.89} />
        </mesh>
        <mesh position={[-0.75, 0.708, 0]}>
          <boxGeometry args={[0.032, 0.088, 0.64]} />
          <meshStandardMaterial map={woodTex} color="#45362a" roughness={0.89} />
        </mesh>
        <mesh position={[0.75, 0.708, 0]}>
          <boxGeometry args={[0.032, 0.088, 0.64]} />
          <meshStandardMaterial map={woodTex} color="#45362a" roughness={0.89} />
        </mesh>
        {/* 4 Chân bàn + đế sắt chống ẩm */}
        {[
          [-0.75, -0.34],
          [0.75, -0.34],
          [-0.75, 0.34],
          [0.75, 0.34],
        ].map(([lx, lz], idx) => (
          <group key={idx} position={[lx, 0, lz]}>
            <mesh position={[0, 0.405, 0]} castShadow>
              <boxGeometry args={[0.07, 0.69, 0.07]} />
              <meshStandardMaterial map={woodTex} color="#423429" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <boxGeometry args={[0.078, 0.06, 0.078]} />
              <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.66} metalness={0.42} />
            </mesh>
          </group>
        ))}
        {/* Giằng ngang chữ H nối 4 chân */}
        <mesh position={[-0.75, 0.19, 0]}>
          <boxGeometry args={[0.042, 0.046, 0.64]} />
          <meshStandardMaterial map={woodTex} color="#423429" roughness={0.9} />
        </mesh>
        <mesh position={[0.75, 0.19, 0]}>
          <boxGeometry args={[0.042, 0.046, 0.64]} />
          <meshStandardMaterial map={woodTex} color="#423429" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <boxGeometry args={[1.46, 0.046, 0.05]} />
          <meshStandardMaterial map={woodTex} color="#423429" roughness={0.9} />
        </mesh>
        </StaticChunk>
      </RigidBody>

      {/* Máy Radio bán dẫn Chú Lâm đồng bộ chi tiết giật cấp với TestGym */}
      <group
        position={[2.8, 0.81, -5.02]}
        rotation={[0, -0.18, 0]}
        userData={{
          interactTarget: {
            id: 'backroom_radio',
            label: 'Máy Radio Phòng Kho',
            actionHint: `Nhấn [E] dò sóng Radio (${radioFreq.toFixed(1)} MHz)`,
            kind: 'open_radio',
          },
        }}
      >
        {/* 4 Chân cao su */}
        {[
          [-rw * 0.38, -rd * 0.34],
          [rw * 0.38, -rd * 0.34],
          [-rw * 0.38, rd * 0.34],
          [rw * 0.38, rd * 0.34],
        ].map(([fx, fz], idx) => (
          <mesh key={idx} position={[fx, 0.006, fz]}>
            <cylinderGeometry args={[0.015, 0.016, 0.012, 8]} />
            <meshStandardMaterial color="#22252a" roughness={0.92} />
          </mesh>
        ))}
        {/* Thân vỏ gỗ chính */}
        <mesh position={[0, 0.012 + rh / 2, 0]} castShadow>
          <boxGeometry args={[rw, rh, rd]} />
          <meshStandardMaterial
            map={woodTex}
            color="#453930"
            roughness={0.85}
            emissive={radioHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={radioHovered ? 0.55 : 0}
          />
        </mesh>
        {/* Khung viền mặt tiền tạo hốc sâu */}
        <mesh position={[0, 0.012 + rh - 0.01, rd / 2 + 0.006]}>
          <boxGeometry args={[rw + 0.008, 0.02, 0.012]} />
          <meshStandardMaterial map={woodTex} color="#3b2f26" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.022, rd / 2 + 0.006]}>
          <boxGeometry args={[rw + 0.008, 0.02, 0.012]} />
          <meshStandardMaterial map={woodTex} color="#3b2f26" roughness={0.88} />
        </mesh>
        <mesh position={[-rw / 2 + 0.01, 0.012 + rh / 2, rd / 2 + 0.006]}>
          <boxGeometry args={[0.02, rh, 0.012]} />
          <meshStandardMaterial map={woodTex} color="#3b2f26" roughness={0.88} />
        </mesh>
        <mesh position={[rw / 2 - 0.01, 0.012 + rh / 2, rd / 2 + 0.006]}>
          <boxGeometry args={[0.02, rh, 0.012]} />
          <meshStandardMaterial map={woodTex} color="#3b2f26" roughness={0.88} />
        </mesh>
        {/* Tấm mặt điều khiển tối & lưới loa 5 nan nổi */}
        <mesh position={[0, 0.012 + rh / 2, rd / 2 + 0.002]}>
          <boxGeometry args={[rw - 0.036, rh - 0.036, 0.004]} />
          <meshStandardMaterial map={metalTex} color="#24282c" roughness={0.82} />
        </mesh>
        <group position={[-rw * 0.14, 0.012 + rh * 0.38, rd / 2 + 0.006]}>
          <mesh>
            <boxGeometry args={[rw * 0.52, rh * 0.5, 0.004]} />
            <meshStandardMaterial color="#181a1d" roughness={0.94} />
          </mesh>
          {[-0.36, -0.18, 0, 0.18, 0.36].map((r, idx) => (
            <mesh key={idx} position={[0, r * rh * 0.44, 0.004]}>
              <boxGeometry args={[rw * 0.5, 0.006, 0.005]} />
              <meshStandardMaterial map={metalTex} color="#585f66" roughness={0.62} metalness={0.44} />
            </mesh>
          ))}
        </group>
        {/* Cửa sổ băng tần có khung & kim đỏ trượt theo tần số thực */}
        <group position={[0, 0.012 + rh * 0.78, rd / 2 + 0.007]}>
          <mesh>
            <boxGeometry args={[dialW + 0.014, 0.044, 0.006]} />
            <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.6} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.004]}>
            <planeGeometry args={[dialW, 0.032]} />
            <meshStandardMaterial
              color="#f5deb3"
              emissive={locked945 ? '#52e088' : '#e0a94f'}
              emissiveIntensity={locked945 ? 1.5 : 0.8}
            />
          </mesh>
          <mesh position={[needleX, 0, 0.006]}>
            <boxGeometry args={[0.004, 0.03, 0.003]} />
            <meshStandardMaterial color="#c94436" roughness={0.7} />
          </mesh>
        </group>
        {/* 2 Núm vặn analog */}
        {[0.012 + rh * 0.48, 0.012 + rh * 0.22].map((ny, idx) => (
          <mesh key={idx} position={[rw * 0.31, ny, rd / 2 + 0.014]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.022, 0.018, 12]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.5} />
          </mesh>
        ))}
        {/* Quai xách gập trên đỉnh */}
        <mesh position={[0, 0.012 + rh + 0.044, 0]}>
          <boxGeometry args={[rw * 0.68, 0.012, 0.016]} />
          <meshStandardMaterial color="#34383d" roughness={0.84} />
        </mesh>
        {[-rw * 0.32, rw * 0.32].map((hx, idx) => (
          <mesh key={idx} position={[hx, 0.012 + rh + 0.022, 0]}>
            <boxGeometry args={[0.008, 0.04, 0.01]} />
            <meshStandardMaterial map={metalTex} color="#7c858e" roughness={0.55} metalness={0.5} />
          </mesh>
        ))}
        {/* Ăng-ten 2 khúc có đầu bi */}
        <group position={[-0.14, 0.012 + rh, -0.04]} rotation={[0, 0, -0.26]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.0065, 0.008, 0.2, 8]} />
            <meshStandardMaterial map={metalTex} color="#9aa3ac" metalness={0.56} roughness={0.52} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.0045, 0.0055, 0.18, 8]} />
            <meshStandardMaterial map={metalTex} color="#b8c0c8" metalness={0.58} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.375, 0]}>
            <sphereGeometry args={[0.0075, 8, 8]} />
            <meshStandardMaterial map={metalTex} color="#c4ccd4" metalness={0.58} roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* Đèn bàn ấm áp phòng kho (đế 2 tầng + khớp xoay + chóa có viền & bóng phát sáng) */}
      <group
        position={[3.62, 0.81, -5.08]}
        userData={{
          interactTarget: {
            id: 'backroom_lamp',
            label: 'Đèn Bàn Phòng Kho',
            actionHint: `Nhấn [E] để ${lampOn ? 'tắt' : 'bật'} Đèn Bàn Phòng Kho`,
            kind: 'toggle_fixture',
            payload: { fixtureId: 'backroom_lamp' },
          },
        }}
      >
        <mesh position={[0, 0.016, 0]}>
          <cylinderGeometry args={[0.115, 0.125, 0.032, 14]} />
          <meshStandardMaterial
            map={metalTex}
            color="#343a40"
            roughness={0.72}
            metalness={0.38}
            emissive={lampHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={lampHovered ? 0.55 : 0}
          />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.072, 0.095, 0.02, 12]} />
          <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.68} metalness={0.42} />
        </mesh>
        {/* Công tắc bật/tắt nhỏ trên đế đèn */}
        <mesh position={[0.055, 0.036, 0.04]}>
          <boxGeometry args={[0.022, 0.014, 0.028]} />
          <meshStandardMaterial color={lampOn ? '#d98a3b' : '#23272c'} roughness={0.8} />
        </mesh>
        {/* Trụ đèn & khớp cổ đồng */}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.015, 0.018, 0.36, 8]} />
          <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.7} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.036, 8]} />
          <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.5} />
        </mesh>
        {/* Chụp đèn có cổ tản nhiệt & bóng đèn ấm bên trong */}
        <group position={[-0.06, 0.42, 0]} rotation={[0, 0, 0.4]}>
          <mesh position={[0, 0.085, 0]}>
            <cylinderGeometry args={[0.038, 0.048, 0.042, 10]} />
            <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.68} metalness={0.42} />
          </mesh>
          <mesh>
            <coneGeometry args={[0.135, 0.16, 14, 1, true]} />
            <meshStandardMaterial
              color="#4a584e"
              emissive={lampOn ? '#ffb85c' : '#000000'}
              emissiveIntensity={lampOn ? 0.4 : 0}
              roughness={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial
              color="#fff4db"
              emissive={lampOn ? '#ffc46b' : '#262626'}
              emissiveIntensity={lampOn ? 2.2 : 0}
            />
          </mesh>
        </group>
        {lampOn && (
          <pointLight
            position={[-0.08, 0.36, 0.05]}
            color="#ffc46b"
            intensity={4.8}
            distance={5.2}
            decay={1.8}
          />
        )}
      </group>

      {/* Các thùng carton vật lý cầm/ném trong kho */}
      {BACKROOM_CRATES.map((spec) => (
        <BackroomDynamicBox key={spec.id} spec={spec} />
      ))}
    </group>
  );
}
