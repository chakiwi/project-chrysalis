import { ContainerSlotSpec } from '../types/game';
import { buildThreeSlotTiers } from './lootSpawner';

/**
 * Sơ đồ toàn bộ các Container & Slot chuẩn hóa của Prefab #1: Tiệm Tạp Hóa (10m x 12m)
 * Tách riêng file khai báo slot để cả LootSpawner và 3D Components đọc chung 1 nguồn chuẩn.
 */
export const GROCERY_STORE_ID = 'grocery_store_01';

export const GROCERY_CONTAINERS = {
  shelfFrontLeft: {
    id: 'shelf_front_left',
    label: 'Kệ Hàng Khô Dãy Trái',
    position: [-2.55, 0, 1.9] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers(
      'shelf_front_left',
      'grocery_retail_shelf',
      'Kệ Dãy Trái',
      [0.36, 0.88, 1.4],
      0.48,
      0.12
    ),
  },
  shelfFrontCenter: {
    id: 'shelf_front_center',
    label: 'Kệ Gia Vị & Đồ Hộp Giữa',
    position: [0.15, 0, 1.9] as [number, number, number],
    rotationY: 0,
    slots: [
      // Kệ đôi 2 mặt (mặt trước + mặt sau, mỗi tầng 3 slot chuẩn!)
      ...buildThreeSlotTiers(
        'shelf_front_center_a',
        'grocery_retail_shelf',
        'Kệ Giữa (Mặt Trước)',
        [0.36, 0.88, 1.4],
        0.48,
        0.16
      ),
      ...buildThreeSlotTiers(
        'shelf_front_center_b',
        'grocery_retail_shelf',
        'Kệ Giữa (Mặt Sau)',
        [0.36, 0.88, 1.4],
        0.48,
        -0.16
      ),
    ],
  },
  shelfWallWest: {
    id: 'shelf_wall_west',
    label: 'Kệ Áp Tường Tây',
    position: [-4.45, 0, -0.35] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers(
      'shelf_wall_west',
      'grocery_retail_shelf',
      'Kệ Tường Tây',
      [0.36, 0.88, 1.4],
      0.48,
      0.12
    ),
  },
  drinkFridge: {
    id: 'fridge_east_01',
    label: 'Tủ Mát Nước Giải Khát',
    position: [4.38, 0, 0.7] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers(
      'fridge_east_01',
      'grocery_fridge',
      'Tủ Mát',
      [0.48, 0.96, 1.42],
      0.38,
      0.04
    ),
  },
  cashierCounter: {
    id: 'cashier_counter_01',
    label: 'Quầy Thu Ngân',
    position: [2.75, 0, 3.85] as [number, number, number],
    rotationY: 0,
    drawerSlots: [
      {
        slotId: 'cashier_drawer_slot_0',
        containerId: 'cashier_counter_01',
        containerType: 'cashier_drawer',
        label: 'Ngăn Kéo Thu Ngân (Trái)',
        localOffset: [-0.16, -0.05, -0.14],
      },
      {
        slotId: 'cashier_drawer_slot_1',
        containerId: 'cashier_counter_01',
        containerType: 'cashier_drawer',
        label: 'Ngăn Kéo Thu Ngân (Phải)',
        localOffset: [0.16, -0.05, -0.14],
      },
    ] as ContainerSlotSpec[],
    underCounterSlots: [
      {
        slotId: 'under_counter_slot_0',
        containerId: 'cashier_counter_01',
        containerType: 'under_counter',
        label: 'Hộc Gầm Quầy (Khoang Trái Trong)',
        localOffset: [-0.6, 0.16, -0.12],
      },
      {
        slotId: 'under_counter_slot_1',
        containerId: 'cashier_counter_01',
        containerType: 'under_counter',
        label: 'Hộc Gầm Quầy (Khoang Trái Ngoài)',
        localOffset: [-0.3, 0.16, -0.12],
      },
      {
        slotId: 'under_counter_slot_2',
        containerId: 'cashier_counter_01',
        containerType: 'under_counter',
        label: 'Hộc Gầm Quầy (Khoang Phải)',
        localOffset: [0.38, 0.16, -0.12],
      },
    ] as ContainerSlotSpec[],
  },
  backroomRack: {
    id: 'backroom_iron_rack',
    label: 'Kệ Sắt Kho Sau',
    position: [-2.85, 0, -5.2] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers(
      'backroom_iron_rack',
      'grocery_backroom_rack',
      'Kệ Sắt Kho Sau',
      [0.36, 0.9, 1.44],
      0.52,
      0.06
    ),
  },
};

export const ALL_GROCERY_SLOTS: ContainerSlotSpec[] = [
  ...GROCERY_CONTAINERS.shelfFrontLeft.slots,
  ...GROCERY_CONTAINERS.shelfFrontCenter.slots,
  ...GROCERY_CONTAINERS.shelfWallWest.slots,
  ...GROCERY_CONTAINERS.drinkFridge.slots,
  ...GROCERY_CONTAINERS.cashierCounter.drawerSlots,
  ...GROCERY_CONTAINERS.cashierCounter.underCounterSlots,
  ...GROCERY_CONTAINERS.backroomRack.slots,
];
