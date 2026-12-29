export type CameraMode = 'fps' | 'low_angle';
export type LightingMode = 'overcast_day' | 'night_neon';
export type GraphicsQuality = 'low' | 'balanced' | 'high';

export interface RenderPerfStats {
  calls: number;
  triangles: number;
  geometries: number;
  mergedMeshes: number;
  chunkMeshes: number;
}
export type ActiveSceneId =
  | 'test_gym'
  | 'grocery_store'
  | 'hardware_store'
  | 'pharmacy_store'
  | 'mini_mart'
  | 'gas_station';

export type ItemCategory =
  | 'dynamic_carry'
  | 'storable_food'
  | 'static_fixture'
  | 'clue_inspect'
  | 'device_radio'
  | 'device_lamp';

export type ShapeKind =
  | 'carton_box'
  | 'water_jug'
  | 'crowbar'
  | 'tin_can'
  | 'clue_bottle'
  | 'radio_set'
  | 'standing_lamp'
  | 'iron_shelf'
  | 'wooden_door'
  | 'drawer_cabinet';

export interface ClueMetadata {
  batchCode: string;
  subtitle: string;
  manufactureDate: string;
  sealColor: string;
  observationNotes: string[];
  anomalyWarning: string;
}

export interface RadioStationData {
  frequency: number;
  tolerance: number;
  title: string;
  transcript: string;
  signalType: 'emergency' | 'mystery' | 'numbers';
}

export interface TestItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  shape: ShapeKind;
  description: string;
  color: string;
  accentColor?: string;
  dimensions: [number, number, number];
  mass?: number;
  initialPosition: [number, number, number];
  initialRotation?: [number, number, number];
  initialSlotId?: string;
  insideDrawer?: boolean;
  iconLabel?: string;
  clue?: ClueMetadata;
}

export interface ShelfSlotDefinition {
  id: string;
  label: string;
  localOffset: [number, number, number];
}

export interface TestItemsDatabase {
  arena: {
    size: number;
    tileDivisions: number;
    fenceHeight: number;
  };
  dynamicProps: TestItemDefinition[];
  storableItems: TestItemDefinition[];
  fixtures: {
    shelf: TestItemDefinition & { slots: ShelfSlotDefinition[] };
    door: TestItemDefinition;
    cabinet: TestItemDefinition;
    inspectionTablePosition: [number, number, number];
  };
  cluesAndDevices: TestItemDefinition[];
  radioConfig: {
    minFreq: number;
    maxFreq: number;
    defaultFreq: number;
    targetFreq: number;
    stations: RadioStationData[];
  };
}

/* --- GIAI ĐOẠN 2+: CATALOG ITEMS & DETERMINISTIC LOOT TABLES --- */

export type CatalogCategory =
  | 'food'
  | 'water'
  | 'medical'
  | 'material'
  | 'tool'
  | 'misc'
  | 'clue_placeholder';

export type ItemRarity = 'common' | 'uncommon' | 'rare';

export type CatalogVisualShape =
  | 'flat_pack'
  | 'tin_can'
  | 'tin_can_low'
  | 'box_tall'
  | 'bottle'
  | 'soda_can'
  | 'tape_roll'
  | 'plank'
  | 'tool_bar'
  | 'flashlight_prop'
  | 'note_sheet';

export interface CatalogItemDefinition {
  id: string;
  name: string;
  category: CatalogCategory;
  rarity: ItemRarity;
  slotSize: number;
  visualShape: CatalogVisualShape;
  dimensions: [number, number, number];
  color: string;
  accentColor?: string;
  iconLabel: string;
  labelText?: string;
  description: string;
  clue?: ClueMetadata;
}

export type LootContainerType =
  | 'grocery_retail_shelf'
  | 'grocery_fridge'
  | 'grocery_backroom_rack'
  | 'cashier_drawer'
  | 'under_counter'
  | 'hardware_heavy_rack'
  | 'hardware_workbench'
  | 'hardware_counter'
  | 'pharmacy_medicine_shelf'
  | 'pharmacy_glass_counter'
  | 'pharmacy_backroom_storage'
  | 'minimart_aisle_shelf'
  | 'minimart_cooler'
  | 'minimart_warehouse_rack'
  | 'vending_machine'
  | 'gas_station_shelf'
  | 'workshop_heavy_rack';

export interface LootTableEntry {
  itemId: string;
  weight: number;
}

export interface LootTableDefinition {
  description: string;
  emptyChance: number;
  entries: LootTableEntry[];
}

export interface BuildingLootPreset {
  buildingName: string;
  defaultSeed: number;
  pinnedSlots: Record<string, string>;
}

export interface ContainerSlotSpec {
  slotId: string;
  containerId: string;
  containerType: LootContainerType;
  label: string;
  localOffset: [number, number, number];
}

export interface SpawnedLootInstance {
  instanceId: string;
  itemId: string;
  slotId: string | null;
  isPinned: boolean;
  droppedTransform?: {
    position: [number, number, number];
    impulse?: [number, number, number];
  };
}

export interface HotbarItem {
  instanceId: string;
  defId: string;
  name: string;
  color: string;
  accentColor?: string;
  iconLabel: string;
  isCatalogItem?: boolean;
}

export type InteractionKind =
  | 'pickup_dynamic'
  | 'pickup_hotbar'
  | 'shelf_slot'
  | 'toggle_door'
  | 'toggle_drawer'
  | 'inspect_clue'
  | 'open_radio'
  | 'toggle_lamp'
  | 'pickup_catalog_loot'
  | 'inspect_catalog_item'
  | 'grocery_slot_place'
  | 'toggle_fixture'
  | 'open_chest';

export interface InteractionTarget {
  id: string;
  label: string;
  actionHint: string;
  kind: InteractionKind;
  payload?: Record<string, string>;
}

/* --- RƯỜNG CHỨA ĐỒ (STORAGE CHEST) TYPES --- */
export interface ChestItem {
  instanceId: string;
  defId: string;
  name: string;
  color: string;
  accentColor?: string;
  iconLabel: string;
}

export interface ChestState {
  chestId: string;
  maxSlots: number;
  items: ChestItem[];
  isOpen: boolean;
}
