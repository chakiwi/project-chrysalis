import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getConcreteTileTextures } from '../../../engine/proceduralTextures';
import { useGameStore } from '../../../store/useGameStore';

export interface AuxPointLightSpec {
  position: [number, number, number];
  color: string;
  intensity: number;
  distance: number;
}

interface PrefabYardAndLightingProps {
  yardSize?: [number, number];
  yardCenterZ?: number;
  indoorSize: [number, number];
  indoorColor?: string;
  indoorTileRepeat?: number;
  customIndoorTexture?: THREE.CanvasTexture;
  indoorRoughness?: number;
  mainTubePos?: [number, number, number];
  nightTubeColor?: string;
  nightTubeIntensity?: number;
  auxNightLights?: AuxPointLightSpec[];
}

/**
 * Hệ thống Nền Sân + Sàn Tiệm + Ánh Sáng Ngày/Đêm chuẩn Baseline Standard Step 1
 * dùng chung cho mọi Prefab tòa nhà GĐ2 (chỉ 1 đèn trần SpotLight castShadow 512x512 vào ban đêm).
 */
export function PrefabYardAndLighting({
  yardSize = [26, 28],
  yardCenterZ = 1,
  indoorSize,
  indoorColor = '#aba598',
  indoorTileRepeat = 8,
  customIndoorTexture,
  indoorRoughness = 0.85,
  mainTubePos = [0, 3.05, 1.2],
  nightTubeColor = '#ffc773',
  nightTubeIntensity = 27,
  auxNightLights = [],
}: PrefabYardAndLightingProps) {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const mainTubeRef = useRef<THREE.SpotLight>(null);
  const mainTubeTarget = useMemo(() => {
    const t = new THREE.Object3D();
    t.position.set(mainTubePos[0], 0, mainTubePos[2]);
    return t;
  }, [mainTubePos]);

  const { map: indoorMap, bumpMap: indoorBump } = useMemo(
    () => getConcreteTileTextures(indoorTileRepeat),
    [indoorTileRepeat]
  );
  const { map: yardMap } = useMemo(() => getConcreteTileTextures(15), []);

  useEffect(() => {
    if (mainTubeRef.current) {
      mainTubeRef.current.target = mainTubeTarget;
      mainTubeTarget.updateMatrixWorld();
    }
  }, [lightingMode, mainTubeTarget]);

  useFrame(({ clock }) => {
    if (lightingMode === 'night_neon' && mainTubeRef.current) {
      const t = clock.getElapsedTime();
      mainTubeRef.current.intensity = nightTubeIntensity + Math.sin(t * 19) * 0.5;
    }
  });

  const isDay = lightingMode === 'overcast_day';
  const [yw, yd] = yardSize;
  const halfW = yw / 2;
  const halfD = yd / 2;

  return (
    <>
      <primitive object={mainTubeTarget} />
      <color attach="background" args={[isDay ? '#949ea8' : '#090c12']} />
      <fog attach="fog" args={[isDay ? '#949ea8' : '#090c12', isDay ? 20 : 6, isDay ? 58 : 28]} />

      <ambientLight intensity={isDay ? 0.46 : 0.14} color={isDay ? '#dce4ed' : '#2a3547'} />
      <hemisphereLight
        color={isDay ? '#e2ebf5' : '#26344a'}
        groundColor={isDay ? '#565b61' : '#121010'}
        intensity={isDay ? 1.12 : 0.34}
      />

      {isDay ? (
        <directionalLight
          position={[12, 20, 11]}
          color="#f2f6fa"
          intensity={1.35}
          castShadow
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
          shadow-camera-near={1}
          shadow-camera-far={52}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={18}
          shadow-camera-bottom={-18}
          shadow-bias={-0.0006}
        />
      ) : (
        <>
          <spotLight
            ref={mainTubeRef}
            position={mainTubePos}
            color={nightTubeColor}
            intensity={nightTubeIntensity}
            distance={19}
            angle={1.26}
            penumbra={0.72}
            decay={1.55}
            castShadow
            shadow-mapSize-width={512}
            shadow-mapSize-height={512}
            shadow-bias={-0.0006}
          />
          {auxNightLights.map((l, idx) => (
            <pointLight
              key={idx}
              position={l.position}
              color={l.color}
              intensity={l.intensity}
              distance={l.distance}
            />
          ))}
        </>
      )}

      {/* Máng đèn tuýp trần chính (Tự ẩn gọn cùng trần ở góc 3/4) */}
      <group
        position={[mainTubePos[0], mainTubePos[1] + 0.03, mainTubePos[2]]}
        visible={cameraMode !== 'low_angle'}
      >
        <mesh>
          <boxGeometry args={[1.85, 0.06, 0.22]} />
          <meshStandardMaterial color="#4a5057" roughness={0.78} />
        </mesh>
        <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.026, 0.026, 1.7, 10]} />
          <meshStandardMaterial
            color="#fff4db"
            emissive={isDay ? '#9e9580' : nightTubeColor}
            emissiveIntensity={isDay ? 0.3 : 2.5}
          />
        </mesh>
      </group>

      {/* Mặt sân bê tông + Nền gạch trong nhà + Rào giới hạn sân */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[halfW, 0.25, halfD]} position={[0, -0.25, yardCenterZ]} friction={0.9} />
        <CuboidCollider args={[halfW, 0.5, 0.15]} position={[0, 0.5, yardCenterZ - halfD]} />
        <CuboidCollider args={[halfW, 0.5, 0.15]} position={[0, 0.5, yardCenterZ + halfD]} />
        <CuboidCollider args={[0.15, 0.5, halfD]} position={[-halfW, 0.5, yardCenterZ]} />
        <CuboidCollider args={[0.15, 0.5, halfD]} position={[halfW, 0.5, yardCenterZ]} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, yardCenterZ]} receiveShadow>
          <planeGeometry args={[yw, yd]} />
          <meshStandardMaterial map={yardMap} color="#585e66" roughness={0.93} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} receiveShadow>
          <planeGeometry args={indoorSize} />
          <meshStandardMaterial
            map={customIndoorTexture ?? indoorMap}
            bumpMap={customIndoorTexture ? undefined : indoorBump}
            bumpScale={0.018}
            color={indoorColor}
            roughness={indoorRoughness}
          />
        </mesh>
      </RigidBody>
    </>
  );
}
