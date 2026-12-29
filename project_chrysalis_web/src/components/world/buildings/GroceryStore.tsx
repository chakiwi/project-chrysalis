import { useEffect, useRef } from 'react';
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerController } from '../../../engine/PlayerController';
import { playerRuntime } from '../../../engine/interactionRegistry';
import { GROCERY_CONTAINERS } from '../../../engine/groceryManifest';
import { HingedRoomDoor, ModularCeiling, ModularWall } from '../modular/ModularShell';
import { RollerShutter } from '../modular/RollerShutter';
import { GlassDoorFridge, RetailShelfUnit } from '../modular/GroceryContainers';
import { CashierCounterUnit } from '../modular/CashierCounterUnit';
import { DroppedLootBodies } from '../modular/CatalogItemMesh';
import { GroceryBackroomProps } from './GroceryBackroomProps';
import { GroceryLightingAndGround } from './GroceryLightingAndGround';

/**
 * Prefab #1: TIỆM TẠP HÓA (10m x 12m: X ∈ [-5, 5], Z ∈ [-6, 6])
 * Khu bán hàng phía trước (Z ∈ [-2.4, 6]) + Phòng kho/sinh hoạt phía sau (Z ∈ [-6, -2.4])
 */
export function GroceryStoreScene() {
  const interactablesRef = useRef<THREE.Group>(null);

  useEffect(() => {
    playerRuntime.interactablesRoot = interactablesRef.current;
    return () => {
      playerRuntime.interactablesRoot = null;
    };
  }, []);

  return (
    <Physics gravity={[0, -14.5, 0]}>
      <GroceryLightingAndGround />
      <PlayerController spawnPosition={[-1.6, 0.5, 9.4]} />

      {/* VỎ KIẾN TRÚC MODULAR (Tường Tây, Đông, Bắc, Mặt Tiền & Tường Ngăn Phòng) */}
      <group>
        <ModularWall position={[-5.0, 1.6, 0]} size={[0.22, 3.2, 12.2]} color="#7a7e82" />
        <ModularWall position={[5.0, 1.6, 0]} size={[0.22, 3.2, 12.2]} color="#7a7e82" />

        {/* Tường Hậu Bắc (Z = -6.0) chừa ô Cửa Hậu khóa tạm ở X = -1.6 */}
        <ModularWall position={[-3.56, 1.6, -6.0]} size={[2.88, 3.2, 0.22]} color="#6f7478" />
        <ModularWall position={[1.96, 1.6, -6.0]} size={[6.08, 3.2, 0.22]} color="#6f7478" />
        <ModularWall position={[-1.6, 2.7, -6.0]} size={[1.1, 1.0, 0.22]} color="#6f7478" />

        {/* Tường Ngăn Phòng Kho (Z = -2.4, tự hạ thấp ở góc 3/4) chừa Cửa Gỗ ở X = 1.45 */}
        <ModularWall
          position={[-2.05, 1.6, -2.4]}
          size={[5.9, 3.2, 0.2]}
          color="#85827a"
          cutawayInLowAngle
        />
        <ModularWall
          position={[3.52, 1.6, -2.4]}
          size={[2.96, 3.2, 0.2]}
          color="#85827a"
          cutawayInLowAngle
        />
        <ModularWall
          position={[1.47, 2.7, -2.4]}
          size={[1.16, 1.0, 0.2]}
          color="#85827a"
          cutawayInLowAngle
        />

        {/* Mặt Tiền (Z = +5.9, tự hạ thấp ở góc 3/4) */}
        <ModularWall
          position={[-4.55, 1.6, 5.9]}
          size={[0.9, 3.2, 0.22]}
          color="#7d7a72"
          cutawayInLowAngle
        />
        <ModularWall
          position={[2.35, 1.6, 5.9]}
          size={[5.3, 3.2, 0.22]}
          color="#7d7a72"
          cutawayInLowAngle
        />
        <ModularWall
          position={[-2.2, 2.74, 5.82]}
          size={[3.8, 0.92, 0.16]}
          color="#6f6d66"
          cutawayInLowAngle
        />

        {/* Ô kính trưng bày mặt tiền bên trái cửa kính ra vào */}
        <RigidBody type="fixed" position={[-2.825, 1.12, 5.82]} colliders={false}>
          <CuboidCollider args={[1.275, 1.12, 0.07]} />
        </RigidBody>
        <ModularWall
          position={[-2.825, 0.42, 5.82]}
          size={[2.55, 0.84, 0.14]}
          color="#4c5359"
          withCollider={false}
        />
        <mesh position={[-2.825, 1.54, 5.82]}>
          <boxGeometry args={[2.52, 1.4, 0.04]} />
          <meshStandardMaterial color="#9dc3d4" transparent opacity={0.26} roughness={0.2} />
        </mesh>

        <ModularCeiling position={[0, 3.22, 0]} size={[10.2, 12.2]} />
      </group>

      {/* TOÀN BỘ VẬT THỂ & CONTAINER TƯƠNG TÁC TRONG TIỆM */}
      <group ref={interactablesRef}>
        <RollerShutter position={[-2.2, 0, 6.06]} width={3.8} height={2.55} />
        <HingedRoomDoor
          fixtureId="front_glass_door"
          label="Cửa Kính Mặt Tiền"
          position={[-0.92, 0, 5.82]}
          width={1.2}
          isGlass
          swingSign={1}
          outerBlockedByFixtureId="roller_shutter"
        />
        <HingedRoomDoor
          fixtureId="backroom_door"
          label="Cửa Gỗ Phòng Kho Sau"
          position={[1.45, 0, -2.4]}
          width={1.08}
          swingSign={1}
        />
        <HingedRoomDoor
          fixtureId="rear_exit_locked"
          label="Cửa Sắt Hẻm Sau"
          position={[-1.6, 0, -6.0]}
          width={1.05}
          color="#4a5057"
          lockedMessage="Cửa hậu ra hẻm sau đang bị chèn thanh gỗ và khóa chốt từ bên trong."
        />

        <RetailShelfUnit
          position={GROCERY_CONTAINERS.shelfFrontLeft.position}
          slots={GROCERY_CONTAINERS.shelfFrontLeft.slots}
        />
        <RetailShelfUnit
          position={GROCERY_CONTAINERS.shelfFrontCenter.position}
          slots={GROCERY_CONTAINERS.shelfFrontCenter.slots}
          doubleSided
        />
        <RetailShelfUnit
          position={GROCERY_CONTAINERS.shelfWallWest.position}
          rotationY={GROCERY_CONTAINERS.shelfWallWest.rotationY}
          slots={GROCERY_CONTAINERS.shelfWallWest.slots}
        />
        <GlassDoorFridge
          position={GROCERY_CONTAINERS.drinkFridge.position}
          rotationY={GROCERY_CONTAINERS.drinkFridge.rotationY}
          slots={GROCERY_CONTAINERS.drinkFridge.slots}
        />
        <CashierCounterUnit
          position={GROCERY_CONTAINERS.cashierCounter.position}
          drawerSlots={GROCERY_CONTAINERS.cashierCounter.drawerSlots}
          underCounterSlots={GROCERY_CONTAINERS.cashierCounter.underCounterSlots}
        />
        <RetailShelfUnit
          position={GROCERY_CONTAINERS.backroomRack.position}
          slots={GROCERY_CONTAINERS.backroomRack.slots}
          ironStyle
        />

        <GroceryBackroomProps />
        <DroppedLootBodies />
      </group>
    </Physics>
  );
}
