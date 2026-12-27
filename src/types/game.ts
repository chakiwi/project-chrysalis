export type CameraMode = 'fps' | 'low_angle';
export type LightingMode = 'overcast_day' | 'night_neon';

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

export interface HotbarItem {
  instanceId: string;
  defId: string;
  name: string;
  color: string;
  accentColor?: string;
  iconLabel: string;
}

export interface InteractionTarget {
  id: string;
  label: string;
  actionHint: string;
  kind:
    | 'pickup_dynamic'
    | 'pickup_hotbar'
    | 'shelf_slot'
    | 'toggle_door'
    | 'toggle_drawer'
    | 'inspect_clue'
    | 'open_radio'
    | 'toggle_lamp';
  payload?: Record<string, string>;
}
