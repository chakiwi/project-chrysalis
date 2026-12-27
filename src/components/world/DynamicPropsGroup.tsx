import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { TestItemDefinition } from '../../types/game';
import { getMatteSurfaceTexture } from '../../engine/proceduralTextures';
import { playerRuntime } from '../../engine/interactionRegistry';

function DynamicPropItem({ item }: { item: TestItemDefinition }) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const heldDynamicId = useGameStore((s) => s.heldDynamicId);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);

  const isHeld = heldDynamicId === item.id;
  const isHovered = hoveredId === item.id && !isHeld;

  const cardboardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const [w, h, d] = item.dimensions;

  useFrame(() => {
    const rb = bodyRef.current;
    if (!rb) return;

    const store = useGameStore.getState();
    if (store.heldDynamicId !== item.id) {
      rb.setGravityScale(1, false);
      return;
    }

    // Xử lý lệnh Ném [Q / LMB] hoặc Đặt xuống nhẹ nhàng [R / E]
    if (store.pendingThrowAction) {
      const action = store.pendingThrowAction;
      rb.setGravityScale(1, true);

      if (action === 'throw') {
        const dir = playerRuntime.throwDirection;
        rb.setLinvel({ x: dir.x * 11.2, y: dir.y * 9.5 + 1.4, z: dir.z * 11.2 }, true);
        rb.setAngvel({ x: 2.2, y: 1.4, z: -1.8 }, true);
      } else {
        rb.setLinvel(
          {
            x: playerRuntime.forward.x * 0.6,
            y: -0.35,
            z: playerRuntime.forward.z * 0.6,
          },
          true
        );
        rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }

      store.clearHeldAction();
      store.setHeldDynamicId(null);
      return;
    }

    // Kéo mượt vật thể lơ lửng trước mặt nhân vật mà vẫn tôn trọng va chạm Rapier
    rb.setGravityScale(0, true);
    const cur = rb.translation();
    const target = playerRuntime.holdPoint;
    rb.setLinvel(
      {
        x: (target.x - cur.x) * 16,
        y: (target.y - cur.y) * 16,
        z: (target.z - cur.z) * 16,
      },
      true
    );
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
  });

  const interactMeta = useMemo(
    () => ({
      interactTarget: {
        id: item.id,
        label: item.name,
        actionHint: `Nhấn [E] để nhặt ${item.name}`,
        kind: 'pickup_dynamic' as const,
      },
    }),
    [item.id, item.name]
  );

  const highlightEmissive = isHovered ? '#66522e' : '#000000';

  return (
    <RigidBody
      ref={bodyRef}
      type="dynamic"
      colliders={false}
      position={item.initialPosition}
      rotation={item.initialRotation ?? [0, 0, 0]}
      mass={item.mass ?? 2}
      linearDamping={0.65}
      angularDamping={0.8}
      ccd
    >
      <CuboidCollider args={[w / 2, h / 2, d / 2]} friction={0.85} restitution={0.12} />

      <group userData={interactMeta}>
        {item.shape === 'carton_box' && (
          <group>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial
                map={cardboardTex}
                color={item.color}
                roughness={0.9}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.5 : 0}
              />
            </mesh>
            {/* Dải băng keo dán nắp thùng */}
            <mesh position={[0, h / 2 + 0.002, 0]}>
              <boxGeometry args={[w + 0.004, 0.006, 0.075]} />
              <meshStandardMaterial color={item.accentColor ?? '#6e4f32'} roughness={0.75} />
            </mesh>
            {/* Nhãn kho hàng bên hông */}
            <mesh position={[0, 0.02, d / 2 + 0.002]}>
              <planeGeometry args={[w * 0.42, h * 0.34]} />
              <meshStandardMaterial color="#e3dac9" roughness={0.92} />
            </mesh>
          </group>
        )}

        {item.shape === 'water_jug' && (
          <group>
            <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[w * 0.46, w * 0.5, h * 0.82, 14]} />
              <meshStandardMaterial
                map={plasticTex}
                color={item.color}
                roughness={0.78}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.5 : 0}
              />
            </mesh>
            {/* Cổ & Nắp bình 5L */}
            <mesh position={[0, h * 0.43, 0]} castShadow>
              <cylinderGeometry args={[0.048, 0.055, 0.07, 12]} />
              <meshStandardMaterial color={item.accentColor ?? '#285570'} roughness={0.72} />
            </mesh>
            {/* Quai xách */}
            <mesh position={[0.075, h * 0.34, 0]}>
              <boxGeometry args={[0.07, 0.11, 0.03]} />
              <meshStandardMaterial color={item.accentColor ?? '#285570'} roughness={0.78} />
            </mesh>
          </group>
        )}

        {item.shape === 'crowbar' && (
          <group>
            {/* Thân xà beng sơn đỏ lì */}
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.018, 0.018, h * 0.84, 8]} />
              <meshStandardMaterial
                map={metalTex}
                color={item.color}
                roughness={0.62}
                metalness={0.45}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.6 : 0}
              />
            </mesh>
            {/* Đầu móc cong cạy cửa bằng thép xước */}
            <mesh position={[0.038, h * 0.42, 0]} rotation={[0, 0, -0.68]} castShadow>
              <boxGeometry args={[0.11, 0.03, 0.034]} />
              <meshStandardMaterial
                map={metalTex}
                color={item.accentColor ?? '#525860'}
                roughness={0.55}
                metalness={0.58}
              />
            </mesh>
            {/* Đầu dẹp phía dưới */}
            <mesh position={[-0.012, -h * 0.43, 0]} rotation={[0, 0, 0.2]} castShadow>
              <boxGeometry args={[0.032, 0.09, 0.036]} />
              <meshStandardMaterial
                map={metalTex}
                color={item.accentColor ?? '#525860'}
                roughness={0.55}
                metalness={0.58}
              />
            </mesh>
          </group>
        )}
      </group>
    </RigidBody>
  );
}

export function DynamicPropsGroup() {
  return (
    <group>
      {TEST_DB.dynamicProps.map((item) => (
        <DynamicPropItem key={item.id} item={item} />
      ))}
    </group>
  );
}
