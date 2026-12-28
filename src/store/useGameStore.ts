import { create } from 'zustand';
import rawData from '../data/test_items.json';
import {
  CameraMode,
  HotbarItem,
  InteractionTarget,
  LightingMode,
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

  toggleCameraMode: () => void;
  toggleLightingMode: () => void;
  toggleFlashlight: () => void;
  setFps: (fps: number) => void;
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

  hoveredTarget: null,
  heldDynamicId: null,
  pendingThrowAction: null,

  hotbar: [null, null, null, null, null],
  selectedSlot: 0,
  storableInstances: initialStorables,

  doorOpen: false,
  drawerOpen: false,
  deskLampOn: true,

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
}));
