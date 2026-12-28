import { create } from 'zustand';
import { ActiveSceneId, CatalogItemDefinition, SpawnedLootInstance } from '../types/game';
import {
  BUILDING_LOOT_CONFIGS,
  CATALOG_BY_ID,
  LootSpawnResult,
  spawnBuildingLoot,
} from '../engine/lootSpawner';
import { getManifestForScene } from '../engine/buildingManifests';
import { useGameStore } from './useGameStore';

type StoreSceneId = Exclude<ActiveSceneId, 'test_gym'>;

const SCENE_LABELS: Record<ActiveSceneId, string> = {
  test_gym: 'Scene [1]: Test Gym (Step 1)',
  grocery_store: 'Scene [2]: Tiệm Tạp Hóa',
  hardware_store: 'Scene [3]: Tiệm Vật Liệu Xây Dựng',
  pharmacy_store: 'Scene [4]: Hiệu Thuốc Tây',
  mini_mart: 'Scene [5]: Siêu Thị Mini (Co-op)',
  gas_station: 'Scene [6]: Trạm Xăng & Tiện Ích 24H',
};

function buildInitialStoreStates(): Record<StoreSceneId, LootSpawnResult> {
  const scenes: StoreSceneId[] = ['grocery_store', 'hardware_store', 'pharmacy_store', 'mini_mart', 'gas_station'];
  const out = {} as Record<StoreSceneId, LootSpawnResult>;
  for (const sc of scenes) {
    const manifest = getManifestForScene(sc)!;
    const seed = BUILDING_LOOT_CONFIGS[manifest.buildingId]?.defaultSeed ?? 140945;
    out[sc] = spawnBuildingLoot(manifest.buildingId, seed, manifest.slots);
  }
  return out;
}

function buildSlotLookup(instances: SpawnedLootInstance[]): Record<string, SpawnedLootInstance> {
  const map: Record<string, SpawnedLootInstance> = {};
  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i];
    if (inst.slotId) map[inst.slotId] = inst;
  }
  return map;
}

const initialMap = buildInitialStoreStates();
const startScene: StoreSceneId = 'grocery_store';
const startData = initialMap[startScene];

interface SceneAndLootState {
  activeScene: ActiveSceneId;
  buildingCache: Record<StoreSceneId, LootSpawnResult>;

  seed: number;
  lootInstances: SpawnedLootInstance[];
  slotLookup: Record<string, SpawnedLootInstance>;
  totalSlots: number;
  filledSlots: number;
  pinnedCount: number;

  fixtures: Record<string, boolean>;
  inspectCatalogItem: CatalogItemDefinition | null;

  setActiveScene: (scene: ActiveSceneId) => void;
  rerollBuildingLoot: (customSeed?: number) => void;
  toggleFixture: (fixtureId: string) => void;

  openCatalogInspect: (itemId: string) => void;
  closeCatalogInspect: () => void;

  pickupLootToHotbar: (instanceId: string) => boolean;
  placeHotbarOnGrocerySlot: (slotId: string) => boolean;
  dropOrThrowHotbarInGrocery: (
    pos: [number, number, number],
    impulse?: [number, number, number]
  ) => void;
}

export const useSceneLootStore = create<SceneAndLootState>((set, get) => ({
  activeScene: startScene,
  buildingCache: initialMap,

  seed: startData.seed,
  lootInstances: startData.instances,
  slotLookup: buildSlotLookup(startData.instances),
  totalSlots: startData.totalSlots,
  filledSlots: startData.filledSlots,
  pinnedCount: startData.pinnedCount,

  fixtures: {
    roller_shutter: true, front_glass_door: false, fridge_door: false, cashier_drawer: false, backroom_door: false, backroom_lamp: true,
    hw_roller_shutter: true, hw_side_door: false, hw_back_door: false, hw_cashier_drawer: false, hw_work_lamp: true,
    ph_roller_shutter: true, ph_roller_shutter_window: true, ph_front_door: false, ph_back_door: false, ph_counter_drawer: false, ph_vaccine_fridge: false, ph_desk_lamp: true,
    mm_front_shutter: true, mm_rear_shutter: true, mm_front_sliding_door: false, mm_front_door_l: false, mm_front_door_r: false,
    mm_warehouse_door_l: false, mm_warehouse_door_r: false, mm_loading_door: false,
    mm_cooler_a: false, mm_cooler_b: false, mm_cooler_c: false, mm_cooler_d: false, mm_cooler_e: false,
    mm_chest_freezer: false, mm_cashier_drawer: false, mm_office_lamp: true,
    gs_shutter_window: true, gs_shutter_door: true, gs_front_door: false, gs_back_door: false, gs_fridge_a: false, gs_fridge_b: false, gs_vending_01: false, gs_cashier_drawer: false, gs_office_lamp: true,
  },
  inspectCatalogItem: null,

  setActiveScene: (scene) => {
    const state = get();
    const game = useGameStore.getState();
    if (document.pointerLockElement) document.exitPointerLock();
    game.setHeldDynamicId(null);
    game.setHoveredTarget(null);
    game.closeInspect();
    game.closeRadio();

    const updatedCache = { ...state.buildingCache };
    if (state.activeScene !== 'test_gym') {
      updatedCache[state.activeScene] = {
        ...updatedCache[state.activeScene],
        seed: state.seed,
        instances: state.lootInstances,
        totalSlots: state.totalSlots,
        filledSlots: state.lootInstances.filter((i) => i.slotId !== null).length,
        pinnedCount: state.pinnedCount,
      };
    }

    if (scene === 'test_gym') {
      set({ activeScene: scene, buildingCache: updatedCache, inspectCatalogItem: null });
    } else {
      const targetData = updatedCache[scene];
      set({
        activeScene: scene,
        buildingCache: updatedCache,
        seed: targetData.seed,
        lootInstances: targetData.instances,
        slotLookup: buildSlotLookup(targetData.instances),
        totalSlots: targetData.totalSlots,
        filledSlots: targetData.instances.filter((i) => i.slotId !== null).length,
        pinnedCount: targetData.pinnedCount,
        inspectCatalogItem: null,
      });
    }
    game.pushToast(`Đã chuyển sang ${SCENE_LABELS[scene]}`);
  },

  rerollBuildingLoot: (customSeed) => {
    const state = get();
    const manifest = getManifestForScene(state.activeScene);
    if (!manifest || state.activeScene === 'test_gym') return;

    const nextSeed =
      typeof customSeed === 'number' && !Number.isNaN(customSeed)
        ? Math.abs(Math.floor(customSeed))
        : Math.floor(100000 + Math.random() * 899999);

    const res = spawnBuildingLoot(manifest.buildingId, nextSeed, manifest.slots);
    set({
      seed: res.seed,
      lootInstances: res.instances,
      slotLookup: buildSlotLookup(res.instances),
      totalSlots: res.totalSlots,
      filledSlots: res.filledSlots,
      pinnedCount: res.pinnedCount,
      buildingCache: {
        ...state.buildingCache,
        [state.activeScene]: res,
      },
    });
    useGameStore
      .getState()
      .pushToast(
        `Re-roll Seed #${res.seed}: ${res.filledSlots}/${res.totalSlots} slot có đồ (${res.pinnedCount} ghim cố định)`
      );
  },

  toggleFixture: (fixtureId) =>
    set((s) => ({
      fixtures: { ...s.fixtures, [fixtureId]: !s.fixtures[fixtureId] },
    })),

  openCatalogInspect: (itemId) => {
    const def = CATALOG_BY_ID[itemId] ?? null;
    if (!def) return;
    if (document.pointerLockElement) document.exitPointerLock();
    useGameStore.getState().closeInspect();
    useGameStore.getState().closeRadio();
    set({ inspectCatalogItem: def });
  },

  closeCatalogInspect: () => set({ inspectCatalogItem: null }),

  pickupLootToHotbar: (instanceId) => {
    const state = get();
    const target = state.lootInstances.find((i) => i.instanceId === instanceId);
    if (!target) return false;
    const def = CATALOG_BY_ID[target.itemId];
    if (!def) return false;

    const addedSlot = useGameStore.getState().addCustomItemToHotbar({
      instanceId: target.instanceId,
      defId: def.id,
      name: def.name,
      color: def.color,
      accentColor: def.accentColor,
      iconLabel: def.iconLabel,
      isCatalogItem: true,
    });
    if (addedSlot === -1) return false;

    const nextList = state.lootInstances.filter((i) => i.instanceId !== instanceId);
    set({
      lootInstances: nextList,
      slotLookup: buildSlotLookup(nextList),
      filledSlots: nextList.filter((i) => i.slotId !== null).length,
    });
    return true;
  },

  placeHotbarOnGrocerySlot: (slotId) => {
    const state = get();
    if (state.slotLookup[slotId]) return false;

    const game = useGameStore.getState();
    const current = game.hotbar[game.selectedSlot];
    if (!current) {
      game.pushToast('Ô Hotbar đang chọn chưa có vật phẩm để đặt.');
      return false;
    }

    const catalogId = CATALOG_BY_ID[current.defId] ? current.defId : 'canned_beans';
    game.consumeSelectedHotbarSlot();

    const nextList = [
      ...state.lootInstances,
      { instanceId: current.instanceId, itemId: catalogId, slotId, isPinned: false },
    ];
    set({
      lootInstances: nextList,
      slotLookup: buildSlotLookup(nextList),
      filledSlots: nextList.filter((i) => i.slotId !== null).length,
    });
    game.pushToast(`Đã xếp "${current.name}" lên ngăn kệ.`);
    return true;
  },

  dropOrThrowHotbarInGrocery: (pos, impulse) => {
    const game = useGameStore.getState();
    const current = game.hotbar[game.selectedSlot];
    if (!current) return;

    const catalogId = CATALOG_BY_ID[current.defId] ? current.defId : 'canned_beans';
    game.consumeSelectedHotbarSlot();

    set((s) => ({
      lootInstances: [
        ...s.lootInstances,
        {
          instanceId: `${current.instanceId}_drop_${Date.now()}`,
          itemId: catalogId,
          slotId: null,
          isPinned: false,
          droppedTransform: { position: pos, impulse },
        },
      ],
    }));
    game.pushToast(
      impulse ? `Đã ném "${current.name}" ra sàn.` : `Đã thả "${current.name}" xuống sàn.`
    );
  },
}));
