import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import { TEST_DB, useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { playerRuntime } from '../../../engine/interactionRegistry';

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
            emissive={isHovered ? '#66522e' : '#000000'}
            emissiveIntensity={isHovered ? 0.52 : 0}
          />
        </mesh>
        <mesh position={[0, h / 2 + 0.002, 0]}>
          <boxGeometry args={[w + 0.004, 0.006, 0.07]} />
          <meshStandardMaterial color="#5e432a" roughness={0.76} />
        </mesh>
      </group>
    </RigidBody>
  );
}

/**
 * Bàn sinh hoạt phòng kho sau: Gồm Radio dò sóng 94.5 MHz + Đèn bàn ấm kế thừa từ Step 1 + Thùng carton vật lý.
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

  return (
    <group>
      {/* Bàn gỗ phòng trực kho sau */}
      <RigidBody type="fixed" position={[3.15, 0, -5.05]} colliders={false}>
        <CuboidCollider args={[0.85, 0.4, 0.42]} position={[0, 0.4, 0]} />
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.7, 0.06, 0.84]} />
          <meshStandardMaterial map={woodTex} color="#5c4838" roughness={0.86} />
        </mesh>
        {[
          [-0.75, -0.34],
          [0.75, -0.34],
          [-0.75, 0.34],
          [0.75, 0.34],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.38, lz]} castShadow>
            <boxGeometry args={[0.07, 0.76, 0.07]} />
            <meshStandardMaterial map={woodTex} color="#423429" roughness={0.9} />
          </mesh>
        ))}
      </RigidBody>

      {/* Máy Radio bán dẫn Chú Lâm đặt trên bàn kho sau */}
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
        <mesh position={[0, 0.12, 0]} castShadow>
          <boxGeometry args={[0.4, 0.24, 0.17]} />
          <meshStandardMaterial
            map={woodTex}
            color="#453930"
            roughness={0.85}
            emissive={radioHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={radioHovered ? 0.55 : 0}
          />
        </mesh>
        <mesh position={[0, 0.19, 0.088]}>
          <planeGeometry args={[0.33, 0.036]} />
          <meshStandardMaterial
            color="#f5deb3"
            emissive={locked945 ? '#52e088' : '#e0a94f'}
            emissiveIntensity={locked945 ? 1.5 : 0.8}
          />
        </mesh>
        <mesh position={[-0.14, 0.38, -0.04]} rotation={[0, 0, -0.26]}>
          <cylinderGeometry args={[0.005, 0.007, 0.38, 8]} />
          <meshStandardMaterial map={metalTex} color="#b8c0c8" metalness={0.65} roughness={0.4} />
        </mesh>
      </group>

      {/* Đèn bàn ấm áp phòng kho (bật/tắt bằng [E], không castShadow tối ưu iGPU) */}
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
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.11, 0.12, 0.04, 12]} />
          <meshStandardMaterial
            map={metalTex}
            color="#3a4047"
            roughness={0.72}
            emissive={lampHovered ? '#5c4626' : '#000000'}
            emissiveIntensity={lampHovered ? 0.55 : 0}
          />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.016, 0.018, 0.38, 8]} />
          <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.72} />
        </mesh>
        <mesh position={[-0.06, 0.42, 0]} rotation={[0, 0, 0.4]}>
          <coneGeometry args={[0.13, 0.16, 12, 1, true]} />
          <meshStandardMaterial
            color="#4a584e"
            emissive={lampOn ? '#ffb85c' : '#000000'}
            emissiveIntensity={lampOn ? 0.45 : 0}
            roughness={0.8}
          />
        </mesh>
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
