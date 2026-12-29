import * as THREE from 'three';
import { CameraMode, InteractionTarget } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { useSceneLootStore } from '../store/useSceneLootStore';
import { playSoftClick } from './soundFx';

export const playerRuntime = {
  position: new THREE.Vector3(0, 0.9, 5.2),
  forward: new THREE.Vector3(0, 0, -1),
  holdPoint: new THREE.Vector3(0, 1.35, 3.8),
  throwDirection: new THREE.Vector3(0, 0.12, -1),
  bodyYaw: 0,
  isMoving: false,
  isSprinting: false,
  interactablesRoot: null as THREE.Group | null,
};

export function resolveInteractTarget(obj: THREE.Object3D | null): InteractionTarget | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData && curr.userData.interactTarget) {
      return curr.userData.interactTarget as InteractionTarget;
    }
    curr = curr.parent;
  }
  return null;
}

const CENTER_NDC = new THREE.Vector2(0, 0);
const fanOrigin = new THREE.Vector3();
const fanDir = new THREE.Vector3();
const playerRefPt = new THREE.Vector3();
const childWorldPos = new THREE.Vector3();
const nearbyTargets: THREE.Object3D[] = [];
const FAN_HEIGHTS = [1.26, 0.92, 0.42, 1.62];
const FAN_YAW_OFFSETS = [0, -0.2, 0.2];
const BROADPHASE_RADIUS_SQ = 7.5 * 7.5;

/**
 * Quét mục tiêu tương tác cho cả FPS (tâm màn hình) và 3/4 (tia chuột + chùm tia đa độ cao trước mặt nhân vật).
 * Tối ưu Broadphase Distance Filter + 0 cấp phát Vector mới mỗi nhịp 20Hz.
 */
export function scanInteractableTarget(
  raycaster: THREE.Raycaster,
  camera: THREE.PerspectiveCamera,
  cameraMode: CameraMode,
  mouseNdc: THREE.Vector2,
  playerPos: { x: number; y: number; z: number },
  heldDynamicId: string | null
): InteractionTarget | null {
  const root = playerRuntime.interactablesRoot;
  if (!root) return null;

  playerRefPt.set(playerPos.x, playerPos.y + 1.05, playerPos.z);

  nearbyTargets.length = 0;
  const allChildren = root.children;
  for (let i = 0; i < allChildren.length; i++) {
    const ch = allChildren[i];
    if (!ch.visible) continue;
    ch.getWorldPosition(childWorldPos);
    const isOriginWrapper =
      Math.abs(childWorldPos.x) < 0.01 &&
      Math.abs(childWorldPos.y) < 0.01 &&
      Math.abs(childWorldPos.z) < 0.01;
    if (isOriginWrapper) {
      nearbyTargets.push(ch);
    } else {
      const dx = childWorldPos.x - playerPos.x;
      const dz = childWorldPos.z - playerPos.z;
      if (dx * dx + dz * dz <= BROADPHASE_RADIUS_SQ) {
        nearbyTargets.push(ch);
      }
    }
  }
  if (nearbyTargets.length === 0) return null;

  if (cameraMode === 'fps') {
    raycaster.setFromCamera(CENTER_NDC, camera);
    raycaster.far = 3.15;
  } else {
    raycaster.setFromCamera(mouseNdc, camera);
    raycaster.far = 20;
  }

  const primaryHits = raycaster.intersectObjects(nearbyTargets, true);
  for (const hit of primaryHits) {
    const candidate = resolveInteractTarget(hit.object);
    if (!candidate || (candidate.kind === 'pickup_dynamic' && candidate.id === heldDynamicId)) {
      continue;
    }
    const maxDist = cameraMode === 'fps' ? 3.2 : 3.65;
    if (hit.point.distanceTo(playerRefPt) <= maxDist) {
      return candidate;
    }
  }

  if (cameraMode === 'low_angle') {
    raycaster.far = 2.45;
    for (const hOffset of FAN_HEIGHTS) {
      fanOrigin.set(playerPos.x, playerPos.y + hOffset, playerPos.z);
      for (const yawDelta of FAN_YAW_OFFSETS) {
        fanDir
          .copy(playerRuntime.forward)
          .applyAxisAngle(THREE.Object3D.DEFAULT_UP, yawDelta)
          .normalize();
        raycaster.set(fanOrigin, fanDir);
        const hits = raycaster.intersectObjects(nearbyTargets, true);
        for (const hit of hits) {
          const candidate = resolveInteractTarget(hit.object);
          if (candidate && candidate.id !== heldDynamicId) {
            return candidate;
          }
        }
      }
    }
  }

  return null;
}

export function executeInteraction(target: InteractionTarget | null): void {
  const store = useGameStore.getState();
  const sceneStore = useSceneLootStore.getState();

  if (store.heldDynamicId && (!target || target.kind === 'pickup_dynamic')) {
    playSoftClick(300, 0.06);
    store.triggerHeldAction('drop');
    return;
  }

  if (!target) return;

  switch (target.kind) {
    case 'pickup_dynamic':
      if (!store.heldDynamicId) {
        playSoftClick(460, 0.05);
        store.setHeldDynamicId(target.id);
        store.setHoveredTarget(null);
      }
      break;
    case 'pickup_hotbar':
      playSoftClick(540, 0.06);
      store.pickupStorableToHotbar(target.id);
      break;
    case 'shelf_slot':
      if (target.payload?.slotId) {
        const ok = store.placeSelectedOnShelf(target.payload.slotId);
        playSoftClick(ok ? 500 : 210, 0.06);
      }
      break;
    case 'toggle_door':
      playSoftClick(store.doorOpen ? 260 : 340, 0.08);
      store.toggleDoor();
      break;
    case 'toggle_drawer':
      playSoftClick(store.drawerOpen ? 290 : 380, 0.07);
      store.toggleDrawer();
      break;
    case 'inspect_clue':
      playSoftClick(600, 0.05);
      store.openInspect(target.id);
      break;
    case 'open_radio':
      playSoftClick(520, 0.06);
      store.openRadio();
      break;
    case 'toggle_lamp':
      playSoftClick(720, 0.04);
      store.toggleDeskLamp();
      break;
    case 'pickup_catalog_loot':
      playSoftClick(550, 0.05);
      sceneStore.pickupLootToHotbar(target.id);
      break;
    case 'inspect_catalog_item':
      if (target.payload?.itemId) {
        playSoftClick(610, 0.05);
        sceneStore.openCatalogInspect(target.payload.itemId);
      }
      break;
    case 'grocery_slot_place':
      if (target.payload?.slotId) {
        const ok = sceneStore.placeHotbarOnGrocerySlot(target.payload.slotId);
        playSoftClick(ok ? 510 : 220, 0.06);
      }
      break;
    case 'toggle_fixture':
      if (target.payload?.lockedMessage) {
        playSoftClick(180, 0.08);
        store.pushToast(target.payload.lockedMessage);
      } else if (target.payload?.fixtureId) {
        playSoftClick(370, 0.07);
        sceneStore.toggleFixture(target.payload.fixtureId);
      }
      break;
    case 'open_chest':
      if (target.payload?.chestId) {
        playSoftClick(400, 0.06);
        store.toggleChest(target.payload.chestId);
      }
      break;
  }
}
