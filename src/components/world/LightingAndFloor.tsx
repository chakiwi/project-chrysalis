import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { getConcreteTileTextures, getMatteSurfaceTexture } from '../../engine/proceduralTextures';
import { StaticChunk } from '../../engine/WorldChunkManager';

export function LightingAndFloor() {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const shadowsOn = graphicsQuality !== 'low';
  const shadowRes = graphicsQuality === 'high' ? 1024 : 1024;
  const neonSpotRef = useRef<THREE.SpotLight>(null);
  const neonTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0, 0, -1.2);
    return obj;
  }, []);

  const arenaSize = TEST_DB.arena.size;
  const half = arenaSize / 2;
  const fenceH = TEST_DB.arena.fenceHeight;

  const { map: concreteMap, bumpMap: concreteBump } = useMemo(
    () => getConcreteTileTextures(TEST_DB.arena.tileDivisions),
    []
  );
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  useEffect(() => {
    if (neonSpotRef.current) {
      neonSpotRef.current.target = neonTarget;
      neonTarget.updateMatrixWorld();
    }
  }, [lightingMode, neonTarget]);

  // Rung nhẹ cường độ đèn tuýp huỳnh quang vào ban đêm
  useFrame(({ clock }) => {
    if (lightingMode === 'night_neon' && neonSpotRef.current) {
      const t = clock.getElapsedTime();
      neonSpotRef.current.intensity = 28 + Math.sin(t * 21) * 0.6;
    }
  });

  const fencePosts = useMemo(() => {
    const posts: [number, number, number][] = [];
    const step = 5;
    for (let v = -half; v <= half; v += step) {
      posts.push([v, fenceH / 2, -half]);
      posts.push([v, fenceH / 2, half]);
    }
    for (let v = -half + step; v <= half - step; v += step) {
      posts.push([-half, fenceH / 2, v]);
      posts.push([half, fenceH / 2, v]);
    }
    return posts;
  }, [half, fenceH]);

  const isDay = lightingMode === 'overcast_day';

  return (
    <>
      <primitive object={neonTarget} />
      <color attach="background" args={[isDay ? '#949ea8' : '#0b0e14']} />
      <fog attach="fog" args={[isDay ? '#949ea8' : '#0b0e14', isDay ? 18 : 5, isDay ? 52 : 25]} />

      {/* Ánh sáng nền 2 tông nhẹ GPU */}
      <ambientLight intensity={isDay ? 0.45 : 0.14} color={isDay ? '#dce4ed' : '#303c4f'} />
      <hemisphereLight
        color={isDay ? '#e2ebf5' : '#2c3b52'}
        groundColor={isDay ? '#565b61' : '#141212'}
        intensity={isDay ? 1.15 : 0.35}
      />

      {isDay ? (
        <directionalLight
          position={[10, 18, 8]}
          color="#f2f6fa"
          intensity={1.35}
          castShadow={shadowsOn}
          shadow-mapSize-width={shadowRes}
          shadow-mapSize-height={shadowRes}
          shadow-camera-near={1}
          shadow-camera-far={38}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-bias={-0.00025}
          shadow-normalBias={0.035}
        />
      ) : (
        /* Dùng SpotLight góc rộng chiếu từ máng đèn tuýp xuống (chỉ 1 shadow pass thay vì 6 pass như PointLight!) */
        <spotLight
          ref={neonSpotRef}
          position={[0, 3.38, -1.2]}
          color="#ffc46b"
          intensity={28}
          distance={18}
          angle={1.18}
          penumbra={0.68}
          decay={1.6}
          castShadow={shadowsOn}
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
          shadow-bias={-0.0003}
          shadow-normalBias={0.03}
        />
      )}

      {/* Giá treo đèn tuýp trung tâm sân Test Gym */}
      <group position={[0, 0, -1.2]}>
        <mesh position={[-2.6, 1.8, 0]}>
          <cylinderGeometry args={[0.045, 0.055, 3.6, 8]} />
          <meshStandardMaterial map={metalTex} color="#3b4046" roughness={0.78} metalness={0.35} />
        </mesh>
        <mesh position={[2.6, 1.8, 0]}>
          <cylinderGeometry args={[0.045, 0.055, 3.6, 8]} />
          <meshStandardMaterial map={metalTex} color="#3b4046" roughness={0.78} metalness={0.35} />
        </mesh>
        <mesh position={[0, 3.55, 0]}>
          <boxGeometry args={[5.35, 0.08, 0.14]} />
          <meshStandardMaterial map={metalTex} color="#34393f" roughness={0.78} metalness={0.35} />
        </mesh>
        <mesh position={[0, 3.46, 0]}>
          <boxGeometry args={[1.65, 0.07, 0.22]} />
          <meshStandardMaterial color="#4c5259" roughness={0.75} metalness={0.3} />
        </mesh>
        <mesh position={[0, 3.41, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 1.52, 10]} />
          <meshStandardMaterial
            color="#fff0cc"
            emissive={isDay ? '#8c826b' : '#ffbf5e'}
            emissiveIntensity={isDay ? 0.2 : 1.6}
          />
        </mesh>
      </group>

      {/* Mặt sàn phẳng 30x30m chia ô gạch bê tông nhám nhẹ + Collider rào chắn */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[half, 0.25, half]} position={[0, -0.25, 0]} friction={0.9} />
        <CuboidCollider args={[half, fenceH / 2, 0.15]} position={[0, fenceH / 2, -half]} />
        <CuboidCollider args={[half, fenceH / 2, 0.15]} position={[0, fenceH / 2, half]} />
        <CuboidCollider args={[0.15, fenceH / 2, half]} position={[-half, fenceH / 2, 0]} />
        <CuboidCollider args={[0.15, fenceH / 2, half]} position={[half, fenceH / 2, 0]} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[arenaSize, arenaSize]} />
          <meshStandardMaterial
            map={concreteMap}
            bumpMap={shadowsOn ? concreteBump : null}
            bumpScale={0.022}
            roughness={0.9}
            metalness={0.04}
          />
        </mesh>
      </RigidBody>

      {/* Lan can rào chắn quanh biên 30x30m */}
      <StaticChunk>
      <group>
        {fencePosts.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <boxGeometry args={[0.18, fenceH, 0.18]} />
            <meshStandardMaterial map={metalTex} color="#474d54" roughness={0.85} />
          </mesh>
        ))}
        {[0.42, 0.96].map((y, idx) => (
          <group key={idx}>
            <mesh position={[0, y, -half]}>
              <boxGeometry args={[arenaSize, 0.08, 0.08]} />
              <meshStandardMaterial color={idx === 1 ? '#9c7c38' : '#3b4046'} roughness={0.84} />
            </mesh>
            <mesh position={[0, y, half]}>
              <boxGeometry args={[arenaSize, 0.08, 0.08]} />
              <meshStandardMaterial color={idx === 1 ? '#9c7c38' : '#3b4046'} roughness={0.84} />
            </mesh>
            <mesh position={[-half, y, 0]}>
              <boxGeometry args={[0.08, 0.08, arenaSize]} />
              <meshStandardMaterial color={idx === 1 ? '#9c7c38' : '#3b4046'} roughness={0.84} />
            </mesh>
            <mesh position={[half, y, 0]}>
              <boxGeometry args={[0.08, 0.08, arenaSize]} />
              <meshStandardMaterial color={idx === 1 ? '#9c7c38' : '#3b4046'} roughness={0.84} />
            </mesh>
          </group>
        ))}
      </group>
      </StaticChunk>
    </>
  );
}
