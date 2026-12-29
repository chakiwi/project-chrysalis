import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useSceneLootStore } from '../store/useSceneLootStore';
import { executeInteraction, playerRuntime } from './interactionRegistry';
import { playSoftClick } from './soundFx';

export interface MovementInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
}

export function useKeyboardControls() {
  const keysRef = useRef<MovementInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Bỏ qua phím tắt game khi người chơi đang gõ số Seed vào ô input
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const store = useGameStore.getState();
      const sceneStore = useSceneLootStore.getState();
      const modalOpen =
        Boolean(store.inspectItem) ||
        Boolean(sceneStore.inspectCatalogItem) ||
        store.radioOpen;

      if (e.code === 'Escape' && modalOpen) {
        store.closeInspect();
        sceneStore.closeCatalogInspect();
        store.closeRadio();
        return;
      }

      if (!e.repeat && e.code === 'KeyL') {
        playSoftClick(640, 0.05);
        store.toggleLightingMode();
        return;
      }

      if (modalOpen) {
        if (!e.repeat && (e.code === 'KeyE' || e.code === 'KeyI')) {
          store.closeInspect();
          sceneStore.closeCatalogInspect();
          store.closeRadio();
        }
        return;
      }

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keysRef.current.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keysRef.current.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keysRef.current.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keysRef.current.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          keysRef.current.sprint = true;
          break;
        case 'Space':
          keysRef.current.jump = true;
          break;
        default:
          break;
      }

      if (e.repeat) return;

      switch (e.code) {
        case 'KeyV':
          if (document.pointerLockElement) document.exitPointerLock();
          playSoftClick(580, 0.05);
          store.toggleCameraMode();
          break;
        case 'KeyF':
          playSoftClick(680, 0.04);
          store.toggleFlashlight();
          break;
        case 'KeyE':
          executeInteraction(store.hoveredTarget);
          break;
        case 'KeyI': {
          const hoveredItemId = store.hoveredTarget?.payload?.itemId;
          const hotbarItem = store.hotbar[store.selectedSlot];
          if (hoveredItemId) {
            playSoftClick(600, 0.05);
            sceneStore.openCatalogInspect(hoveredItemId);
          } else if (hotbarItem?.isCatalogItem) {
            playSoftClick(600, 0.05);
            sceneStore.openCatalogInspect(hotbarItem.defId);
          }
          break;
        }
        case 'KeyQ':
          if (store.heldDynamicId) {
            playSoftClick(360, 0.07);
            store.triggerHeldAction('throw');
          } else if (
            sceneStore.activeScene !== 'test_gym' &&
            store.hotbar[store.selectedSlot]
          ) {
            playSoftClick(360, 0.07);
            const pos: [number, number, number] = [
              playerRuntime.holdPoint.x,
              Math.max(0.6, playerRuntime.holdPoint.y),
              playerRuntime.holdPoint.z,
            ];
            const dir = playerRuntime.throwDirection;
            sceneStore.dropOrThrowHotbarInGrocery(pos, [
              dir.x * 8.5,
              dir.y * 6.5 + 1.2,
              dir.z * 8.5,
            ]);
          }
          break;
        case 'KeyR':
          if (store.heldDynamicId) {
            playSoftClick(300, 0.05);
            store.triggerHeldAction('drop');
          } else if (store.hotbar[store.selectedSlot]) {
            playSoftClick(310, 0.05);
            const dropPos: [number, number, number] = [
              playerRuntime.position.x + playerRuntime.forward.x * 0.9,
              0.38,
              playerRuntime.position.z + playerRuntime.forward.z * 0.9,
            ];
            if (sceneStore.activeScene !== 'test_gym') {
              sceneStore.dropOrThrowHotbarInGrocery(dropPos);
            } else {
              store.dropSelectedFromHotbar([dropPos[0], 0.22, dropPos[2]]);
            }
          }
          break;
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
        case 'Digit5': {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          playSoftClick(480 + idx * 35, 0.035);
          store.selectHotbarSlot(idx);
          break;
        }
        default:
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keysRef.current.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keysRef.current.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keysRef.current.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keysRef.current.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          keysRef.current.sprint = false;
          break;
        case 'Space':
          keysRef.current.jump = false;
          break;
        default:
          break;
      }
    };

    const resetKeys = () => {
      keysRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        sprint: false,
        jump: false,
      };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', resetKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', resetKeys);
    };
  }, []);

  return keysRef;
}
