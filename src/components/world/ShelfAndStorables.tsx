import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { LooseStorableInstance, TEST_DB, useGameStore } from '../../store/useGameStore';
import { getMatteSurfaceTexture } from '../../engine/proceduralTextures';
import { StaticChunk } from '../../engine/WorldChunkManager';

export function TinCanMesh({
  item,
  position,
}: {
  item: LooseStorableInstance;
  position: [number, number, number];
}) {
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const isHovered = hoveredId === item.instanceId;
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const interactMeta = useMemo(
    () => ({
      interactTarget: {
        id: item.instanceId,
        label: item.name,
        actionHint: `Nhấn [E] để cất "${item.name}" vào túi đồ (Hotbar)`,
        kind: 'pickup_hotbar' as const,
      },
    }),
    [item.instanceId, item.name]
  );

  const hoverEmissive = isHovered ? '#66522e' : '#000000';
  const hoverIntensity = isHovered ? 0.55 : 0;

  return (
    <group position={position} userData={interactMeta}>
      {/* Thân lon thiếc */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.074, 0.074, 0.168, 14]} />
        <meshStandardMaterial
          color={item.color}
          roughness={0.82}
          emissive={hoverEmissive}
          emissiveIntensity={hoverIntensity}
        />
      </mesh>
      {/* Nhãn giấy quấn quanh thân lon */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.0758, 0.0758, 0.095, 14]} />
        <meshStandardMaterial
          color={item.accentColor ?? '#dfd0b0'}
          roughness={0.9}
          emissive={hoverEmissive}
          emissiveIntensity={hoverIntensity * 0.45}
        />
      </mesh>
      {/* 2 Gờ gân thiếc dập nổi trên & dưới nhãn */}
      {[-0.06, 0.06].map((ry, idx) => (
        <mesh key={idx} position={[0, ry, 0]}>
          <cylinderGeometry args={[0.0762, 0.0762, 0.008, 14]} />
          <meshStandardMaterial map={metalTex} color="#8c949c" roughness={0.56} metalness={0.5} />
        </mesh>
      ))}
      {/* Viền mép cuốn thiếc trên & dưới */}
      <mesh position={[0, 0.085, 0]}>
        <cylinderGeometry args={[0.077, 0.077, 0.011, 14]} />
        <meshStandardMaterial map={metalTex} color="#9aa1a8" roughness={0.52} metalness={0.55} />
      </mesh>
      <mesh position={[0, -0.085, 0]}>
        <cylinderGeometry args={[0.077, 0.077, 0.011, 14]} />
        <meshStandardMaterial map={metalTex} color="#848b92" roughness={0.54} metalness={0.52} />
      </mesh>
      {/* Nắp mặt trên âm nhẹ + Khuyên giật mở nắp */}
      <mesh position={[0, 0.086, 0]}>
        <cylinderGeometry args={[0.068, 0.068, 0.005, 14]} />
        <meshStandardMaterial map={metalTex} color="#767e85" roughness={0.58} metalness={0.48} />
      </mesh>
      <mesh position={[0.022, 0.091, 0]}>
        <boxGeometry args={[0.032, 0.005, 0.02]} />
        <meshStandardMaterial map={metalTex} color="#adb5bd" roughness={0.5} metalness={0.56} />
      </mesh>
    </group>
  );
}

export function ShelfAndStorables() {
  const shelf = TEST_DB.fixtures.shelf;
  const [sw, sh, sd] = shelf.dimensions;
  const [sx, sy, sz] = shelf.initialPosition;

  const storableInstances = useGameStore((s) => s.storableInstances);
  const hotbar = useGameStore((s) => s.hotbar);
  const selectedSlot = useGameStore((s) => s.selectedSlot);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);

  const selectedHotbarItem = hotbar[selectedSlot];
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const shelfLevels = [0.34, 0.88, 1.42, 1.82];
  const postCorners: [number, number, number, number][] = [
    [-sw / 2 + 0.03, -sd / 2 + 0.03, 1, 1],
    [sw / 2 - 0.03, -sd / 2 + 0.03, -1, 1],
    [-sw / 2 + 0.03, sd / 2 - 0.03, 1, -1],
    [sw / 2 - 0.03, sd / 2 - 0.03, -1, -1],
  ];

  // Thanh giằng chéo chữ X phía lưng kệ (từ tầng dưới 0.34 đến tầng trên 1.82)
  const braceSpanX = sw - 0.1;
  const braceSpanY = 1.82 - 0.34;
  const braceLen = Math.hypot(braceSpanX, braceSpanY);
  const braceAngle = Math.atan2(braceSpanY, braceSpanX);
  const braceCenterY = (0.34 + 1.82) / 2;

  return (
    <group>
      {/* Kệ Sắt V-lỗ 3 Tầng Tĩnh (mặt trên mâm giữ chuẩn ly + 0.02 khớp slot đồ) */}
      <RigidBody type="fixed" position={[sx, sy, sz]} colliders={false}>
        <CuboidCollider args={[sw / 2, sh / 2, sd / 2]} position={[0, sh / 2, 0]} />

        <StaticChunk>
        {/* 4 Trụ sắt V-lỗ dạng thanh chữ L ghép khít (không chồng mặt gây chớp/răng cưa bóng) + Đế cao su */}
        {postCorners.map(([px, pz, dirX, dirZ], idx) => (
          <group key={idx} position={[px, 0, pz]}>
            {/* Bản thép dọc theo trục X */}
            <mesh position={[dirX * 0.004, sh / 2, -dirZ * 0.022]} castShadow receiveShadow>
              <boxGeometry args={[0.056, sh, 0.014]} />
              <meshStandardMaterial
                map={metalTex}
                color={shelf.color}
                roughness={0.72}
                metalness={0.4}
              />
            </mesh>
            {/* Bản thép dọc theo trục Z ghép sát mép trong bản X (không đè lên nhau) */}
            <mesh position={[-dirX * 0.017, sh / 2, dirZ * 0.006]} castShadow receiveShadow>
              <boxGeometry args={[0.014, sh, 0.042]} />
              <meshStandardMaterial
                map={metalTex}
                color={shelf.color}
                roughness={0.72}
                metalness={0.4}
              />
            </mesh>
            {/* Đế chân cao su chống trượt sát sàn */}
            <mesh position={[0, 0.015, 0]} receiveShadow>
              <boxGeometry args={[0.072, 0.03, 0.072]} />
              <meshStandardMaterial color="#23272c" roughness={0.92} />
            </mesh>
          </group>
        ))}

        {/* Các mâm tầng kệ sắt có mép gập, gân đỡ dưới & rãnh tem nhãn mặt trước */}
        {shelfLevels.map((ly, idx) => (
          <group key={idx} position={[0, ly, 0]}>
            {/* Tấm mặt mâm chính (đỉnh tại ly + 0.02 đúng chuẩn slot cũ) */}
            <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
              <boxGeometry args={[sw - 0.02, 0.024, sd - 0.02]} />
              <meshStandardMaterial
                map={metalTex}
                color={shelf.accentColor ?? '#636c75'}
                roughness={0.76}
                metalness={0.34}
              />
            </mesh>
            {/* Mép gập viền trước & sau dày dặn */}
            <mesh position={[0, -0.004, sd / 2 - 0.01]} receiveShadow>
              <boxGeometry args={[sw, 0.046, 0.018]} />
              <meshStandardMaterial map={metalTex} color="#4e565e" roughness={0.68} metalness={0.42} />
            </mesh>
            <mesh position={[0, -0.004, -sd / 2 + 0.01]} receiveShadow>
              <boxGeometry args={[sw, 0.046, 0.018]} />
              <meshStandardMaterial map={metalTex} color="#4e565e" roughness={0.68} metalness={0.42} />
            </mesh>
            {/* Mép gập viền 2 hông */}
            {[-sw / 2 + 0.01, sw / 2 - 0.01].map((mx, mIdx) => (
              <mesh key={mIdx} position={[mx, -0.004, 0]}>
                <boxGeometry args={[0.018, 0.046, sd - 0.02]} />
                <meshStandardMaterial map={metalTex} color="#464d54" roughness={0.7} metalness={0.4} />
              </mesh>
            ))}
            {/* 3 Thẻ nhãn vị trí slot gọn nhẹ gắn trực tiếp trên mép trước */}
            {idx < 3 &&
              [-sw * 0.28, 0, sw * 0.28].map((tx, tIdx) => (
                <mesh key={tIdx} position={[tx, -0.005, sd / 2 + 0.002]}>
                  <boxGeometry args={[0.13, 0.018, 0.004]} />
                  <meshStandardMaterial color="#dcd4c0" roughness={0.92} />
                </mesh>
              ))}
          </group>
        ))}

        {/* Cặp thanh giằng chéo chữ X phía lưng kệ + bản mã nối giữa */}
        <group position={[0, braceCenterY, -sd / 2 + 0.012]}>
          <mesh rotation={[0, 0, braceAngle]}>
            <boxGeometry args={[braceLen, 0.022, 0.008]} />
            <meshStandardMaterial map={metalTex} color="#3f464d" roughness={0.68} metalness={0.44} />
          </mesh>
          <mesh rotation={[0, 0, -braceAngle]}>
            <boxGeometry args={[braceLen, 0.022, 0.008]} />
            <meshStandardMaterial map={metalTex} color="#3f464d" roughness={0.68} metalness={0.44} />
          </mesh>
          <mesh position={[0, 0, 0.006]}>
            <boxGeometry args={[0.056, 0.056, 0.012]} />
            <meshStandardMaterial map={metalTex} color="#586068" roughness={0.6} metalness={0.48} />
          </mesh>
        </group>

        </StaticChunk>

        {/* Các điểm Snap đặt ngược đồ từ Hotbar lên kệ */}
        {shelf.slots.map((slot) => {
          const occupant = storableInstances.find((i) => i.slotId === slot.id);
          if (occupant) {
            return <TinCanMesh key={occupant.instanceId} item={occupant} position={slot.localOffset} />;
          }

          const slotTargetId = `shelf_snap_${slot.id}`;
          const isSlotHovered = hoveredId === slotTargetId;

          // Chỉ bật hitbox đặt đồ lên kệ khi ô Hotbar đang chọn có đồ hộp
          if (!selectedHotbarItem) return null;

          return (
            <group
              key={slot.id}
              position={slot.localOffset}
              userData={{
                interactTarget: {
                  id: slotTargetId,
                  label: `${shelf.name} (${slot.label})`,
                  actionHint: `Nhấn [E] để đặt "${selectedHotbarItem.name}" lên ${slot.label}`,
                  kind: 'shelf_slot',
                  payload: { slotId: slot.id },
                },
              }}
            >
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[0.095, 0.095, 0.14, 12]} />
                <meshStandardMaterial
                  color={isSlotHovered ? '#f0b95b' : '#94a3b8'}
                  transparent
                  opacity={isSlotHovered ? 0.42 : 0.16}
                  roughness={0.9}
                />
              </mesh>
            </group>
          );
        })}
      </RigidBody>

      {/* Các hộp đồ hộp người chơi thả ra ngoài sàn bằng phím [R] */}
      {storableInstances
        .filter((i) => !i.slotId && !i.insideDrawer && i.worldPosition)
        .map((item) => (
          <TinCanMesh
            key={item.instanceId}
            item={item}
            position={item.worldPosition!}
          />
        ))}
    </group>
  );
}
