import * as THREE from 'three';
import { InteractionTarget } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { playSoftClick } from './soundFx';

/**
 * Shared 60fps runtime vectors updated inside useFrame without triggering React re-renders.
 */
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

/**
 * Leo ngược cây Object3D để tìm metadata userData.interactTarget
 */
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

/**
 * Thực thi hành động khi người chơi nhấn phím [E] vào mục tiêu đang ngắm
 */
export function executeInteraction(target: InteractionTarget | null): void {
  const store = useGameStore.getState();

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
  }
}
