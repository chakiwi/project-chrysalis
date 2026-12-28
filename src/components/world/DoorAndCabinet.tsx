import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { getMatteSurfaceTexture } from '../../engine/proceduralTextures';
import { TinCanMesh } from './ShelfAndStorables';

export function DoorAndCabinet() {
  const doorDef = TEST_DB.fixtures.door;
  const cabDef = TEST_DB.fixtures.cabinet;

  const doorOpen = useGameStore((s) => s.doorOpen);
  const drawerOpen = useGameStore((s) => s.drawerOpen);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const storableInstances = useGameStore((s) => s.storableInstances);
  const drawerItems = useMemo(
    () => storableInstances.filter((i) => i.insideDrawer),
    [storableInstances]
  );

  const doorBodyRef = useRef<RapierRigidBody>(null);
  const drawerBodyRef = useRef<RapierRigidBody>(null);

  const currentDoorAngle = useRef(0);
  const currentDrawerSlide = useRef(0);

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const [dw, dh, dd] = doorDef.dimensions;
  const [dx, dy, dz] = doorDef.initialPosition;
  const hingeWorldPos = useMemo(() => new THREE.Vector3(dx - dw / 2, dy, dz), [dx, dy, dz, dw]);
  const [cw, ch, cd] = cabDef.dimensions;
  const [cx, cy, cz] = cabDef.initialPosition;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetAngle = doorOpen ? -Math.PI * 0.58 : 0;
    currentDoorAngle.current = THREE.MathUtils.damp(currentDoorAngle.current, targetAngle, 8.5, dt);

    if (doorBodyRef.current) {
      const q = new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, currentDoorAngle.current);
      doorBodyRef.current.setNextKinematicTranslation({ x: hingeWorldPos.x, y: hingeWorldPos.y, z: hingeWorldPos.z });
      doorBodyRef.current.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    }

    const targetSlide = drawerOpen ? 0.38 : 0;
    currentDrawerSlide.current = THREE.MathUtils.damp(currentDrawerSlide.current, targetSlide, 10, dt);

    if (drawerBodyRef.current) {
      drawerBodyRef.current.setNextKinematicTranslation({
        x: cx,
        y: cy + 0.62,
        z: cz + 0.04 + currentDrawerSlide.current,
      });
    }
  });

  const isDoorHovered = hoveredId === doorDef.id;
  const isDrawerHovered = hoveredId === cabDef.id;

  return (
    <group>
      {/* KHUNG CỬA ĐƠN + TƯỜNG NGẮN HAI BÊN ĐỂ TEST VA CHẠM ĐI QUA CỬA */}
      <RigidBody type="fixed" position={[dx, dy, dz]} colliders={false}>
        {/* Cột khung trái, phải & đà ngang trên */}
        <CuboidCollider args={[0.42, dh / 2 + 0.08, 0.11]} position={[-dw / 2 - 0.42, dh / 2 + 0.08, 0]} />
        <CuboidCollider args={[0.42, dh / 2 + 0.08, 0.11]} position={[dw / 2 + 0.42, dh / 2 + 0.08, 0]} />
        <CuboidCollider args={[dw / 2 + 0.84, 0.12, 0.11]} position={[0, dh + 0.12, 0]} />

        {/* Vách ngăn ngắn hai bên khung cửa */}
        <mesh position={[-dw / 2 - 0.42, dh / 2 + 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.84, dh + 0.16, 0.22]} />
          <meshStandardMaterial color="#585e66" roughness={0.92} />
        </mesh>
        <mesh position={[dw / 2 + 0.42, dh / 2 + 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.84, dh + 0.16, 0.22]} />
          <meshStandardMaterial color="#585e66" roughness={0.92} />
        </mesh>
        <mesh position={[0, dh + 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[dw + 1.68, 0.24, 0.24]} />
          <meshStandardMaterial map={woodTex} color="#42352b" roughness={0.88} />
        </mesh>
      </RigidBody>

      {/* CÁNH CỬA XOAY QUANH BẢN LỀ */}
      <RigidBody
        ref={doorBodyRef}
        type="kinematicPosition"
        position={[hingeWorldPos.x, hingeWorldPos.y, hingeWorldPos.z]}
        colliders={false}
      >
        <CuboidCollider args={[dw / 2, dh / 2, dd / 2]} position={[dw / 2, dh / 2, 0]} />
        <group
          position={[dw / 2, dh / 2, 0]}
          userData={{
            interactTarget: {
              id: doorDef.id,
              label: doorDef.name,
              actionHint: `Nhấn [E] để ${doorOpen ? 'đóng' : 'mở'} ${doorDef.name}`,
              kind: 'toggle_door',
            },
          }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[dw, dh, dd]} />
            <meshStandardMaterial
              map={woodTex}
              color={doorDef.color}
              roughness={0.86}
              emissive={isDoorHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={isDoorHovered ? 0.5 : 0}
            />
          </mesh>
          {/* Khung pano âm nhẹ tạo chiều sâu mặt cửa */}
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[dw * 0.72, dh * 0.32, dd + 0.016]} />
            <meshStandardMaterial map={woodTex} color="#5c4331" roughness={0.89} />
          </mesh>
          <mesh position={[0, -0.45, 0]}>
            <boxGeometry args={[dw * 0.72, dh * 0.32, dd + 0.016]} />
            <meshStandardMaterial map={woodTex} color="#5c4331" roughness={0.89} />
          </mesh>
          {/* Tay nắm gạt kim loại 2 mặt */}
          <mesh position={[dw * 0.36, -0.05, 0]}>
            <boxGeometry args={[0.13, 0.035, dd + 0.1]} />
            <meshStandardMaterial map={metalTex} color="#b8a47e" roughness={0.5} metalness={0.55} />
          </mesh>
        </group>
      </RigidBody>

      {/* TỦ GỖ CÓ NGĂN KÉO TRƯỢT CHỨA ĐỒ BÊN TRONG */}
      <RigidBody type="fixed" position={[cx, cy, cz]} colliders={false}>
        {/* Collider phần dưới và hai thành tủ (chừa hộc trên cho ngăn kéo trượt) */}
        <CuboidCollider args={[cw / 2, 0.24, cd / 2]} position={[0, 0.24, 0]} />
        <CuboidCollider args={[cw / 2, 0.04, cd / 2]} position={[0, ch - 0.04, 0]} />

        {/* Thân dưới & mặt nóc tủ */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[cw, 0.48, cd]} />
          <meshStandardMaterial map={woodTex} color={cabDef.color} roughness={0.87} />
        </mesh>
        <mesh position={[-cw / 2 + 0.04, 0.68, 0]} castShadow>
          <boxGeometry args={[0.08, 0.4, cd]} />
          <meshStandardMaterial map={woodTex} color={cabDef.color} roughness={0.87} />
        </mesh>
        <mesh position={[cw / 2 - 0.04, 0.68, 0]} castShadow>
          <boxGeometry args={[0.08, 0.4, cd]} />
          <meshStandardMaterial map={woodTex} color={cabDef.color} roughness={0.87} />
        </mesh>
        <mesh position={[0, 0.68, -cd / 2 + 0.03]}>
          <boxGeometry args={[cw - 0.16, 0.4, 0.06]} />
          <meshStandardMaterial map={woodTex} color="#4d3c2f" roughness={0.9} />
        </mesh>
        <mesh position={[0, ch - 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[cw + 0.04, 0.06, cd + 0.04]} />
          <meshStandardMaterial map={woodTex} color="#544132" roughness={0.84} />
        </mesh>
      </RigidBody>

      {/* HỘC NGĂN KÉO TRƯỢT + ĐỒ VẬT NẰM TRONG NGĂN KÉO */}
      <RigidBody
        ref={drawerBodyRef}
        type="kinematicPosition"
        position={[cx, cy + 0.62, cz + 0.04]}
        colliders={false}
      >
        <CuboidCollider args={[cw * 0.38, 0.13, cd * 0.42]} position={[0, 0, 0]} />

        <group>
          {/* Khay lòng ngăn kéo + Mặt trước có tay nắm */}
          <group
            userData={{
              interactTarget: {
                id: cabDef.id,
                label: cabDef.name,
                actionHint: `Nhấn [E] để ${drawerOpen ? 'đóng' : 'kéo mở'} ngăn kéo tủ`,
                kind: 'toggle_drawer',
              },
            }}
          >
            {/* Đáy khay ngăn kéo + 2 Thanh thành bên + Vách hậu kín */}
            <mesh position={[0, -0.1, 0]} receiveShadow>
              <boxGeometry args={[cw * 0.76, 0.03, cd * 0.8]} />
              <meshStandardMaterial map={woodTex} color="#4f3e31" roughness={0.9} />
            </mesh>
            <mesh position={[-cw * 0.365, -0.01, 0]} castShadow>
              <boxGeometry args={[0.03, 0.18, cd * 0.8]} />
              <meshStandardMaterial map={woodTex} color="#634e3e" roughness={0.88} />
            </mesh>
            <mesh position={[cw * 0.365, -0.01, 0]} castShadow>
              <boxGeometry args={[0.03, 0.18, cd * 0.8]} />
              <meshStandardMaterial map={woodTex} color="#634e3e" roughness={0.88} />
            </mesh>
            <mesh position={[0, -0.01, -cd * 0.385]}>
              <boxGeometry args={[cw * 0.76, 0.18, 0.03]} />
              <meshStandardMaterial map={woodTex} color="#574435" roughness={0.9} />
            </mesh>
            {/* Mặt tiền ngăn kéo */}
            <mesh position={[0, 0.02, cd * 0.41]} castShadow>
              <boxGeometry args={[cw * 0.8, 0.28, 0.04]} />
              <meshStandardMaterial
                map={woodTex}
                color="#735b47"
                roughness={0.85}
                emissive={isDrawerHovered ? '#5c4626' : '#000000'}
                emissiveIntensity={isDrawerHovered ? 0.55 : 0}
              />
            </mesh>
            {/* Tay nắm đồng mờ */}
            <mesh position={[0, 0.02, cd * 0.45]}>
              <boxGeometry args={[0.18, 0.03, 0.04]} />
              <meshStandardMaterial
                map={metalTex}
                color={cabDef.accentColor ?? '#bfa67a'}
                roughness={0.52}
                metalness={0.5}
              />
            </mesh>
          </group>

          {/* Vật phẩm nằm bên trong ngăn kéo (chỉ lộ ra để nhặt khi ngăn kéo mở) */}
          {drawerOpen &&
            drawerItems.map((item) => (
              <TinCanMesh key={item.instanceId} item={item} position={[-0.12, 0.01, 0.08]} />
            ))}
          {/* Thẻ sổ kiểm kho nhỏ trang trí bên cạnh lon sữa trong ngăn kéo */}
          <mesh position={[0.14, -0.08, 0.08]} rotation={[-Math.PI / 2, 0, 0.18]}>
            <planeGeometry args={[0.18, 0.24]} />
            <meshStandardMaterial color="#dfd5be" roughness={0.94} />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
}
