import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { LooseStorableInstance, TEST_DB, useGameStore } from '../../store/useGameStore';
import { getMatteSurfaceTexture } from '../../engine/proceduralTextures';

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

  return (
    <group position={position} userData={interactMeta}>
      {/* Thân lon thiếc + viền kim loại trên dưới */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.074, 0.074, 0.17, 14]} />
        <meshStandardMaterial
          color={item.color}
          roughness={0.82}
          emissive={isHovered ? '#66522e' : '#000000'}
          emissiveIntensity={isHovered ? 0.55 : 0}
        />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.076, 0.076, 0.09, 14]} />
        <meshStandardMaterial color={item.accentColor ?? '#dfd0b0'} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.086, 0]}>
        <cylinderGeometry args={[0.076, 0.076, 0.012, 14]} />
        <meshStandardMaterial map={metalTex} color="#9aa1a8" roughness={0.5} metalness={0.55} />
      </mesh>
      <mesh position={[0, -0.086, 0]}>
        <cylinderGeometry args={[0.076, 0.076, 0.012, 14]} />
        <meshStandardMaterial map={metalTex} color="#8c9399" roughness={0.5} metalness={0.55} />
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
  const postOffsets: [number, number][] = [
    [-sw / 2 + 0.04, -sd / 2 + 0.04],
    [sw / 2 - 0.04, -sd / 2 + 0.04],
    [-sw / 2 + 0.04, sd / 2 - 0.04],
    [sw / 2 - 0.04, sd / 2 - 0.04],
  ];

  return (
    <group>
      {/* Kệ Sắt 3 Tầng Tĩnh */}
      <RigidBody type="fixed" position={[sx, sy, sz]} colliders={false}>
        <CuboidCollider args={[sw / 2, sh / 2, sd / 2]} position={[0, sh / 2, 0]} />

        {/* 4 trụ sắt V-lỗ */}
        {postOffsets.map(([px, pz], idx) => (
          <mesh key={idx} position={[px, sh / 2, pz]} castShadow receiveShadow>
            <boxGeometry args={[0.06, sh, 0.06]} />
            <meshStandardMaterial
              map={metalTex}
              color={shelf.color}
              roughness={0.74}
              metalness={0.38}
            />
          </mesh>
        ))}

        {/* Các mâm tầng kệ */}
        {shelfLevels.map((ly, idx) => (
          <mesh key={idx} position={[0, ly, 0]} castShadow receiveShadow>
            <boxGeometry args={[sw, 0.04, sd]} />
            <meshStandardMaterial
              map={metalTex}
              color={shelf.accentColor ?? '#636c75'}
              roughness={0.78}
              metalness={0.32}
            />
          </mesh>
        ))}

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
