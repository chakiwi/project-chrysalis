import { RefObject, useEffect } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';

interface PlayerVisualRigProps {
  spotLightRef: RefObject<THREE.SpotLight>;
  spotTarget: THREE.Object3D;
  fpsHandRef: RefObject<THREE.Group>;
  avatarRef: RefObject<THREE.Group>;
}

export function PlayerVisualRig({
  spotLightRef,
  spotTarget,
  fpsHandRef,
  avatarRef,
}: PlayerVisualRigProps) {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const flashlightOn = useGameStore((s) => s.flashlightOn);

  useEffect(() => {
    if (spotLightRef.current) {
      spotLightRef.current.target = spotTarget;
    }
  }, [spotLightRef, spotTarget]);

  return (
    <>
      <primitive object={spotTarget} />

      {/* Đèn pin nhân vật (shadow 512x512 nhẹ cho iGPU) */}
      <spotLight
        ref={spotLightRef}
        visible={flashlightOn}
        color="#fff1d0"
        intensity={lightingMode === 'night_neon' ? 34 : 12}
        distance={17}
        angle={0.54}
        penumbra={0.65}
        decay={1.7}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-bias={-0.0005}
      />

      {/* Tay & Đèn pin tối giản góc dưới phải cho chế độ FPS */}
      <group ref={fpsHandRef}>
        <mesh position={[0, -0.04, 0.08]} rotation={[0.15, 0, 0]}>
          <boxGeometry args={[0.075, 0.075, 0.24]} />
          <meshStandardMaterial color="#3b424c" roughness={0.88} />
        </mesh>
        <mesh position={[0, -0.015, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.028, 0.18, 12]} />
          <meshStandardMaterial color="#25282c" roughness={0.6} metalness={0.45} />
        </mesh>
        <mesh position={[0, -0.015, -0.152]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.01, 12]} />
          <meshStandardMaterial
            color="#fff3d1"
            emissive={flashlightOn ? '#ffd98e' : '#111111'}
            emissiveIntensity={flashlightOn ? 1.6 : 0}
          />
        </mesh>
      </group>

      {/* Silhouette nhân vật Stylized Matte cho chế độ 3/4 Phối cảnh thấp */}
      <group ref={avatarRef} visible={cameraMode === 'low_angle'}>
        {lightingMode === 'night_neon' && (
          <pointLight position={[0, 1.5, 0]} color="#9bb0c9" intensity={1.1} distance={3.8} />
        )}
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.28, 0.66, 8, 14]} />
          <meshStandardMaterial color="#3d4c59" roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.44, 0]} castShadow>
          <sphereGeometry args={[0.2, 14, 14]} />
          <meshStandardMaterial color="#d8bea8" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.95, -0.22]} castShadow>
          <boxGeometry args={[0.36, 0.44, 0.18]} />
          <meshStandardMaterial color="#594636" roughness={0.9} />
        </mesh>
        <mesh position={[0.24, 1.04, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.03, 0.22, 10]} />
          <meshStandardMaterial color="#23262b" roughness={0.65} metalness={0.4} />
        </mesh>
      </group>
    </>
  );
}
