import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import { ContainerSlotSpec, SpawnedLootInstance } from '../../../types/game';
import { CATALOG_BY_ID } from '../../../engine/lootSpawner';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { CatalogItemVisual } from './CatalogItemVisual';
import { UNIT_CYL_10_GEO } from '../../../engine/sharedAssets';

/**
 * Hiển thị 1 Slot chuẩn trên Kệ/Tủ: Mesh tĩnh nhẹ (0 chi phí Rapier dynamic) khi có đồ,
 * hoặc ống dẫn hướng Snap mờ khi người chơi đang chọn đồ trên Hotbar.
 */
export const SlotLootNode = memo(function SlotLootNode({
  slot,
  accessible = true,
}: {
  slot: ContainerSlotSpec;
  accessible?: boolean;
}) {
  const occupant = useSceneLootStore(
    useCallback((s) => s.slotLookup[slot.slotId] ?? null, [slot.slotId])
  );
  const occupantInstanceId = occupant?.instanceId ?? null;
  const snapTargetId = `snap_${slot.slotId}`;

  const isHovered = useGameStore(
    useCallback(
      (s) => {
        const hid = s.hoveredTarget?.id;
        if (!hid) return false;
        return occupantInstanceId ? hid === occupantInstanceId : hid === snapTargetId;
      },
      [occupantInstanceId, snapTargetId]
    )
  );

  const selectedItemName = useGameStore(
    useCallback(
      (s) => (occupantInstanceId ? null : s.hotbar[s.selectedSlot]?.name ?? null),
      [occupantInstanceId]
    )
  );

  if (occupant) {
    const def = CATALOG_BY_ID[occupant.itemId];
    if (!def) return null;
    const isClue = def.category === 'clue_placeholder';

    return (
      <group
        position={slot.localOffset}
        userData={
          accessible
            ? {
                interactTarget: {
                  id: occupant.instanceId,
                  label: def.name,
                  actionHint: isClue
                    ? `Nhấn [E] để soi manh mối "${def.name}"`
                    : `Nhấn [E] cất "${def.name}" vào túi • [I] Soi chi tiết`,
                  kind: isClue ? 'inspect_catalog_item' : 'pickup_catalog_loot',
                  payload: { itemId: def.id, instanceId: occupant.instanceId },
                },
              }
            : undefined
        }
      >
        <CatalogItemVisual def={def} isHovered={isHovered} />
      </group>
    );
  }

  if (!accessible || !selectedItemName) return null;

  return (
    <group
      position={slot.localOffset}
      userData={{
        interactTarget: {
          id: snapTargetId,
          label: slot.label,
          actionHint: `Nhấn [E] đặt "${selectedItemName}" vào ${slot.label}`,
          kind: 'grocery_slot_place',
          payload: { slotId: slot.slotId },
        },
      }}
    >
      <mesh geometry={UNIT_CYL_10_GEO} position={[0, 0.06, 0]} scale={[0.17, 0.11, 0.17]}>
        <meshStandardMaterial
          color={isHovered ? '#f0b95b' : '#94a3b8'}
          transparent
          opacity={isHovered ? 0.44 : 0.15}
          roughness={0.9}
        />
      </mesh>
    </group>
  );
});

function DroppedDynamicItem({ inst }: { inst: SpawnedLootInstance }) {
  const rbRef = useRef<RapierRigidBody>(null);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const def = CATALOG_BY_ID[inst.itemId];

  useEffect(() => {
    const imp = inst.droppedTransform?.impulse;
    if (rbRef.current && imp) {
      rbRef.current.setLinvel({ x: imp[0], y: imp[1], z: imp[2] }, true);
      rbRef.current.setAngvel({ x: 1.8, y: 1.1, z: -1.4 }, true);
    }
  }, [inst.droppedTransform]);

  if (!def || !inst.droppedTransform) return null;
  const [w, h, d] = def.dimensions;

  return (
    <RigidBody
      ref={rbRef}
      type="dynamic"
      position={inst.droppedTransform.position}
      colliders={false}
      linearDamping={0.8}
      angularDamping={0.9}
      ccd
    >
      <CuboidCollider args={[w / 2, Math.max(0.03, h / 2), d / 2]} position={[0, h / 2, 0]} />
      <group
        userData={{
          interactTarget: {
            id: inst.instanceId,
            label: def.name,
            actionHint: `Nhấn [E] nhặt "${def.name}" • [I] Soi chi tiết`,
            kind: 'pickup_catalog_loot',
            payload: { itemId: def.id, instanceId: inst.instanceId },
          },
        }}
      >
        <CatalogItemVisual def={def} isHovered={hoveredId === inst.instanceId} />
      </group>
    </RigidBody>
  );
}

export function DroppedLootBodies() {
  const lootInstances = useSceneLootStore((s) => s.lootInstances);
  const dropped = useMemo(
    () => lootInstances.filter((i) => i.slotId === null && Boolean(i.droppedTransform)),
    [lootInstances]
  );

  return (
    <group>
      {dropped.map((inst) => (
        <DroppedDynamicItem key={inst.instanceId} inst={inst} />
      ))}
    </group>
  );
}
