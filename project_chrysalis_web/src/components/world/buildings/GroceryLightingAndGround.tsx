import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  getConcreteTileTextures,
  getMatteSurfaceTexture,
} from '../../../engine/proceduralTextures';
import { useGameStore } from '../../../store/useGameStore';
import { StorefrontSignage } from './StorefrontSignage';

export function GroceryLightingAndGround() {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const shadowsOn = graphicsQuality !== 'low';
  const mainTubeRef = useRef<THREE.SpotLight>(null);
  const mainTubeTarget = useMemo(() => {
    const t = new THREE.Object3D();
    t.position.set(0, 0, 1.4);
    return t;
  }, []);

  const { map: indoorMap, bumpMap: indoorBump } = useMemo(() => getConcreteTileTextures(8), []);
  const { map: yardMap } = useMemo(() => getConcreteTileTextures(14), []);
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);

  useEffect(() => {
    if (mainTubeRef.current) {
      mainTubeRef.current.target = mainTubeTarget;
      mainTubeTarget.updateMatrixWorld();
    }
  }, [lightingMode, mainTubeTarget]);

  useFrame(({ clock }) => {
    if (lightingMode === 'night_neon' && mainTubeRef.current) {
      const t = clock.getElapsedTime();
      mainTubeRef.current.intensity = 26 + Math.sin(t * 19) * 0.55;
    }
  });

  const isDay = lightingMode === 'overcast_day';

  return (
    <>
      <primitive object={mainTubeTarget} />
      <color attach="background" args={[isDay ? '#949ea8' : '#090c12']} />
      <fog attach="fog" args={[isDay ? '#949ea8' : '#090c12', isDay ? 18 : 5.5, isDay ? 54 : 26]} />

      <ambientLight intensity={isDay ? (shadowsOn ? 0.46 : 0.56) : (shadowsOn ? 0.13 : 0.25)} color={isDay ? '#dce4ed' : '#2a3547'} />
      <hemisphereLight
        color={isDay ? '#e2ebf5' : '#26344a'}
        groundColor={isDay ? '#565b61' : '#121010'}
        intensity={isDay ? 1.12 : 0.32}
      />

      {isDay ? (
        <directionalLight
          position={[11, 19, 10]}
          color="#f2f6fa"
          intensity={1.35}
          castShadow={shadowsOn}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={42}
          shadow-camera-left={-13}
          shadow-camera-right={13}
          shadow-camera-top={13}
          shadow-camera-bottom={-13}
          shadow-bias={-0.00025}
          shadow-normalBias={0.035}
        />
      ) : (
        <>
          <spotLight
            ref={mainTubeRef}
            position={[0, 3.05, 1.4]}
            color="#ffc773"
            intensity={26}
            distance={16}
            angle={1.24}
            penumbra={0.7}
            decay={1.6}
            castShadow={shadowsOn}
            shadow-mapSize-width={512}
            shadow-mapSize-height={512}
            shadow-bias={-0.0003}
            shadow-normalBias={0.03}
          />
          {shadowsOn && (
            <>
              <pointLight position={[0, 3.1, 7.35]} color="#ffca73" intensity={4.8} distance={8.5} />
              <pointLight position={[-1.2, 2.8, -4.2]} color="#e8a85a" intensity={2.2} distance={6.0} />
            </>
          )}
        </>
      )}

      <group position={[0, 3.08, 1.4]}>
        <mesh>
          <boxGeometry args={[1.8, 0.06, 0.22]} />
          <meshStandardMaterial color="#4a5057" roughness={0.78} />
        </mesh>
        <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.026, 0.026, 1.66, 10]} />
          <meshStandardMaterial
            color="#fff2d4"
            emissive={isDay ? '#9e9580' : '#ffbf5e'}
            emissiveIntensity={isDay ? 0.22 : 1.6}
          />
        </mesh>
      </group>

      {/* Tổ hợp biển hiệu hộp đèn nhô ra mặt tiền + Thanh gỗ chắn cửa hậu */}
      <StorefrontSignage />
      <mesh position={[-1.6, 1.15, -5.84]} rotation={[0, 0, 0.06]}>
        <boxGeometry args={[1.25, 0.1, 0.07]} />
        <meshStandardMaterial map={woodTex} color="#6e5036" roughness={0.9} />
      </mesh>

      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[12, 0.25, 13]} position={[0, -0.25, 1]} friction={0.9} />
        <CuboidCollider args={[12, 0.5, 0.15]} position={[0, 0.5, -12]} />
        <CuboidCollider args={[12, 0.5, 0.15]} position={[0, 0.5, 14]} />
        <CuboidCollider args={[0.15, 0.5, 13]} position={[-12, 0.5, 1]} />
        <CuboidCollider args={[0.15, 0.5, 13]} position={[12, 0.5, 1]} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow>
          <planeGeometry args={[24, 26]} />
          <meshStandardMaterial map={yardMap} color="#585e66" roughness={0.93} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} receiveShadow>
          <planeGeometry args={[10, 12]} />
          <meshStandardMaterial
            map={indoorMap}
            bumpMap={shadowsOn ? indoorBump : null}
            bumpScale={0.018}
            color="#aba598"
            roughness={0.86}
          />
        </mesh>
      </RigidBody>
    </>
  );
}
