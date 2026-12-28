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
  const tapeColor = item.accentColor ?? '#6e4f32';
  const jugAccent = item.accentColor ?? '#285570';
  const steelAccent = item.accentColor ?? '#525860';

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
            {/* Thân thùng carton chính */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial
                map={cardboardTex}
                color={item.color}
                roughness={0.91}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.52 : 0}
              />
            </mesh>
            {/* 2 Cánh nắp gập giật nhẹ ở mặt trên tạo đường rãnh khe giữa */}
            {[-d * 0.245, d * 0.245].map((fz, idx) => (
              <mesh key={idx} position={[0, h / 2 + 0.002, fz]}>
                <boxGeometry args={[w - 0.008, 0.005, d * 0.475]} />
                <meshStandardMaterial
                  map={cardboardTex}
                  color={item.color}
                  roughness={0.9}
                  emissive={highlightEmissive}
                  emissiveIntensity={isHovered ? 0.45 : 0}
                />
              </mesh>
            ))}
            {/* Băng keo dán niêm phong đỉnh nắp & gập mép xuống 2 đầu hông */}
            <mesh position={[0, h / 2 + 0.006, 0]}>
              <boxGeometry args={[w + 0.008, 0.004, 0.072]} />
              <meshStandardMaterial color={tapeColor} roughness={0.76} />
            </mesh>
            {[-w / 2 - 0.003, w / 2 + 0.003].map((tx, idx) => (
              <mesh key={`tape-side-${idx}`} position={[tx, h * 0.36, 0]}>
                <boxGeometry args={[0.004, h * 0.28, 0.072]} />
                <meshStandardMaterial color={tapeColor} roughness={0.76} />
              </mesh>
            ))}
            {/* 2 Khe tay cầm khoét âm bên 2 hông thùng */}
            {[-w / 2 - 0.002, w / 2 + 0.002].map((hx, idx) => (
              <mesh key={`grip-${idx}`} position={[hx, h * 0.14, 0]}>
                <boxGeometry args={[0.005, 0.036, 0.12]} />
                <meshStandardMaterial color="#36281c" roughness={0.94} />
              </mesh>
            ))}
            {/* 2 Dây đai đóng hàng nhựa mảnh ôm quanh thùng */}
            {[-w * 0.28, w * 0.28].map((sx, idx) => (
              <mesh key={`strap-${idx}`} position={[sx, 0, 0]}>
                <boxGeometry args={[0.014, h + 0.012, d + 0.01]} />
                <meshStandardMaterial color="#3c4045" roughness={0.82} />
              </mesh>
            ))}
            {/* Nhãn kho hàng có vạch in & dấu ký hiệu dễ vỡ mặt trước */}
            <group position={[w * 0.12, 0.03, d / 2 + 0.003]}>
              <mesh>
                <planeGeometry args={[w * 0.4, h * 0.34]} />
                <meshStandardMaterial color="#e3dac9" roughness={0.92} />
              </mesh>
              <mesh position={[0, h * 0.07, 0.001]}>
                <boxGeometry args={[w * 0.32, 0.014, 0.001]} />
                <meshStandardMaterial color="#3d352e" roughness={0.9} />
              </mesh>
              <mesh position={[-w * 0.04, -h * 0.02, 0.001]}>
                <boxGeometry args={[w * 0.24, 0.01, 0.001]} />
                <meshStandardMaterial color="#6e6357" roughness={0.9} />
              </mesh>
              <mesh position={[0, -h * 0.09, 0.001]}>
                <boxGeometry args={[w * 0.3, 0.02, 0.001]} />
                <meshStandardMaterial color="#2a2622" roughness={0.9} />
              </mesh>
            </group>
            {/* Dấu mũi tên hướng lên (màu đỏ mờ) ở góc trái mặt trước */}
            <mesh position={[-w * 0.32, -h * 0.24, d / 2 + 0.003]}>
              <boxGeometry args={[0.055, 0.055, 0.002]} />
              <meshStandardMaterial color="#9c4838" roughness={0.9} />
            </mesh>
          </group>
        )}

        {item.shape === 'water_jug' && (
          <group>
            {/* Đế bình bo gờ chống trượt */}
            <mesh position={[0, -h * 0.44, 0]} receiveShadow>
              <cylinderGeometry args={[w * 0.5, w * 0.47, h * 0.1, 16]} />
              <meshStandardMaterial
                map={plasticTex}
                color={item.color}
                roughness={0.8}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.5 : 0}
              />
            </mesh>
            {/* Thân bình nước 5L */}
            <mesh position={[0, -h * 0.07, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[w * 0.48, w * 0.495, h * 0.68, 16]} />
              <meshStandardMaterial
                map={plasticTex}
                color={item.color}
                roughness={0.78}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.5 : 0}
              />
            </mesh>
            {/* 3 Vòng gân tăng cứng đúc quanh thân bình */}
            {[-h * 0.27, -h * 0.07, h * 0.13].map((ry, idx) => (
              <mesh key={idx} position={[0, ry, 0]}>
                <cylinderGeometry args={[w * 0.508, w * 0.508, 0.018, 16]} />
                <meshStandardMaterial
                  map={plasticTex}
                  color={item.color}
                  roughness={0.78}
                  emissive={highlightEmissive}
                  emissiveIntensity={isHovered ? 0.4 : 0}
                />
              </mesh>
            ))}
            {/* Dải tem nhãn thương hiệu nước lọc quanh giữa bình */}
            <mesh position={[0, -h * 0.07, 0]}>
              <cylinderGeometry args={[w * 0.502, w * 0.502, h * 0.24, 16, 1, true]} />
              <meshStandardMaterial color="#d8e3e8" roughness={0.88} />
            </mesh>
            <mesh position={[0, -h * 0.07, 0]}>
              <cylinderGeometry args={[w * 0.504, w * 0.504, h * 0.07, 16, 1, true]} />
              <meshStandardMaterial color={jugAccent} roughness={0.84} />
            </mesh>
            {/* Vai bình thuôn lên cổ */}
            <mesh position={[0, h * 0.32, 0]} castShadow>
              <cylinderGeometry args={[0.052, w * 0.47, h * 0.12, 16]} />
              <meshStandardMaterial
                map={plasticTex}
                color={item.color}
                roughness={0.78}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.5 : 0}
              />
            </mesh>
            {/* Vòng cổ đai giữ quai & Nắp vặn có gân */}
            <mesh position={[0, h * 0.4, 0]}>
              <cylinderGeometry args={[0.058, 0.058, 0.022, 14]} />
              <meshStandardMaterial color={jugAccent} roughness={0.76} />
            </mesh>
            <mesh position={[0, h * 0.445, 0]} castShadow>
              <cylinderGeometry args={[0.048, 0.05, 0.056, 14]} />
              <meshStandardMaterial color={jugAccent} roughness={0.74} />
            </mesh>
            <mesh position={[0, h * 0.476, 0]}>
              <cylinderGeometry args={[0.042, 0.046, 0.01, 14]} />
              <meshStandardMaterial color={jugAccent} roughness={0.78} />
            </mesh>
            {/* Quai xách 3 mảnh (thanh trên + thanh dưới + tay nắm ngoài) */}
            <group position={[0.078, h * 0.345, 0]}>
              <mesh position={[-0.018, 0.042, 0]} rotation={[0, 0, -0.18]}>
                <boxGeometry args={[0.068, 0.022, 0.028]} />
                <meshStandardMaterial color={jugAccent} roughness={0.78} />
              </mesh>
              <mesh position={[-0.012, -0.045, 0]} rotation={[0, 0, 0.25]}>
                <boxGeometry args={[0.062, 0.022, 0.028]} />
                <meshStandardMaterial color={jugAccent} roughness={0.78} />
              </mesh>
              <mesh position={[0.018, 0, 0]}>
                <boxGeometry args={[0.024, 0.1, 0.03]} />
                <meshStandardMaterial color={jugAccent} roughness={0.76} />
              </mesh>
            </group>
          </group>
        )}

        {item.shape === 'crowbar' && (
          <group>
            {/* Thân xà beng thép lục giác sơn đỏ lì */}
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.017, 0.017, h * 0.84, 6]} />
              <meshStandardMaterial
                map={metalTex}
                color={item.color}
                roughness={0.62}
                metalness={0.45}
                emissive={highlightEmissive}
                emissiveIntensity={isHovered ? 0.6 : 0}
              />
            </mesh>
            {/* Tay cầm bọc cao su gân đen nhám ở giữa thân */}
            <mesh position={[0, -h * 0.06, 0]}>
              <cylinderGeometry args={[0.022, 0.022, h * 0.26, 8]} />
              <meshStandardMaterial color="#272b30" roughness={0.9} />
            </mesh>
            {[-h * 0.19, h * 0.07].map((cy, idx) => (
              <mesh key={idx} position={[0, cy, 0]}>
                <cylinderGeometry args={[0.024, 0.024, 0.014, 8]} />
                <meshStandardMaterial map={metalTex} color={steelAccent} roughness={0.56} metalness={0.52} />
              </mesh>
            ))}
            {/* Đầu móc cong cạy cửa bằng thép xước (cổ cong + 2 răng nhổ đinh tách khe) */}
            <mesh position={[0.022, h * 0.43, 0]} rotation={[0, 0, -0.45]} castShadow>
              <boxGeometry args={[0.068, 0.028, 0.032]} />
              <meshStandardMaterial map={metalTex} color={steelAccent} roughness={0.55} metalness={0.56} />
            </mesh>
            {/* 2 Ngạnh chữ V nhổ đinh */}
            {[-0.011, 0.011].map((cz, idx) => (
              <mesh key={idx} position={[0.066, h * 0.405, cz]} rotation={[0, 0, -1.15]} castShadow>
                <boxGeometry args={[0.064, 0.016, 0.012]} />
                <meshStandardMaterial map={metalTex} color="#767e87" roughness={0.52} metalness={0.58} />
              </mesh>
            ))}
            {/* Đầu nạy dẹp vát cạnh phía dưới */}
            <mesh position={[-0.01, -h * 0.43, 0]} rotation={[0, 0, 0.18]} castShadow>
              <boxGeometry args={[0.032, 0.078, 0.038]} />
              <meshStandardMaterial map={metalTex} color={steelAccent} roughness={0.55} metalness={0.56} />
            </mesh>
            <mesh position={[-0.018, -h * 0.475, 0]} rotation={[0, 0, 0.24]}>
              <boxGeometry args={[0.018, 0.032, 0.04]} />
              <meshStandardMaterial map={metalTex} color="#7e8790" roughness={0.5} metalness={0.58} />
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
