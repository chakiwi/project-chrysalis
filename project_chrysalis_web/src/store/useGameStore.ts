import { create } from 'zustand';
import rawData from '../data/test_items.json';
import {
  CameraMode,
  ChestItem,
  ChestState,
  HotbarItem,
  InteractionTarget,
  GraphicsQuality,
  LightingMode,
  RenderPerfStats,
  TestItemDefinition,
  TestItemsDatabase,
} from '../types/game';

export const TEST_DB = rawData as unknown as TestItemsDatabase;

export interface LooseStorableInstance {
  instanceId: string;
  defId: string;
  name: string;
  color: string;
  accentColor?: string;
  iconLabel: string;
  slotId: string | null;
  insideDrawer: boolean;
  worldPosition?: [number, number, number];
}

interface GameState {
  cameraMode: CameraMode;
  lightingMode: LightingMode;
  flashlightOn: boolean;
  fps: number;
  graphicsQuality: GraphicsQuality;
  perfStats: RenderPerfStats;

  hoveredTarget: InteractionTarget | null;
  heldDynamicId: string | null;
  pendingThrowAction: 'throw' | 'drop' | null;

  hotbar: (HotbarItem | null)[];
  selectedSlot: number;
  storableInstances: LooseStorableInstance[];

  doorOpen: boolean;
  drawerOpen: boolean;
  deskLampOn: boolean;

  inspectItem: TestItemDefinition | null;
  radioOpen: boolean;
  radioFrequency: number;
  statusToast: string | null;

  /* --- RƯỜNG CHỨA ĐỒ (STORAGE CHEST) --- */
  chests: Record<string, ChestState>;
  chestOpenId: string | null;
  openChest: (chestId: string) => void;
  closeChest: () => void;
  toggleChest: (chestId: string) => void;
  transferChestItem: (chestId: string, itemIndex: number, toHotbar: boolean) => boolean;

  toggleCameraMode: () => void;
  toggleLightingMode: () => void;
  toggleFlashlight: () => void;
  setFps: (fps: number) => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  setPerfStats: (stats: RenderPerfStats) => void;
  setHoveredTarget: (target: InteractionTarget | null) => void;

  setHeldDynamicId: (id: string | null) => void;
  triggerHeldAction: (action: 'throw' | 'drop') => void;
  clearHeldAction: () => void;

  selectHotbarSlot: (index: number) => void;
  addCustomItemToHotbar: (item: HotbarItem) => number;
  consumeSelectedHotbarSlot: () => HotbarItem | null;
  pickupStorableToHotbar: (instanceId: string) => boolean;
  placeSelectedOnShelf: (slotId: string) => boolean;
  dropSelectedFromHotbar: (dropPos: [number, number, number]) => void;

  toggleDoor: () => void;
  toggleDrawer: () => void;
  toggleDeskLamp: () => void;

  openInspect: (itemId: string) => void;
  closeInspect: () => void;
  openRadio: () => void;
  closeRadio: () => void;
  setRadioFrequency: (freq: number) => void;
  pushToast: (msg: string) => void;
}

const initialStorables: LooseStorableInstance[] = TEST_DB.storableItems.map((item) => ({
  instanceId: item.id,
  defId: item.id,
  name: item.name,
  color: item.color,
  accentColor: item.accentColor,
  iconLabel: item.iconLabel ?? 'HỘP',
  slotId: item.initialSlotId ?? null,
  insideDrawer: Boolean(item.insideDrawer),
}));

export const useGameStore = create<GameState>((set, get) => ({
  cameraMode: 'fps',
  lightingMode: 'overcast_day',
  flashlightOn: true,
  fps: 60,
  graphicsQuality: 'balanced',
  perfStats: { calls: 0, triangles: 0, geometries: 0, mergedMeshes: 0, chunkMeshes: 0 },

  hoveredTarget: null,
  heldDynamicId: null,
  pendingThrowAction: null,

  hotbar: [null, null, null, null, null],
  selectedSlot: 0,
  storableInstances: initialStorables,

  doorOpen: false,
  drawerOpen: false,
  deskLampOn: true,

  chests: {},
  chestOpenId: null,

  inspectItem: null,
  radioOpen: false,
  radioFrequency: TEST_DB.radioConfig.defaultFreq,
  statusToast: null,

  toggleCameraMode: () =>
    set((s) => ({
      cameraMode: s.cameraMode === 'fps' ? 'low_angle' : 'fps',
      hoveredTarget: null,
    })),

  toggleLightingMode: () =>
    set((s) => {
      const next = s.lightingMode === 'overcast_day' ? 'night_neon' : 'overcast_day';
      return {
        lightingMode: next,
        flashlightOn: next === 'night_neon' ? true : s.flashlightOn,
      };
    }),

  toggleFlashlight: () => set((s) => ({ flashlightOn: !s.flashlightOn })),
  setFps: (fps) => set({ fps }),
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setPerfStats: (perfStats) => set({ perfStats }),
  setHoveredTarget: (target) => set({ hoveredTarget: target }),

  setHeldDynamicId: (id) => set({ heldDynamicId: id, pendingThrowAction: null }),
  triggerHeldAction: (action) => {
    if (get().heldDynamicId) set({ pendingThrowAction: action });
  },
  clearHeldAction: () => set({ pendingThrowAction: null }),

  selectHotbarSlot: (index) => {
    if (index >= 0 && index < 5) set({ selectedSlot: index });
  },

  addCustomItemToHotbar: (item) => {
    const state = get();
    let slotIdx = state.hotbar[state.selectedSlot] === null ? state.selectedSlot : -1;
    if (slotIdx === -1) slotIdx = state.hotbar.findIndex((s) => s === null);
    if (slotIdx === -1) {
      get().pushToast('Túi đồ Hotbar (5 ô) đã đầy!');
      return -1;
    }
    const nextHotbar = [...state.hotbar];
    nextHotbar[slotIdx] = item;
    set({ hotbar: nextHotbar, selectedSlot: slotIdx, hoveredTarget: null });
    get().pushToast(`Đã cất "${item.name}" vào ô [${slotIdx + 1}]`);
    return slotIdx;
  },

  consumeSelectedHotbarSlot: () => {
    const state = get();
    const item = state.hotbar[state.selectedSlot];
    if (!item) return null;
    const nextHotbar = [...state.hotbar];
    nextHotbar[state.selectedSlot] = null;
    set({ hotbar: nextHotbar, hoveredTarget: null });
    return item;
  },

  pickupStorableToHotbar: (instanceId) => {
    const state = get();
    const target = state.storableInstances.find((i) => i.instanceId === instanceId);
    if (!target) return false;
    const addedIdx = get().addCustomItemToHotbar({
      instanceId: target.instanceId,
      defId: target.defId,
      name: target.name,
      color: target.color,
      accentColor: target.accentColor,
      iconLabel: target.iconLabel,
    });
    if (addedIdx === -1) return false;
    set({
      storableInstances: get().storableInstances.filter((i) => i.instanceId !== instanceId),
    });
    return true;
  },

  placeSelectedOnShelf: (slotId) => {
    const state = get();
    if (state.storableInstances.some((i) => i.slotId === slotId)) return false;
    const item = get().consumeSelectedHotbarSlot();
    if (!item) {
      get().pushToast('Ô Hotbar đang chọn chưa có đồ hộp để đặt lên kệ.');
      return false;
    }
    set((s) => ({
      storableInstances: [...s.storableInstances, { ...item, slotId, insideDrawer: false }],
    }));
    get().pushToast(`Đã đặt "${item.name}" lên kệ sắt.`);
    return true;
  },

  dropSelectedFromHotbar: (dropPos) => {
    const item = get().consumeSelectedHotbarSlot();
    if (!item) return;
    set((s) => ({
      storableInstances: [
        ...s.storableInstances,
        { ...item, slotId: null, insideDrawer: false, worldPosition: dropPos },
      ],
    }));
    get().pushToast(`Đã đặt "${item.name}" xuống sàn.`);
  },

  toggleDoor: () => set((s) => ({ doorOpen: !s.doorOpen })),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),
  toggleDeskLamp: () => set((s) => ({ deskLampOn: !s.deskLampOn })),

  openInspect: (itemId) => {
    const found = TEST_DB.cluesAndDevices.find((c) => c.id === itemId) ?? null;
    if (found && document.pointerLockElement) document.exitPointerLock();
    set({ inspectItem: found, radioOpen: false });
  },
  closeInspect: () => set({ inspectItem: null }),

  openRadio: () => {
    if (document.pointerLockElement) document.exitPointerLock();
    set({ radioOpen: true, inspectItem: null });
  },
  closeRadio: () => set({ radioOpen: false }),
  setRadioFrequency: (freq) => set({ radioFrequency: Number(freq.toFixed(1)) }),

  pushToast: (msg) => {
    set({ statusToast: msg });
    window.setTimeout(() => {
      if (get().statusToast === msg) set({ statusToast: null });
    }, 2400);
  },

  /* --- RƯỜNG CHỨA ĐỒ ACTIONS --- */
  openChest: (chestId) => {
    set({ chestOpenId: chestId });
    set((s) => ({
      chests: { ...s.chests, [chestId]: { ...s.chests[chestId], isOpen: true } },
    }));
  },
  closeChest: () => {
    const state = get();
    const openId = state.chestOpenId;
    if (openId) {
      set((s) => ({
        chests: { ...s.chests, [openId]: { ...s.chests[openId], isOpen: false } },
        chestOpenId: null,
      }));
    }
  },
  toggleChest: (chestId) => {
    const state = get();
    const isOpen = state.chests[chestId]?.isOpen ?? false;
    if (isOpen) {
      state.closeChest();
    } else {
      state.openChest(chestId);
    }
  },
  transferChestItem: (chestId, itemIndex, toHotbar) => {
    const state = get();
    const chest = state.chests[chestId];
    if (!chest) return false;

    if (toHotbar) {
      // Chuyển từ rương sang túi đồ (hotbar)
      const item = chest.items[itemIndex];
      if (!item) return false;
      const hotbar = state.hotbar;
      const emptyIdx = hotbar.findIndex((s) => s === null);
      if (emptyIdx === -1) {
        get().pushToast('Túi đồ đã đầy!');
        return false;
      }
      const nextHotbar = [...hotbar];
      nextHotbar[emptyIdx] = {
        instanceId: item.instanceId,
        defId: item.defId,
        name: item.name,
        color: item.color,
        accentColor: item.accentColor,
        iconLabel: item.iconLabel,
      };
      const nextItems = [...chest.items];
      nextItems.splice(itemIndex, 1);
      set({
        hotbar: nextHotbar,
        chests: { ...state.chests, [chestId]: { ...chest, items: nextItems } },
      });
      get().pushToast(`Đã cất "${item.name}" vào túi đồ.`);
      return true;
    } else {
      // Chuyển từ túi đồ (hotbar) sang rương
      const hotbar = state.hotbar;
      // Tìm ô đang chọn hoặc ô đầu tiên có đồ
      const selected = hotbar[state.selectedSlot];
      const item = selected ?? hotbar.find((s) => s !== null);
      if (!item) {
        get().pushToast('Túi đồ trống!');
        return false;
      }
      if (chest.items.length >= chest.maxSlots) {
        get().pushToast('Rương đã đầy!');
        return false;
      }
      const nextItems = [...chest.items, item];
      const nextHotbar = [...hotbar];
      const itemIdx = nextHotbar.findIndex((s) => s && s.instanceId === item.instanceId);
      if (itemIdx !== -1) nextHotbar[itemIdx] = null;
      set({
        hotbar: nextHotbar,
        chests: { ...state.chests, [chestId]: { ...chest, items: nextItems } },
      });
      get().pushToast(`Đã đặt "${item.name}" vào rương.`);
      return true;
    }
  },
}));
