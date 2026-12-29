import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { getMatteSurfaceTexture } from '../../engine/proceduralTextures';
import { StaticChunk } from '../../engine/WorldChunkManager';
import { playerRuntime } from '../../engine/interactionRegistry';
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
  const activeDoorSign = useRef<1 | -1>(1);
  const prevDoorOpen = useRef(doorOpen);
  const tempQuat = useMemo(() => new THREE.Quaternion(), []);
  const currentDrawerSlide = useRef(0);

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const concreteTex = useMemo(() => getMatteSurfaceTexture('concrete'), []);

  const [dw, dh, dd] = doorDef.dimensions;
  const [dx, dy, dz] = doorDef.initialPosition;
  const hingeWorldPos = useMemo(() => new THREE.Vector3(dx - dw / 2, dy, dz), [dx, dy, dz, dw]);
  const [cw, ch, cd] = cabDef.dimensions;
  const [cx, cy, cz] = cabDef.initialPosition;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Tự nhận diện phía đứng của người chơi để mở cửa 2 chiều (luôn đẩy cánh ra xa người chơi)
    if (doorOpen && !prevDoorOpen.current) {
      const dzPlayer = playerRuntime.position.z - dz;
      activeDoorSign.current = Math.abs(dzPlayer) > 0.04 ? (dzPlayer >= 0 ? 1 : -1) : 1;
    }
    prevDoorOpen.current = doorOpen;

    const targetAngle = doorOpen ? activeDoorSign.current * Math.PI * 0.58 : 0;
    currentDoorAngle.current = THREE.MathUtils.damp(currentDoorAngle.current, targetAngle, 8.5, dt);

    if (doorBodyRef.current) {
      const q = tempQuat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, currentDoorAngle.current);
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

  const doorEmissive = isDoorHovered ? '#5c4626' : '#000000';
  const doorEmissiveIntensity = isDoorHovered ? 0.52 : 0;
  const hingeYs = [dh * 0.16, dh * 0.5, dh * 0.84];

  return (
    <group>
      {/* KHUNG CỬA ĐƠN + TƯỜNG NGẮN HAI BÊN ĐỂ TEST VA CHẠM ĐI QUA CỬA */}
      <RigidBody type="fixed" position={[dx, dy, dz]} colliders={false}>
        {/* Cột khung trái, phải & đà ngang trên */}
        <CuboidCollider args={[0.42, dh / 2 + 0.08, 0.11]} position={[-dw / 2 - 0.42, dh / 2 + 0.08, 0]} />
        <CuboidCollider args={[0.42, dh / 2 + 0.08, 0.11]} position={[dw / 2 + 0.42, dh / 2 + 0.08, 0]} />
        <CuboidCollider args={[dw / 2 + 0.84, 0.12, 0.11]} position={[0, dh + 0.12, 0]} />

        <StaticChunk>
        {/* Vách ngăn bê tông hai bên khung cửa */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * (dw / 2 + 0.42), 0, 0]}>
            <mesh position={[0, dh / 2 + 0.08, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.84, dh + 0.16, 0.22]} />
              <meshStandardMaterial map={concreteTex} color="#585e66" roughness={0.92} />
            </mesh>
            {/* Phào chân tường ốp 2 mặt */}
            <mesh position={[0, 0.065, 0]} receiveShadow>
              <boxGeometry args={[0.85, 0.13, 0.244]} />
              <meshStandardMaterial map={concreteTex} color="#43484f" roughness={0.94} />
            </mesh>
            {/* Nẹp cạnh ngoài vách tường */}
            <mesh position={[side * 0.415, dh / 2 + 0.08, 0]}>
              <boxGeometry args={[0.025, dh + 0.16, 0.236]} />
              <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.72} metalness={0.35} />
            </mesh>
          </group>
        ))}

        {/* Khuôn bao gỗ & Nẹp chỉ khung cửa giật cấp 2 mặt */}
        {[-1, 1].map((side) => (
          <group key={`jamb-${side}`} position={[side * (dw / 2 + 0.028), dh / 2 + 0.015, 0]}>
            {/* Thân khuôn bao lót trong */}
            <mesh receiveShadow>
              <boxGeometry args={[0.056, dh + 0.03, 0.232]} />
              <meshStandardMaterial map={woodTex} color="#47372b" roughness={0.88} />
            </mesh>
            {/* Chỉ nẹp khuôn nổi 2 mặt trước/sau */}
            {[-0.122, 0.122].map((mz, idx) => (
              <mesh key={idx} position={[side * 0.018, 0, mz]}>
                <boxGeometry args={[0.082, dh + 0.06, 0.02]} />
                <meshStandardMaterial map={woodTex} color="#3d2f25" roughness={0.9} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Đà ngang đỉnh khung cửa giật cấp */}
        <mesh position={[0, dh + 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[dw + 1.68, 0.24, 0.24]} />
          <meshStandardMaterial map={woodTex} color="#42352b" roughness={0.88} />
        </mesh>
        {/* Chỉ nẹp khuôn ngang trên 2 mặt */}
        {[-0.124, 0.124].map((mz, idx) => (
          <mesh key={idx} position={[0, dh + 0.03, mz]}>
            <boxGeometry args={[dw + 0.21, 0.072, 0.022]} />
            <meshStandardMaterial map={woodTex} color="#3d2f25" roughness={0.9} />
          </mesh>
        ))}

        {/* Nẹp ngưỡng cửa kim loại sát sàn */}
        <mesh position={[0, 0.007, 0]} receiveShadow>
          <boxGeometry args={[dw + 0.02, 0.014, 0.2]} />
          <meshStandardMaterial map={metalTex} color="#586068" roughness={0.62} metalness={0.45} />
        </mesh>

        {/* 3 Trụ bản lề thép gắn trên khuôn trái */}
        {hingeYs.map((hy, idx) => (
          <mesh key={idx} position={[-dw / 2 - 0.002, hy, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.095, 8]} />
            <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.56} metalness={0.52} />
          </mesh>
        ))}
        </StaticChunk>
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
              actionHint: `Nhấn [E] để ${doorOpen ? 'đóng' : 'đẩy mở'} ${doorDef.name}`,
              kind: 'toggle_door',
            },
          }}
        >
          {/* Lõi thân cánh cửa */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[dw, dh, dd]} />
            <meshStandardMaterial
              map={woodTex}
              color={doorDef.color}
              roughness={0.86}
              emissive={doorEmissive}
              emissiveIntensity={doorEmissiveIntensity}
            />
          </mesh>

          {/* Khung đố cửa nổi 2 mặt (tạo cảm giác pano âm sâu thực thụ) */}
          {/* 2 Đố đứng trái/phải */}
          {[-dw * 0.41, dw * 0.41].map((sx, idx) => (
            <mesh key={`stile-${idx}`} position={[sx, 0, 0]}>
              <boxGeometry args={[dw * 0.16, dh - 0.02, dd + 0.018]} />
              <meshStandardMaterial
                map={woodTex}
                color="#574131"
                roughness={0.87}
                emissive={doorEmissive}
                emissiveIntensity={doorEmissiveIntensity * 0.8}
              />
            </mesh>
          ))}
          {/* 3 Đố ngang (trên, giữa khóa, dưới) */}
          {[
            [dh * 0.44, dh * 0.11],
            [-0.02, dh * 0.1],
            [-dh * 0.42, dh * 0.14],
          ].map(([ry, rh], idx) => (
            <mesh key={`rail-${idx}`} position={[0, ry, 0]}>
              <boxGeometry args={[dw * 0.72, rh, dd + 0.018]} />
              <meshStandardMaterial
                map={woodTex}
                color="#574131"
                roughness={0.87}
                emissive={doorEmissive}
                emissiveIntensity={doorEmissiveIntensity * 0.8}
              />
            </mesh>
          ))}

          {/* 2 Ô pano giật cấp trên & dưới */}
          {[dh * 0.21, -dh * 0.22].map((py, idx) => (
            <mesh key={`panel-${idx}`} position={[0, py, 0]}>
              <boxGeometry args={[dw * 0.56, dh * 0.26, dd + 0.01]} />
              <meshStandardMaterial
                map={woodTex}
                color="#6a503c"
                roughness={0.88}
                emissive={doorEmissive}
                emissiveIntensity={doorEmissiveIntensity * 0.85}
              />
            </mesh>
          ))}

          {/* Tấm thép chống va đạp sát chân cửa 2 mặt */}
          <mesh position={[0, -dh / 2 + 0.085, 0]}>
            <boxGeometry args={[dw - 0.03, 0.14, dd + 0.022]} />
            <meshStandardMaterial map={metalTex} color="#4c535b" roughness={0.62} metalness={0.46} />
          </mesh>

          {/* 3 Lá bản lề sắt ốp mép trái cánh cửa */}
          {hingeYs.map((hy, idx) => (
            <mesh key={idx} position={[-dw / 2 + 0.024, hy - dh / 2, 0]}>
              <boxGeometry args={[0.046, 0.082, dd + 0.016]} />
              <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.58} metalness={0.5} />
            </mesh>
          ))}

          {/* Cụm ổ khóa + tay nắm gạt kim loại chi tiết 2 mặt */}
          <group position={[dw * 0.37, -0.04, 0]}>
            {/* Tấm ốp khóa đứng 2 mặt */}
            <mesh>
              <boxGeometry args={[0.052, 0.22, dd + 0.024]} />
              <meshStandardMaterial map={metalTex} color="#4b525a" roughness={0.56} metalness={0.5} />
            </mesh>
            {/* Lõi ổ khóa tròn phía dưới */}
            <mesh position={[0, -0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.015, dd + 0.032, 10]} />
              <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.52} metalness={0.54} />
            </mesh>
            {/* Trục tay nắm & Cần gạt 2 mặt */}
            {[-1, 1].map((side) => (
              <group key={side} position={[0, 0.035, side * (dd / 2 + 0.014)]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.013, 0.015, 0.036, 10]} />
                  <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.52} metalness={0.54} />
                </mesh>
                <mesh position={[-0.055, 0, side * 0.024]}>
                  <boxGeometry args={[0.135, 0.022, 0.018]} />
                  <meshStandardMaterial map={metalTex} color="#c4ae84" roughness={0.5} metalness={0.56} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </RigidBody>

      {/* TỦ GỖ CÓ NGĂN KÉO TRƯỢT CHỨA ĐỒ BÊN TRONG */}
      <RigidBody type="fixed" position={[cx, cy, cz]} colliders={false}>
        {/* Collider phần dưới và hai thành tủ (chừa hộc trên cho ngăn kéo trượt) */}
        <CuboidCollider args={[cw / 2, 0.24, cd / 2]} position={[0, 0.24, 0]} />
        <CuboidCollider args={[cw / 2, 0.04, cd / 2]} position={[0, ch - 0.04, 0]} />

        <StaticChunk>
        {/* Bệ chân đế thụt gờ sát sàn (toe-kick) */}
        <mesh position={[0, 0.035, -0.01]} receiveShadow>
          <boxGeometry args={[cw - 0.06, 0.07, cd - 0.06]} />
          <meshStandardMaterial map={woodTex} color="#3b2d23" roughness={0.93} />
        </mesh>

        {/* Thân dưới khoang tủ (nâng từ y = 0.07 đến 0.48) */}
        <mesh position={[0, 0.275, 0]} castShadow receiveShadow>
          <boxGeometry args={[cw, 0.41, cd]} />
          <meshStandardMaterial map={woodTex} color={cabDef.color} roughness={0.87} />
        </mesh>

        {/* Chi tiết 2 cánh cửa tủ giả giật cấp ở khoang dưới mặt tiền (+Z) */}
        {[-cw * 0.23, cw * 0.23].map((doorX, idx) => (
          <group key={`cab-door-${idx}`} position={[doorX, 0.275, cd / 2 + 0.008]}>
            {/* Khung cánh */}
            <mesh receiveShadow>
              <boxGeometry args={[cw * 0.43, 0.34, 0.016]} />
              <meshStandardMaterial map={woodTex} color="#584435" roughness={0.88} />
            </mesh>
            {/* Pano nổi bên trong */}
            <mesh position={[0, 0, 0.008]}>
              <boxGeometry args={[cw * 0.33, 0.24, 0.01]} />
              <meshStandardMaterial map={woodTex} color="#6b5442" roughness={0.86} />
            </mesh>
            {/* Núm mở đồng mờ */}
            <mesh position={[idx === 0 ? cw * 0.15 : -cw * 0.15, 0.04, 0.022]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.012, 0.022, 10]} />
              <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.5} />
            </mesh>
          </group>
        ))}

        {/* Hai thành bên & vách hậu khoang trên */}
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

        {/* Nẹp khung trang trí ốp 2 hông tủ & 4 ốp bo góc kim loại */}
        {[-1, 1].map((side) => (
          <group key={`side-trim-${side}`}>
            <mesh position={[side * (cw / 2 + 0.006), 0.47, 0]}>
              <boxGeometry args={[0.012, 0.72, cd - 0.08]} />
              <meshStandardMaterial map={woodTex} color="#534032" roughness={0.89} />
            </mesh>
            <mesh position={[side * (cw / 2 - 0.015), 0.09, cd / 2 - 0.015]}>
              <boxGeometry args={[0.045, 0.045, 0.045]} />
              <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.62} metalness={0.46} />
            </mesh>
          </group>
        ))}

        {/* Mặt nóc tủ giật cấp 2 lớp (chỉ phào dưới + mặt trên + gờ chắn hậu) */}
        <mesh position={[0, ch - 0.068, 0]}>
          <boxGeometry args={[cw + 0.016, 0.022, cd + 0.016]} />
          <meshStandardMaterial map={woodTex} color="#47372a" roughness={0.88} />
        </mesh>
        <mesh position={[0, ch - 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[cw + 0.05, 0.056, cd + 0.05]} />
          <meshStandardMaterial map={woodTex} color="#5c4738" roughness={0.84} />
        </mesh>
        <mesh position={[0, ch + 0.016, -cd / 2 + 0.005]}>
          <boxGeometry args={[cw + 0.04, 0.038, 0.026]} />
          <meshStandardMaterial map={woodTex} color="#4d3b2d" roughness={0.88} />
        </mesh>
        </StaticChunk>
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
          {/* Khay lòng ngăn kéo + Mặt trước có tay nắm & ray trượt */}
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
              <meshStandardMaterial map={woodTex} color="#423328" roughness={0.92} />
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
            {/* Vách chia ngăn thấp bên trong giữa lon đồ hộp (-0.12) và sổ kiểm kho (+0.14) */}
            <mesh position={[0.01, -0.045, 0]}>
              <boxGeometry args={[0.018, 0.09, cd * 0.74]} />
              <meshStandardMaterial map={woodTex} color="#4d3c2f" roughness={0.9} />
            </mesh>

            {/* 2 Thanh ray trượt kim loại ốp sát hai hông ngăn kéo */}
            {[-cw * 0.385, cw * 0.385].map((rx, idx) => (
              <mesh key={idx} position={[rx, -0.02, -0.02]}>
                <boxGeometry args={[0.014, 0.034, cd * 0.76]} />
                <meshStandardMaterial map={metalTex} color="#7c848c" roughness={0.56} metalness={0.5} />
              </mesh>
            ))}

            {/* Mặt tiền ngăn kéo giật cấp 2 lớp */}
            <mesh position={[0, 0.02, cd * 0.41]} castShadow>
              <boxGeometry args={[cw * 0.81, 0.285, 0.038]} />
              <meshStandardMaterial
                map={woodTex}
                color="#6a5340"
                roughness={0.85}
                emissive={isDrawerHovered ? '#5c4626' : '#000000'}
                emissiveIntensity={isDrawerHovered ? 0.55 : 0}
              />
            </mesh>
            {/* Khung nổi trên mặt ngăn kéo */}
            <mesh position={[0, 0.02, cd * 0.432]}>
              <boxGeometry args={[cw * 0.72, 0.21, 0.012]} />
              <meshStandardMaterial
                map={woodTex}
                color="#785f4a"
                roughness={0.84}
                emissive={isDrawerHovered ? '#5c4626' : '#000000'}
                emissiveIntensity={isDrawerHovered ? 0.5 : 0}
              />
            </mesh>

            {/* Cụm tay nắm đồng có đế ốp & 2 trụ đỡ + khe nhãn kim loại */}
            <group position={[0, 0.02, cd * 0.44]}>
              <mesh>
                <boxGeometry args={[0.24, 0.056, 0.008]} />
                <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.6} metalness={0.46} />
              </mesh>
              {[-0.075, 0.075].map((px, idx) => (
                <mesh key={idx} position={[px, 0, 0.016]}>
                  <boxGeometry args={[0.018, 0.022, 0.026]} />
                  <meshStandardMaterial
                    map={metalTex}
                    color={cabDef.accentColor ?? '#bfa67a'}
                    roughness={0.52}
                    metalness={0.52}
                  />
                </mesh>
              ))}
              <mesh position={[0, 0, 0.032]}>
                <boxGeometry args={[0.19, 0.022, 0.018]} />
                <meshStandardMaterial
                  map={metalTex}
                  color={cabDef.accentColor ?? '#bfa67a'}
                  roughness={0.5}
                  metalness={0.54}
                />
              </mesh>
            </group>
            {/* Ổ khóa tròn nhỏ bên góc trên phải mặt ngăn kéo */}
            <mesh position={[cw * 0.28, 0.085, cd * 0.442]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.012, 10]} />
              <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.52} metalness={0.52} />
            </mesh>
          </group>

          {/* Vật phẩm nằm bên trong ngăn kéo (chỉ lộ ra để nhặt khi ngăn kéo mở) */}
          {drawerOpen &&
            drawerItems.map((item) => (
              <TinCanMesh key={item.instanceId} item={item} position={[-0.12, 0.01, 0.08]} />
            ))}
          {/* Thẻ sổ kiểm kho nhỏ trang trí bên cạnh lon sữa trong ngăn kéo */}
          <group position={[0.14, -0.08, 0.08]} rotation={[0, -0.18, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.18, 0.24]} />
              <meshStandardMaterial color="#dfd5be" roughness={0.94} />
            </mesh>
            <mesh position={[0, 0.003, -0.095]}>
              <boxGeometry args={[0.08, 0.006, 0.022]} />
              <meshStandardMaterial map={metalTex} color="#586068" roughness={0.6} metalness={0.45} />
            </mesh>
          </group>
        </group>
      </RigidBody>
    </group>
  );
}
