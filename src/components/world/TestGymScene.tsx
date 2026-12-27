import { useEffect, useRef } from 'react';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerController } from '../../engine/PlayerController';
import { playerRuntime } from '../../engine/interactionRegistry';
import { LightingAndFloor } from './LightingAndFloor';
import { DynamicPropsGroup } from './DynamicPropsGroup';
import { ShelfAndStorables } from './ShelfAndStorables';
import { DoorAndCabinet } from './DoorAndCabinet';
import { CluesAndDevicesGroup } from './CluesAndDevicesGroup';

export function TestGymScene() {
  const interactablesRef = useRef<THREE.Group>(null);

  useEffect(() => {
    playerRuntime.interactablesRoot = interactablesRef.current;
    return () => {
      playerRuntime.interactablesRoot = null;
    };
  }, []);

  return (
    <Physics gravity={[0, -14.5, 0]}>
      <LightingAndFloor />
      <PlayerController />
      <group ref={interactablesRef}>
        <DynamicPropsGroup />
        <ShelfAndStorables />
        <DoorAndCabinet />
        <CluesAndDevicesGroup />
      </group>
    </Physics>
  );
}
