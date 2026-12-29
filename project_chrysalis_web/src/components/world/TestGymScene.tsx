import { useEffect, useRef } from 'react';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerController } from '../../engine/PlayerController';
import { playerRuntime } from '../../engine/interactionRegistry';
import { LightingAndFloor } from './LightingAndFloor';
import { DynamicPropsGroup } from './DynamicPropsGroup';
import { ShelfAndStorables } from './ShelfAndStorables';
import { DoorAndCabinet } from './DoorAndCabinet';
import { CluesAndDevicesGroup } from './CluesAndDevicesGroup';
import { StorageChest } from './StorageChest';
import { useGameStore } from '../../store/useGameStore';

export function TestGymScene() {
  const interactablesRef = useRef<THREE.Group>(null);

  useEffect(() => {
    playerRuntime.interactablesRoot = interactablesRef.current;
    return () => {
      playerRuntime.interactablesRoot = null;
    };
  }, []);

  // Khởi tạo rương test với 4 vật phẩm mẫu từ items.json
  useEffect(() => {
    const chestId = 'chest_test_gym_01';
    const existing = useGameStore.getState().chests[chestId];
    if (!existing) {
      const sampleItems = [
        {
          instanceId: 'chest_item_noodle_01',
          defId: 'noodle_pack_beef',
          name: 'Mì Gói Bò Hầm Khẩn Cấp',
          color: '#c94a38',
          accentColor: '#f0c96b',
          iconLabel: 'MÌ',
        },
        {
          instanceId: 'chest_item_beans_01',
          defId: 'canned_beans',
          name: 'Đậu Hầm Đóng Hộp',
          color: '#b55239',
          accentColor: '#dfd0b0',
          iconLabel: 'ĐẬU',
        },
        {
          instanceId: 'chest_item_sardine_01',
          defId: 'canned_sardines',
          name: 'Cá Mòi Sốt Cà',
          color: '#3d6b7d',
          accentColor: '#e3d3b1',
          iconLabel: 'CÁ',
        },
        {
          instanceId: 'chest_item_water_01',
          defId: 'water_bottle_pure',
          name: 'Nước Lọc Đóng Chai 500ml',
          color: '#76a5bd',
          accentColor: '#2b6e96',
          iconLabel: 'NƯỚC',
        },
      ];
      useGameStore.setState((s) => ({
        chests: {
          ...s.chests,
          [chestId]: {
            chestId,
            maxSlots: 12,
            items: sampleItems,
            isOpen: false,
          },
        },
      }));
    }
  }, []);

  return (
    <Physics gravity={[0, -14.5, 0]}>
      <LightingAndFloor />
      <PlayerController />
      <group ref={interactablesRef}>
        <DynamicPropsGroup />
        <ShelfAndStorables />
        <DoorAndCabinet />
        <CluesAndDevicesGroup />
        {/* Rương chứa đồ đặt gần điểm spawn (phía trước bên phải) */}
        <StorageChest chestId="chest_test_gym_01" position={[2.5, 0, 3]} maxSlots={12} />
      </group>
    </Physics>
  );
}
