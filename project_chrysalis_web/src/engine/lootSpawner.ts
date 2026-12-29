import rawItems from '../data/items.json';
import rawLootTables from '../data/loot_tables.json';
import {
  BuildingLootPreset,
  CatalogItemDefinition,
  ContainerSlotSpec,
  LootContainerType,
  LootTableDefinition,
  SpawnedLootInstance,
} from '../types/game';

const catalogList = (rawItems as { items: CatalogItemDefinition[] }).items;

export const CATALOG_ITEMS: CatalogItemDefinition[] = catalogList;

export const CATALOG_BY_ID: Record<string, CatalogItemDefinition> = Object.fromEntries(
  catalogList.map((item) => [item.id, item])
);

const parsedLoot = rawLootTables as unknown as {
  tables: Record<LootContainerType, LootTableDefinition>;
  buildingConfigs: Record<string, BuildingLootPreset>;
};

export const LOOT_TABLES = parsedLoot.tables;
export const BUILDING_LOOT_CONFIGS = parsedLoot.buildingConfigs;

/** Băm chuỗi FNV-1a 32-bit để kết hợp buildingId + seed đồng nhất trên mọi máy Co-op */
function hashStringFNV1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Bộ sinh số giả ngẫu nhiên Mulberry32 tất định (Deterministic PRNG) */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Helper tạo danh sách 3 slot/tầng chuẩn Quy Chuẩn Step 1 */
export function buildThreeSlotTiers(
  containerId: string,
  containerType: LootContainerType,
  containerLabel: string,
  tierHeights: number[],
  xSpread = 0.48,
  zOffset = 0
): ContainerSlotSpec[] {
  const posNames = ['Trái', 'Giữa', 'Phải'];
  const xCoords = [-xSpread, 0, xSpread];
  const specs: ContainerSlotSpec[] = [];

  tierHeights.forEach((y, tIdx) => {
    xCoords.forEach((x, sIdx) => {
      specs.push({
        slotId: `${containerId}_t${tIdx + 1}_s${sIdx}`,
        containerId,
        containerType,
        label: `${containerLabel} • Tầng ${tIdx + 1} (${posNames[sIdx]})`,
        localOffset: [x, y, zOffset],
      });
    });
  });

  return specs;
}

export interface LootSpawnResult {
  seed: number;
  buildingId: string;
  instances: SpawnedLootInstance[];
  totalSlots: number;
  filledSlots: number;
  pinnedCount: number;
}

/**
 * Thuật toán phân bổ vật phẩm theo Seed + Bảng tỷ lệ + Pinned Slots (Co-op Deterministic)
 */
export function spawnBuildingLoot(
  buildingId: string,
  seed: number,
  slots: ContainerSlotSpec[],
  customPinnedSlots?: Record<string, string>
): LootSpawnResult {
  const preset = BUILDING_LOOT_CONFIGS[buildingId];
  const pinnedMap: Record<string, string> = {
    ...(preset?.pinnedSlots ?? {}),
    ...(customPinnedSlots ?? {}),
  };

  const combinedSeed = (seed ^ hashStringFNV1a(buildingId)) >>> 0;
  const rng = createSeededRng(combinedSeed);

  // Sắp xếp cố định theo slotId để thứ tự mount React không bao giờ làm lệch kết quả Co-op
  const sortedSlots = [...slots].sort((a, b) => a.slotId.localeCompare(b.slotId));
  const instances: SpawnedLootInstance[] = [];
  let pinnedCount = 0;

  sortedSlots.forEach((slot, index) => {
    // 1. Ưu tiên tuyệt đối cho Pinned Slots (manh mối cốt truyện cố định)
    const pinnedItemId = pinnedMap[slot.slotId];
    if (pinnedItemId && CATALOG_BY_ID[pinnedItemId]) {
      pinnedCount += 1;
      instances.push({
        instanceId: `loot_${buildingId}_${seed}_pin_${index}_${pinnedItemId}`,
        itemId: pinnedItemId,
        slotId: slot.slotId,
        isPinned: true,
      });
      return;
    }

    const table = LOOT_TABLES[slot.containerType];
    if (!table || table.entries.length === 0) return;

    // 2. Kiểm tra tỷ lệ Slot trống (25% - 40%) tạo độ thưa tự nhiên
    const emptyRoll = rng();
    if (emptyRoll < table.emptyChance) {
      rng(); // tiêu thụ đều bước nhảy RNG
      return;
    }

    // 3. Quay trọng số Weighted Loot Roll
    const totalWeight = table.entries.reduce((acc, e) => acc + e.weight, 0);
    let pickRoll = rng() * totalWeight;
    let chosenId = table.entries[0].itemId;

    for (const entry of table.entries) {
      pickRoll -= entry.weight;
      if (pickRoll <= 0) {
        chosenId = entry.itemId;
        break;
      }
    }

    if (CATALOG_BY_ID[chosenId]) {
      instances.push({
        instanceId: `loot_${buildingId}_${seed}_${index}_${chosenId}`,
        itemId: chosenId,
        slotId: slot.slotId,
        isPinned: false,
      });
    }
  });

  return {
    seed,
    buildingId,
    instances,
    totalSlots: sortedSlots.length,
    filledSlots: instances.length,
    pinnedCount,
  };
}
