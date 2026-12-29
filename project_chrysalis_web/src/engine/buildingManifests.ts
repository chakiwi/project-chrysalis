import { ActiveSceneId, ContainerSlotSpec } from '../types/game';
import { buildThreeSlotTiers } from './lootSpawner';
import { ALL_GROCERY_SLOTS, GROCERY_STORE_ID } from './groceryManifest';

export const HARDWARE_STORE_ID = 'hardware_store_01';
export const PHARMACY_STORE_ID = 'pharmacy_store_01';
export const MINIMART_STORE_ID = 'mini_mart_01';
export const GAS_STATION_ID = 'gas_station_01';

/* --- 1. MANIFEST TIỆM VẬT LIỆU XÂY DỰNG (12m x 13m: X ∈ [-6, 6], Z ∈ [-6.5, 6.5]) --- */
export const HARDWARE_CONTAINERS = {
  rackWestA: {
    position: [-5.36, 0, 3.3] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers('hw_rack_west_a', 'hardware_heavy_rack', 'Kệ Sắt Tải Nặng Tây A', [0.36, 0.88, 1.4], 0.5, 0.1),
  },
  rackWestB: {
    position: [-5.36, 0, 1.1] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers('hw_rack_west_b', 'hardware_heavy_rack', 'Kệ Sắt Tải Nặng Tây B', [0.36, 0.88, 1.4], 0.5, 0.1),
  },
  rackCenterA: {
    position: [-2.15, 0, 3.0] as [number, number, number],
    rotationY: 0,
    slots: [
      ...buildThreeSlotTiers('hw_rack_center_a_f', 'hardware_heavy_rack', 'Kệ Đôi Giữa A (Trước)', [0.36, 0.88, 1.4], 0.5, 0.16),
      ...buildThreeSlotTiers('hw_rack_center_a_b', 'hardware_heavy_rack', 'Kệ Đôi Giữa A (Sau)', [0.36, 0.88, 1.4], 0.5, -0.16),
    ],
  },
  rackCenterB: {
    position: [-2.15, 0, 0.35] as [number, number, number],
    rotationY: 0,
    slots: [
      ...buildThreeSlotTiers('hw_rack_center_b_f', 'hardware_heavy_rack', 'Kệ Đôi Giữa B (Trước)', [0.36, 0.88, 1.4], 0.5, 0.16),
      ...buildThreeSlotTiers('hw_rack_center_b_b', 'hardware_heavy_rack', 'Kệ Đôi Giữa B (Sau)', [0.36, 0.88, 1.4], 0.5, -0.16),
    ],
  },
  rackEastFront: {
    position: [5.36, 0, 1.85] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('hw_rack_east_a', 'hardware_heavy_rack', 'Kệ Sắt Tải Nặng Đông', [0.36, 0.88, 1.4], 0.5, 0.1),
  },
  rackBackroom: {
    position: [-3.5, 0, -5.75] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('hw_rack_back', 'hardware_heavy_rack', 'Kệ Vật Tư Kho Xưởng', [0.36, 0.88, 1.4], 0.5, 0.1),
  },
  workbench: {
    position: [5.18, 0, -1.05] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: [
      { slotId: 'hw_bench_slot_0', containerId: 'hw_workbench', containerType: 'hardware_workbench', label: 'Mặt Bàn Cưa (Trái)', localOffset: [-0.52, 0.91, 0.14] },
      { slotId: 'hw_bench_slot_1', containerId: 'hw_workbench', containerType: 'hardware_workbench', label: 'Mặt Bàn Cưa (Phải)', localOffset: [0.56, 0.91, 0.14] },
      { slotId: 'hw_bench_slot_2', containerId: 'hw_workbench', containerType: 'hardware_workbench', label: 'Gầm Bàn Chế Tạo', localOffset: [-0.35, 0.24, 0.05] },
    ] as ContainerSlotSpec[],
  },
  counter: {
    position: [2.85, 0, 4.35] as [number, number, number],
    topSlot: {
      slotId: 'hw_counter_top_slot_0',
      containerId: 'hw_counter',
      containerType: 'hardware_counter',
      label: 'Mặt Quầy Kế Toán Vật Liệu',
      localOffset: [0.36, 0.98, 0.04],
    } as ContainerSlotSpec,
    drawerSlots: [
      { slotId: 'hw_drawer_0', containerId: 'hw_counter', containerType: 'hardware_counter', label: 'Ngăn Kéo Quầy Vật Liệu (Trái)', localOffset: [-0.16, -0.05, -0.14] },
      { slotId: 'hw_drawer_1', containerId: 'hw_counter', containerType: 'hardware_counter', label: 'Ngăn Kéo Quầy Vật Liệu (Phải)', localOffset: [0.16, -0.05, -0.14] },
    ] as ContainerSlotSpec[],
    underSlots: [
      { slotId: 'hw_under_0', containerId: 'hw_counter', containerType: 'hardware_counter', label: 'Gầm Quầy Vật Liệu (Trái)', localOffset: [-0.58, 0.16, -0.12] },
      { slotId: 'hw_under_1', containerId: 'hw_counter', containerType: 'hardware_counter', label: 'Gầm Quầy Vật Liệu (Phải)', localOffset: [0.38, 0.16, -0.12] },
    ] as ContainerSlotSpec[],
  },
};

export const ALL_HARDWARE_SLOTS: ContainerSlotSpec[] = [
  ...HARDWARE_CONTAINERS.rackWestA.slots,
  ...HARDWARE_CONTAINERS.rackWestB.slots,
  ...HARDWARE_CONTAINERS.rackCenterA.slots,
  ...HARDWARE_CONTAINERS.rackCenterB.slots,
  ...HARDWARE_CONTAINERS.rackEastFront.slots,
  ...HARDWARE_CONTAINERS.rackBackroom.slots,
  ...HARDWARE_CONTAINERS.workbench.slots,
  HARDWARE_CONTAINERS.counter.topSlot,
  ...HARDWARE_CONTAINERS.counter.drawerSlots,
  ...HARDWARE_CONTAINERS.counter.underSlots,
];

/* --- 2. MANIFEST HIỆU THUỐC TÂY GPP (10.4m x 12m: X ∈ [-5.2, 5.2], Z ∈ [-6.0, 6.0]) --- */
export const PHARMACY_CONTAINERS = {
  // Hệ 4 cột tủ dược ngăn kéo kịch trần ốp kín toàn bộ tường sau quầy chữ L
  apothCol1: {
    position: [-1.55, 0, -2.24] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('ph_apoth_col1', 'pharmacy_medicine_shelf', 'Tủ Dược Sau Quầy #1', [0.76, 1.18, 1.6], 0.46, 0.08),
  },
  apothCol2: {
    position: [0.12, 0, -2.24] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('ph_apoth_col2', 'pharmacy_medicine_shelf', 'Tủ Dược Sau Quầy #2', [0.76, 1.18, 1.6], 0.46, 0.08),
  },
  apothCol3: {
    position: [1.79, 0, -2.24] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('ph_apoth_col3', 'pharmacy_glass_counter', 'Tủ Thuốc Kê Đơn #3', [0.76, 1.18, 1.6], 0.46, 0.08),
  },
  apothCol4: {
    position: [3.46, 0, -2.24] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('ph_apoth_col4', 'pharmacy_medicine_shelf', 'Tủ Dược Sau Quầy #4', [0.76, 1.18, 1.6], 0.46, 0.08),
  },
  // Khu Thực Phẩm Chức Năng / OTC tường Tây & Đông + Tủ lạnh Vắc-xin chuyên dụng
  cabWestA: {
    position: [-4.82, 0, 3.3] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers('ph_cab_west_a', 'pharmacy_medicine_shelf', 'Kệ Thực Phẩm Chức Năng A', [0.76, 1.18, 1.6], 0.46, 0.08),
  },
  cabWestB: {
    position: [-4.82, 0, 1.35] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers('ph_cab_west_b', 'pharmacy_medicine_shelf', 'Kệ Thuốc Không Kê Đơn B', [0.76, 1.18, 1.6], 0.46, 0.08),
  },
  vaccineFridge: {
    position: [-4.72, 0, -0.68] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers('ph_vaccine_fridge_c', 'pharmacy_glass_counter', 'Tủ Lạnh Bảo Quản Vắc-xin', [0.48, 0.96, 1.42], 0.28, 0.04),
  },
  cabEast: {
    position: [4.82, 0, 1.9] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('ph_cab_east', 'pharmacy_medicine_shelf', 'Tủ Y Tế & Băng Gạc Sơ Cứu', [0.76, 1.18, 1.6], 0.46, 0.08),
  },
  // Quầy Kính Chữ L Dài (Ghim sẵn Sổ Theo Dõi Đơn Thuốc ở ph_counter_top_slot_0)
  glassCounter: {
    position: [1.1, 0, -0.05] as [number, number, number],
    topSlots: [
      { slotId: 'ph_counter_top_slot_0', containerId: 'ph_counter', containerType: 'pharmacy_glass_counter', label: 'Mặt Quầy Kính Dược Sĩ', localOffset: [-0.48, 0.99, 0.02] },
      { slotId: 'ph_counter_top_slot_1', containerId: 'ph_counter', containerType: 'pharmacy_glass_counter', label: 'Khay Đưa Thuốc Cho Khách', localOffset: [0.05, 0.99, 0.06] },
      { slotId: 'ph_counter_showcase_1', containerId: 'ph_counter', containerType: 'pharmacy_glass_counter', label: 'Khay Kính Trưng Bày Thuốc', localOffset: [0.12, 0.61, 0.06] },
    ] as ContainerSlotSpec[],
    drawerSlots: [
      { slotId: 'ph_drawer_0', containerId: 'ph_counter', containerType: 'pharmacy_glass_counter', label: 'Ngăn Kéo Thuốc Kiểm Soát (Trái)', localOffset: [-0.15, -0.05, -0.12] },
      { slotId: 'ph_drawer_1', containerId: 'ph_counter', containerType: 'pharmacy_glass_counter', label: 'Ngăn Kéo Thuốc Kiểm Soát (Phải)', localOffset: [0.15, -0.05, -0.12] },
    ] as ContainerSlotSpec[],
  },
  // 2 Kệ Kho Thuốc Y Tế Phòng Sau
  backStorageRackA: {
    position: [-1.55, 0, -5.35] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('ph_back_rack_a', 'pharmacy_backroom_storage', 'Kệ Kho Dược A', [0.36, 0.88, 1.4], 0.48, 0.1),
  },
  backStorageRackB: {
    position: [0.45, 0, -5.35] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('ph_back_rack_b', 'pharmacy_backroom_storage', 'Kệ Kho Dược B', [0.36, 0.88, 1.4], 0.48, 0.1),
  },
};

export const ALL_PHARMACY_SLOTS: ContainerSlotSpec[] = [
  ...PHARMACY_CONTAINERS.apothCol1.slots,
  ...PHARMACY_CONTAINERS.apothCol2.slots,
  ...PHARMACY_CONTAINERS.apothCol3.slots,
  ...PHARMACY_CONTAINERS.apothCol4.slots,
  ...PHARMACY_CONTAINERS.cabWestA.slots,
  ...PHARMACY_CONTAINERS.cabWestB.slots,
  ...PHARMACY_CONTAINERS.vaccineFridge.slots,
  ...PHARMACY_CONTAINERS.cabEast.slots,
  ...PHARMACY_CONTAINERS.glassCounter.topSlots,
  ...PHARMACY_CONTAINERS.glassCounter.drawerSlots,
  ...PHARMACY_CONTAINERS.backStorageRackA.slots,
  ...PHARMACY_CONTAINERS.backStorageRackB.slots,
];

/* --- 3. MANIFEST SIÊU THỊ MINI 24H (16m x 16m: X ∈ [-8, 8], Z ∈ [-8, 8]) --- */
function buildGondolaRow(rowIndex: number, xPos: number, rowName: string) {
  const prefix = `mm_gondola_${rowIndex}`;
  return {
    xPos,
    modAPos: [xPos, 0, 1.38] as [number, number, number],
    modASlots: [
      ...buildThreeSlotTiers(`${prefix}_ma_l`, 'minimart_aisle_shelf', `${rowName}A (Đông)`, [0.36, 0.88, 1.4], 0.48, 0.16),
      ...buildThreeSlotTiers(`${prefix}_ma_r`, 'minimart_aisle_shelf', `${rowName}A (Tây)`, [0.36, 0.88, 1.4], 0.48, -0.16),
    ],
    modBPos: [xPos, 0, -0.34] as [number, number, number],
    modBSlots: [
      ...buildThreeSlotTiers(`${prefix}_mb_l`, 'minimart_aisle_shelf', `${rowName}B (Đông)`, [0.36, 0.88, 1.4], 0.48, 0.16),
      ...buildThreeSlotTiers(`${prefix}_mb_r`, 'minimart_aisle_shelf', `${rowName}B (Tây)`, [0.36, 0.88, 1.4], 0.48, -0.16),
    ],
    endCapPos: [xPos, 0, 2.46] as [number, number, number],
    endCapSlots: buildThreeSlotTiers(`${prefix}_ec`, 'minimart_aisle_shelf', `Kệ Khuyến Mãi Đầu ${rowName}`, [0.38, 0.9], 0.21, 0.05),
  };
}

const GONDOLA_ROWS = [
  buildGondolaRow(1, -5.3, 'Dãy 1'),
  buildGondolaRow(2, -3.0, 'Dãy 2'),
  buildGondolaRow(3, -0.7, 'Dãy 3'),
  buildGondolaRow(4, 1.6, 'Dãy 4'),
  buildGondolaRow(5, 3.9, 'Dãy 5'),
];

export const MINIMART_CONTAINERS = {
  gondolaRows: GONDOLA_ROWS,
  // Tường 5 Tủ Mát Đồ Uống chạy dài liên hoàn dọc tường Đông
  coolerA: {
    position: [7.36, 0, 3.06] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('mm_cooler_a', 'minimart_cooler', 'Tủ Mát Số 1', [0.48, 0.96, 1.42], 0.38, 0.04),
  },
  coolerB: {
    position: [7.36, 0, 1.7] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('mm_cooler_b', 'minimart_cooler', 'Tủ Mát Số 2', [0.48, 0.96, 1.42], 0.38, 0.04),
  },
  coolerC: {
    position: [7.36, 0, 0.34] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('mm_cooler_c', 'minimart_cooler', 'Tủ Mát Số 3', [0.48, 0.96, 1.42], 0.38, 0.04),
  },
  coolerD: {
    position: [7.36, 0, -1.02] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('mm_cooler_d', 'minimart_cooler', 'Tủ Mát Số 4', [0.48, 0.96, 1.42], 0.38, 0.04),
  },
  coolerE: {
    position: [7.36, 0, -2.38] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('mm_cooler_e', 'minimart_cooler', 'Tủ Mát Số 5', [0.48, 0.96, 1.42], 0.38, 0.04),
  },
  // Tủ đông nằm nắp kính trượt đặt gần khu thu ngân / lối vào
  chestFreezer: {
    position: [2.45, 0, 5.15] as [number, number, number],
    rotationY: 0,
    slots: [
      { slotId: 'mm_freezer_s0', containerId: 'mm_chest_freezer_c', containerType: 'minimart_cooler', label: 'Tủ Đông Kem (Trái - Trước)', localOffset: [-0.46, 0.56, 0.14] },
      { slotId: 'mm_freezer_s1', containerId: 'mm_chest_freezer_c', containerType: 'minimart_cooler', label: 'Tủ Đông Kem (Giữa - Trước)', localOffset: [-0.18, 0.56, 0.14] },
      { slotId: 'mm_freezer_s2', containerId: 'mm_chest_freezer_c', containerType: 'minimart_cooler', label: 'Tủ Đông Kem (Phải - Trước)', localOffset: [0.1, 0.56, 0.14] },
      { slotId: 'mm_freezer_s3', containerId: 'mm_chest_freezer_c', containerType: 'minimart_cooler', label: 'Tủ Đông Kem (Trái - Sau)', localOffset: [-0.46, 0.56, -0.14] },
      { slotId: 'mm_freezer_s4', containerId: 'mm_chest_freezer_c', containerType: 'minimart_cooler', label: 'Tủ Đông Kem (Giữa - Sau)', localOffset: [-0.18, 0.56, -0.14] },
      { slotId: 'mm_freezer_s5', containerId: 'mm_chest_freezer_c', containerType: 'minimart_cooler', label: 'Tủ Đông Kem (Phải - Sau)', localOffset: [0.1, 0.56, -0.14] },
    ] as ContainerSlotSpec[],
  },
  // Quầy thu ngân chữ L 2 máy POS
  checkoutCounter: {
    position: [-4.45, 0, 5.15] as [number, number, number],
    drawerSlots: [
      { slotId: 'mm_cashier_drawer_0', containerId: 'mm_cashier', containerType: 'cashier_drawer', label: 'Ngăn Kéo Thu Ngân Siêu Thị 1', localOffset: [-0.16, -0.05, -0.14] },
      { slotId: 'mm_cashier_drawer_1', containerId: 'mm_cashier', containerType: 'cashier_drawer', label: 'Ngăn Kéo Thu Ngân Siêu Thị 2', localOffset: [0.16, -0.05, -0.14] },
    ] as ContainerSlotSpec[],
    underSlots: [
      { slotId: 'mm_cashier_under_0', containerId: 'mm_cashier', containerType: 'under_counter', label: 'Hộc Gầm Quầy Siêu Thị (Trái)', localOffset: [-0.75, 0.16, -0.12] },
      { slotId: 'mm_cashier_under_1', containerId: 'mm_cashier', containerType: 'under_counter', label: 'Hộc Gầm Quầy Siêu Thị (Phải)', localOffset: [-0.18, 0.16, -0.12] },
    ] as ContainerSlotSpec[],
  },
  // 3 Kệ Sắt Kho Nhập Hàng Phía Sau (+ 1 Kệ Thùng Carton Tĩnh = 4 Kệ Kho)
  warehouseRackA: {
    position: [-5.9, 0, -7.25] as [number, number, number],
    slots: buildThreeSlotTiers('mm_wh_rack_a', 'minimart_warehouse_rack', 'Kệ Kho Nhập Hàng A', [0.36, 0.9, 1.44], 0.52, 0.08),
  },
  warehouseRackB: {
    position: [-3.9, 0, -7.25] as [number, number, number],
    slots: buildThreeSlotTiers('mm_wh_rack_b', 'minimart_warehouse_rack', 'Kệ Kho Nhập Hàng B', [0.36, 0.9, 1.44], 0.52, 0.08),
  },
  warehouseRackC: {
    position: [-6.8, 0, -5.3] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers('mm_wh_rack_c', 'minimart_warehouse_rack', 'Kệ Kho Nhập Hàng C', [0.36, 0.9, 1.44], 0.52, 0.08),
  },
  supervisorDeskSlot: {
    slotId: 'mm_desk_top_slot_0',
    containerId: 'mm_office_desk',
    containerType: 'minimart_warehouse_rack',
    label: 'Bàn Giám Sát CCTV Ca Đêm',
    localOffset: [4.85, 0.83, -6.82],
  } as ContainerSlotSpec,
};

export const ALL_MINIMART_SLOTS: ContainerSlotSpec[] = [
  ...GONDOLA_ROWS.flatMap((r) => [...r.modASlots, ...r.modBSlots, ...r.endCapSlots]),
  ...MINIMART_CONTAINERS.coolerA.slots,
  ...MINIMART_CONTAINERS.coolerB.slots,
  ...MINIMART_CONTAINERS.coolerC.slots,
  ...MINIMART_CONTAINERS.coolerD.slots,
  ...MINIMART_CONTAINERS.coolerE.slots,
  ...MINIMART_CONTAINERS.chestFreezer.slots,
  ...MINIMART_CONTAINERS.checkoutCounter.drawerSlots,
  ...MINIMART_CONTAINERS.checkoutCounter.underSlots,
  ...MINIMART_CONTAINERS.warehouseRackA.slots,
  ...MINIMART_CONTAINERS.warehouseRackB.slots,
  ...MINIMART_CONTAINERS.warehouseRackC.slots,
  MINIMART_CONTAINERS.supervisorDeskSlot,
];


/* --- 4. MANIFEST TRẠM XĂNG & TIỆN ÍCH 24H (Nhà 12m x 9m tại Z ∈ [-9.5, -0.5] + Sân Bơm Z ∈ [2.4, 10.6]) --- */
function buildVendingSlots(containerId: string, label: string): ContainerSlotSpec[] {
  const posNames = ['Trái', 'Giữa', 'Phải'];
  const xCoords = [-0.31, -0.11, 0.09];
  const tierHeights = [0.675, 1.055, 1.435];
  const specs: ContainerSlotSpec[] = [];
  tierHeights.forEach((y, tIdx) => {
    xCoords.forEach((x, sIdx) => {
      specs.push({
        slotId: `${containerId}_t${tIdx + 1}_s${sIdx}`,
        containerId,
        containerType: 'vending_machine',
        label: `${label} • Khay ${tIdx + 1} (${posNames[sIdx]})`,
        localOffset: [x, y, 0.02],
      });
    });
  });
  return specs;
}

export const GAS_STATION_CONTAINERS = {
  shelfCenter: {
    position: [0.6, 0, -3.2] as [number, number, number],
    rotationY: 0,
    slots: [
      ...buildThreeSlotTiers('gs_shelf_center_f', 'gas_station_shelf', 'Kệ Tiện Ích Giữa (Trước)', [0.36, 0.88, 1.4], 0.48, 0.16),
      ...buildThreeSlotTiers('gs_shelf_center_b', 'gas_station_shelf', 'Kệ Tiện Ích Giữa (Sau)', [0.36, 0.88, 1.4], 0.48, -0.16),
    ],
  },
  shelfWest: {
    position: [-5.36, 0, -2.5] as [number, number, number],
    rotationY: Math.PI / 2,
    slots: buildThreeSlotTiers('gs_shelf_west', 'gas_station_shelf', 'Kệ Hàng Tường Tây', [0.36, 0.88, 1.4], 0.48, 0.1),
  },
  fridgeA: {
    position: [5.42, 0, -2.1] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('gs_fridge_a', 'grocery_fridge', 'Tủ Mát Trạm Xăng #1', [0.48, 0.96, 1.42], 0.36, 0.04),
  },
  fridgeB: {
    position: [5.42, 0, -3.7] as [number, number, number],
    rotationY: -Math.PI / 2,
    slots: buildThreeSlotTiers('gs_fridge_b', 'grocery_fridge', 'Tủ Mát Trạm Xăng #2', [0.48, 0.96, 1.42], 0.36, 0.04),
  },
  vendingFront: {
    position: [4.55, 0, 0.04] as [number, number, number],
    rotationY: 0,
    slots: buildVendingSlots('gs_vending_01', 'Máy Bán Nước 24H'),
  },
  cashierCounter: {
    position: [-3.55, 0, -4.35] as [number, number, number],
    drawerSlots: [
      {
        slotId: 'gs_cashier_drawer_slot_0',
        containerId: 'gs_cashier',
        containerType: 'cashier_drawer',
        label: 'Ngăn Kéo Thu Ngân Trạm Xăng (Trái)',
        localOffset: [-0.15, -0.04, -0.14],
      },
      {
        slotId: 'gs_cashier_drawer_slot_1',
        containerId: 'gs_cashier',
        containerType: 'cashier_drawer',
        label: 'Ngăn Kéo Thu Ngân Trạm Xăng (Phải)',
        localOffset: [0.16, -0.04, -0.14],
      },
    ] as ContainerSlotSpec[],
    underCounterSlots: [
      {
        slotId: 'gs_under_counter_slot_0',
        containerId: 'gs_cashier',
        containerType: 'under_counter',
        label: 'Hộc Gầm Quầy Trạm Xăng (Trái)',
        localOffset: [-0.56, 0.16, -0.12],
      },
      {
        slotId: 'gs_under_counter_slot_1',
        containerId: 'gs_cashier',
        containerType: 'under_counter',
        label: 'Hộc Gầm Quầy Trạm Xăng (Giữa)',
        localOffset: [0.12, 0.16, -0.12],
      },
      {
        slotId: 'gs_under_counter_slot_2',
        containerId: 'gs_cashier',
        containerType: 'under_counter',
        label: 'Hộc Gầm Quầy Trạm Xăng (Phải)',
        localOffset: [0.52, 0.16, -0.12],
      },
    ] as ContainerSlotSpec[],
  },
  backroomRack: {
    position: [-4.25, 0, -8.86] as [number, number, number],
    rotationY: 0,
    slots: buildThreeSlotTiers('gs_back_rack', 'grocery_backroom_rack', 'Kệ Sắt Kho Trạm Xăng', [0.36, 0.88, 1.4], 0.48, 0.1),
  },
};

export const ALL_GAS_STATION_SLOTS: ContainerSlotSpec[] = [
  ...GAS_STATION_CONTAINERS.shelfCenter.slots,
  ...GAS_STATION_CONTAINERS.shelfWest.slots,
  ...GAS_STATION_CONTAINERS.fridgeA.slots,
  ...GAS_STATION_CONTAINERS.fridgeB.slots,
  ...GAS_STATION_CONTAINERS.vendingFront.slots,
  ...GAS_STATION_CONTAINERS.cashierCounter.drawerSlots,
  ...GAS_STATION_CONTAINERS.cashierCounter.underCounterSlots,
  ...GAS_STATION_CONTAINERS.backroomRack.slots,
];

export function getManifestForScene(scene: ActiveSceneId): {
  buildingId: string;
  slots: ContainerSlotSpec[];
} | null {
  switch (scene) {
    case 'grocery_store':
      return { buildingId: GROCERY_STORE_ID, slots: ALL_GROCERY_SLOTS };
    case 'hardware_store':
      return { buildingId: HARDWARE_STORE_ID, slots: ALL_HARDWARE_SLOTS };
    case 'pharmacy_store':
      return { buildingId: PHARMACY_STORE_ID, slots: ALL_PHARMACY_SLOTS };
    case 'mini_mart':
      return { buildingId: MINIMART_STORE_ID, slots: ALL_MINIMART_SLOTS };
    case 'gas_station':
      return { buildingId: GAS_STATION_ID, slots: ALL_GAS_STATION_SLOTS };
    default:
      return null;
  }
}
