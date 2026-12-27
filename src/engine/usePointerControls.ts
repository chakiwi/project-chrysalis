import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { playSoftClick } from './soundFx';

export interface LookAnglesState {
  yaw: number;
  pitch: number;
  orbitAzimuth: number;
}

export function usePointerControls(domElement: HTMLElement) {
  const lookAngles = useRef<LookAnglesState>({
    yaw: 0,
    pitch: -0.06,
    orbitAzimuth: 0.48,
  });
  const mouseNdc = useRef(new THREE.Vector2(0, 0));
  const rightDragging = useRef(false);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      const store = useGameStore.getState();
      if (store.inspectItem || store.radioOpen) return;

      if (store.cameraMode === 'fps') {
        if (document.pointerLockElement === domElement) {
          lookAngles.current.yaw -= e.movementX * 0.0022;
          lookAngles.current.pitch = THREE.MathUtils.clamp(
            lookAngles.current.pitch - e.movementY * 0.0022,
            -1.36,
            1.36
          );
        }
      } else {
        const rect = domElement.getBoundingClientRect();
        mouseNdc.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseNdc.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        if (rightDragging.current) {
          lookAngles.current.orbitAzimuth -= e.movementX * 0.0052;
        }
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      const store = useGameStore.getState();
      if (store.inspectItem || store.radioOpen) return;

      if (e.button === 0) {
        if (store.cameraMode === 'fps' && document.pointerLockElement !== domElement) {
          domElement.requestPointerLock();
          return;
        }
        if (store.heldDynamicId) {
          playSoftClick(360, 0.07);
          store.triggerHeldAction('throw');
        }
      } else if (e.button === 2 && store.cameraMode === 'low_angle') {
        rightDragging.current = true;
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) rightDragging.current = false;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    domElement.addEventListener('contextmenu', onContextMenu);
    return () => {
      domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      domElement.removeEventListener('contextmenu', onContextMenu);
    };
  }, [domElement]);

  return { lookAngles, mouseNdc };
}
