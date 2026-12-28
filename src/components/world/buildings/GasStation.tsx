import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, Physics, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerController } from '../../../engine/PlayerController';
import { playerRuntime } from '../../../engine/interactionRegistry';
import { GAS_STATION_CONTAINERS } from '../../../engine/buildingManifests';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import {
  getCustomFloorTexture,
  getHazardStripeTexture,
  getPosterOrDecalTexture,
} from '../../../engine/storeProceduralTextures';
import { StaticChunk } from '../../../engine/WorldChunkManager';
import { TEST_DB, useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import {
  HingedRoomDoor,
  ModularCeiling,
  ModularWall,
  UpperCutawayGroup,
} from '../modular/ModularShell';
import { RollerShutter } from '../modular/RollerShutter';
import { GlassDoorFridge, RetailShelfUnit } from '../modular/GroceryContainers';
import { CashierCounterUnit } from '../modular/CashierCounterUnit';
import { VendingMachineUnit } from '../modular/VendingMachineUnit';
import { DroppedLootBodies } from '../modular/CatalogItemMesh';
import { PrefabYardAndLighting } from '../modular/PrefabYardAndLighting';
import { StorageChest } from '../StorageChest';

const AUX_NIGHT_LIGHTS = [
  { position: [0, 3.65, 6.2] as [number, number, number], color: '#ffe5b0', intensity: 8.5, distance: 15.0 },
  { position: [0.4, 2.75, -7.8] as [number, number, number], color: '#ffc875', intensity: 3.0, distance: 7.5 },
];

const gsTextureCache = new Map<string, THREE.CanvasTexture>();

function getGasCanopyBannerTexture(): THREE.CanvasTexture {
  const key = 'gs_canopy_banner';
  if (gsTextureCache.has(key)) return gsTextureCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#154a8a';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = '#df6b1d';
  ctx.fillRect(0, 148, 1024, 44);
  ctx.fillStyle = '#f2f5f7';
  ctx.fillRect(0, 0, 1024, 14);

  ctx.fillStyle = '#f2b84b';
  ctx.fillRect(42, 34, 96, 94);
  ctx.fillStyle = '#154a8a';
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('24H', 90, 96);

  ctx.fillStyle = '#fff9ee';
  ctx.font = '900 54px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TRẠM XĂNG DẦU BẠCH DƯƠNG', 166, 94);

  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RON 95-III  •  E5 RON 92  •  DẦU DO 0.05S  •  TIỆN ÍCH 24/7', 512, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  gsTextureCache.set(key, tex);
  return tex;
}

function getGasPriceTotemTexture(): THREE.CanvasTexture {
  const key = 'gs_price_totem';
  if (gsTextureCache.has(key)) return gsTextureCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#143c6e';
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = '#df6b1d';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 748);

  ctx.fillStyle = '#df6b1d';
  ctx.fillRect(24, 24, 464, 118);
  ctx.fillStyle = '#fff8eb';
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BẠCH DƯƠNG', 256, 78);
  ctx.font = 'bold 26px monospace';
  ctx.fillText('TRẠM XĂNG 24H', 256, 120);

  const rows = [
    { name: 'RON 95-III', price: '23.450', color: '#47d18c' },
    { name: 'E5 RON 92', price: '22.180', color: '#60c8f5' },
    { name: 'DO 0.05S', price: '20.690', color: '#f5be4f' },
  ];

  rows.forEach((r, idx) => {
    const y = 180 + idx * 172;
    ctx.fillStyle = '#0e1722';
    ctx.fillRect(34, y, 444, 144);
    ctx.strokeStyle = '#2d4563';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, y, 444, 144);

    ctx.fillStyle = '#dce6f2';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.name, 54, y + 48);

    ctx.fillStyle = r.color;
    ctx.font = '900 58px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(r.price, 456, y + 114);
  });

  ctx.fillStyle = '#d4e2f2';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CỬA HÀNG TIỆN ÍCH • BƠM HƠI MIỄN PHÍ', 256, 728);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  gsTextureCache.set(key, tex);
  return tex;
}

function FuelPumpDispenser({
  pumpNumber,
  position,
  accentHex = '#1a5a9e',
}: {
  pumpNumber: number;
  position: [number, number, number];
  accentHex?: string;
}) {
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const id = `gs_fuel_pump_${pumpNumber}`;
  const isHovered = hoveredId === id;
  const isNight = lightingMode === 'night_neon';
  const emColor = isHovered ? '#5c4626' : '#000000';
  const emInt = isHovered ? 0.5 : 0;

  return (
    <group
      position={position}
      userData={{
        interactTarget: {
          id,
          label: `Trụ Bơm Xăng #${pumpNumber} (RON 95 / DO)`,
          actionHint: `Nhấn [E] kiểm tra đồng hồ Trụ Bơm #${pumpNumber}`,
          kind: 'toggle_fixture' as const,
          payload: {
            fixtureId: id,
            lockedMessage: `Trụ bơm #${pumpNumber}: Mất điện lưới, đồng hồ đã tắt. Bể ngầm còn khoảng ${
              10 + pumpNumber * 4
            }% nhiên liệu — cần máy phát hoặc bơm tay.`,
          },
        },
      }}
    >
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[0.78, 0.1, 0.52]} />
        <meshStandardMaterial map={metalTex} color="#282d33" roughness={0.82} metalness={0.38} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.88, 0.44]} />
        <meshStandardMaterial
          map={metalTex}
          color="#dce3e8"
          roughness={0.76}
          metalness={0.24}
          emissive={emColor}
          emissiveIntensity={emInt}
        />
      </mesh>
      <mesh position={[0, 0.34, 0]}>
        <boxGeometry args={[0.735, 0.18, 0.452]} />
        <meshStandardMaterial color={accentHex} roughness={0.76} />
      </mesh>
      <mesh position={[0, 1.24, 0]} castShadow>
        <boxGeometry args={[0.76, 0.54, 0.46]} />
        <meshStandardMaterial
          map={metalTex}
          color="#303842"
          roughness={0.72}
          metalness={0.38}
          emissive={emColor}
          emissiveIntensity={emInt * 0.8}
        />
      </mesh>
      <mesh position={[0, 1.56, 0]} castShadow>
        <boxGeometry args={[0.82, 0.12, 0.5]} />
        <meshStandardMaterial color="#df6b1d" roughness={0.74} />
      </mesh>
      {[-0.385, 0.385].map((sx, idx) => (
        <group key={idx} position={[sx, 1.24, 0]} rotation={[0, idx === 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[0.36, 0.32, 0.016]} />
            <meshStandardMaterial color="#181c22" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.04, 0.01]}>
            <planeGeometry args={[0.3, 0.16]} />
            <meshStandardMaterial
              color="#7bd9b0"
              emissive="#3cb882"
              emissiveIntensity={isNight ? 0.85 : 0.3}
              roughness={0.75}
            />
          </mesh>
          <mesh position={[-0.08, -0.09, 0.012]}>
            <boxGeometry args={[0.1, 0.045, 0.01]} />
            <meshStandardMaterial color="#2c8a5e" roughness={0.78} />
          </mesh>
          <mesh position={[0.08, -0.09, 0.012]}>
            <boxGeometry args={[0.1, 0.045, 0.01]} />
            <meshStandardMaterial color="#c98b27" roughness={0.78} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0.92, side * 0.24]}>
          <mesh>
            <boxGeometry args={[0.16, 0.3, 0.04]} />
            <meshStandardMaterial color="#1e2228" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.04, side * 0.03]} rotation={[side * 0.25, 0, 0]}>
            <boxGeometry args={[0.055, 0.19, 0.045]} />
            <meshStandardMaterial color={side < 0 ? '#248058' : '#d19228'} roughness={0.74} />
          </mesh>
          <mesh position={[0.16, -0.22, side * 0.025]} rotation={[0, 0, -0.14]}>
            <cylinderGeometry args={[0.016, 0.016, 0.72, 8]} />
            <meshStandardMaterial color="#222529" roughness={0.92} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

interface BackroomCrateSpec {
  id: string;
  name: string;
  size: [number, number, number];
  pos: [number, number, number];
  color: string;
}

const GAS_BACKROOM_CRATES: BackroomCrateSpec[] = [
  { id: 'gs_box_oil_01', name: 'Thùng Nhớt Xe Máy 4T #1', size: [0.48, 0.36, 0.4], pos: [-1.7, 0.3, -8.55], color: '#3b5c7a' },
  { id: 'gs_box_snack_02', name: 'Thùng Hàng Tiện Ích #2', size: [0.5, 0.38, 0.44], pos: [-1.1, 0.3, -8.65], color: '#9c7852' },
];

function GasDynamicCrate({ spec }: { spec: BackroomCrateSpec }) {
  const rbRef = useRef<RapierRigidBody>(null);
  const heldDynamicId = useGameStore((s) => s.heldDynamicId);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);

  const isHeld = heldDynamicId === spec.id;
  const isHovered = hoveredId === spec.id && !isHeld;
  const [w, h, d] = spec.size;

  useFrame(() => {
    const rb = rbRef.current;
    if (!rb) return;
    const store = useGameStore.getState();

    if (store.heldDynamicId !== spec.id) {
      rb.setGravityScale(1, false);
      return;
    }

    if (store.pendingThrowAction) {
      const act = store.pendingThrowAction;
      rb.setGravityScale(1, true);
      if (act === 'throw') {
        const dir = playerRuntime.throwDirection;
        rb.setLinvel({ x: dir.x * 10.8, y: dir.y * 8.8 + 1.2, z: dir.z * 10.8 }, true);
        rb.setAngvel({ x: 2.0, y: 1.2, z: -1.6 }, true);
      } else {
        rb.setLinvel(
          { x: playerRuntime.forward.x * 0.6, y: -0.35, z: playerRuntime.forward.z * 0.6 },
          true
        );
        rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }
      store.clearHeldAction();
      store.setHeldDynamicId(null);
      return;
    }

    rb.setGravityScale(0, true);
    const cur = rb.translation();
    const target = playerRuntime.holdPoint;
    rb.setLinvel(
      { x: (target.x - cur.x) * 16, y: (target.y - cur.y) * 16, z: (target.z - cur.z) * 16 },
      true
    );
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
  });

  return (
    <RigidBody
      ref={rbRef}
      type="dynamic"
      position={spec.pos}
      colliders={false}
      mass={2.0}
      linearDamping={0.7}
      angularDamping={0.85}
      ccd
    >
      <CuboidCollider args={[w / 2, h / 2, d / 2]} friction={0.85} />
      <group
        userData={{
          interactTarget: {
            id: spec.id,
            label: spec.name,
            actionHint: `Nhấn [E] để nhặt ${spec.name}`,
            kind: 'pickup_dynamic',
          },
        }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            map={cardTex}
            color={spec.color}
            roughness={0.9}
            emissive={isHovered ? '#66522e' : '#000000'}
            emissiveIntensity={isHovered ? 0.52 : 0}
          />
        </mesh>
        <mesh position={[0, h / 2 + 0.004, 0]}>
          <boxGeometry args={[w + 0.006, 0.004, 0.068]} />
          <meshStandardMaterial color="#5e432a" roughness={0.76} />
        </mesh>
        <mesh position={[w * 0.14, 0.02, d / 2 + 0.003]}>
          <planeGeometry args={[w * 0.36, h * 0.3]} />
          <meshStandardMaterial color="#e3dac9" roughness={0.92} />
        </mesh>
      </group>
    </RigidBody>
  );
}

function GasStationExteriorProps() {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const isNight = lightingMode === 'night_neon';

  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);
  const hazardTex = useMemo(() => getHazardStripeTexture(3), []);
  const canopyBannerTex = useMemo(() => getGasCanopyBannerTexture(), []);
  const totemTex = useMemo(() => getGasPriceTotemTexture(), []);

  const signGlow = isNight ? 1.05 : 0.35;

  return (
    <group>
      <UpperCutawayGroup>
        <group position={[0, 4.18, 6.2]}>
          <mesh castShadow>
            <boxGeometry args={[12.8, 0.44, 6.8]} />
            <meshStandardMaterial map={metalTex} color="#dce2e8" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[12.92, 0.56, 6.92]} />
            <meshStandardMaterial color="#154a8a" roughness={0.74} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[12.96, 0.14, 6.96]} />
            <meshStandardMaterial color="#df6b1d" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.08, 3.48]}>
            <planeGeometry args={[11.6, 0.62]} />
            <meshStandardMaterial
              map={canopyBannerTex}
              emissiveMap={canopyBannerTex}
              emissive="#fff0d4"
              emissiveIntensity={signGlow}
              roughness={0.68}
            />
          </mesh>
          {[
            [-3.4, 4.9],
            [-3.4, 7.5],
            [3.4, 4.9],
            [3.4, 7.5],
          ].map(([lx, lz], idx) => (
            <mesh key={idx} position={[lx, -0.23, lz - 6.2]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.6, 0.55]} />
              <meshStandardMaterial
                color="#fff6e0"
                emissive="#ffdfa0"
                emissiveIntensity={isNight ? 1.5 : 0.35}
              />
            </mesh>
          ))}
        </group>

        <mesh position={[0, 3.26, -0.15]} castShadow>
          <boxGeometry args={[12.26, 0.34, 1.05]} />
          <meshStandardMaterial color="#154a8a" roughness={0.74} />
        </mesh>
        <mesh position={[0, 3.06, 0.38]}>
          <boxGeometry args={[12.3, 0.1, 0.06]} />
          <meshStandardMaterial color="#df6b1d" roughness={0.72} />
        </mesh>
      </UpperCutawayGroup>

      <StaticChunk>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 6.8]} receiveShadow>
          <planeGeometry args={[24.0, 12.6]} />
          <meshStandardMaterial color="#3c4147" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.012, 0.18]} receiveShadow>
          <boxGeometry args={[12.2, 0.024, 1.4]} />
          <meshStandardMaterial color="#8c9299" roughness={0.86} />
        </mesh>
        {[-7.2, 0, 7.2].map((vx, idx) => (
          <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={[vx, 0.009, 6.2]}>
            <planeGeometry args={[0.16, 7.2]} />
            <meshStandardMaterial color="#d4a73b" roughness={0.88} />
          </mesh>
        ))}

        {[-3.4, 3.4].map((ix, islandIdx) => (
          <RigidBody key={islandIdx} type="fixed" position={[ix, 0, 6.2]} colliders={false}>
            <CuboidCollider args={[0.64, 0.9, 2.02]} position={[0, 0.9, 0]} />
            <mesh position={[0, 0.07, 0]} receiveShadow castShadow>
              <boxGeometry args={[1.22, 0.14, 3.92]} />
              <meshStandardMaterial color="#70767d" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.07, 1.97]}>
              <boxGeometry args={[1.24, 0.14, 0.04]} />
              <meshStandardMaterial map={hazardTex} roughness={0.84} />
            </mesh>
            <mesh position={[0, 0.07, -1.97]}>
              <boxGeometry args={[1.24, 0.14, 0.04]} />
              <meshStandardMaterial map={hazardTex} roughness={0.84} />
            </mesh>

            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.52, 0.62, 0.52]} />
              <meshStandardMaterial map={metalTex} color="#363d45" roughness={0.76} metalness={0.4} />
            </mesh>
            <mesh position={[0, 2.32, 0]} castShadow>
              <boxGeometry args={[0.4, 3.24, 0.4]} />
              <meshStandardMaterial map={metalTex} color="#e4e9ee" roughness={0.76} />
            </mesh>
            <mesh position={[0, 1.85, 0]}>
              <boxGeometry args={[0.42, 0.24, 0.42]} />
              <meshStandardMaterial color="#154a8a" roughness={0.74} />
            </mesh>
            <mesh position={[0, 1.66, 0]}>
              <boxGeometry args={[0.42, 0.1, 0.42]} />
              <meshStandardMaterial color="#df6b1d" roughness={0.74} />
            </mesh>

            {[-1.82, 1.82].map((bz, bIdx) =>
              [-0.42, 0.42].map((bx, xIdx) => (
                <group key={`${bIdx}_${xIdx}`} position={[bx, 0.48, bz]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.055, 0.055, 0.68, 10]} />
                    <meshStandardMaterial map={metalTex} color="#d9a12b" roughness={0.72} metalness={0.34} />
                  </mesh>
                  <mesh position={[0, 0.2, 0]}>
                    <cylinderGeometry args={[0.058, 0.058, 0.12, 10]} />
                    <meshStandardMaterial color="#25292e" roughness={0.84} />
                  </mesh>
                </group>
              ))
            )}

            <group position={[0.38, 0.14, 0]}>
              <mesh position={[0, 0.22, 0]} castShadow>
                <boxGeometry args={[0.36, 0.44, 0.46]} />
                <meshStandardMaterial map={metalTex} color="#a83228" roughness={0.72} metalness={0.32} />
              </mesh>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[0.39, 0.04, 0.49]} />
                <meshStandardMaterial map={metalTex} color="#8a2820" roughness={0.74} />
              </mesh>
            </group>
          </RigidBody>
        ))}

        <RigidBody type="fixed" position={[-8.6, 0, 10.6]} rotation={[0, 0.32, 0]} colliders={false}>
          <CuboidCollider args={[0.75, 2.0, 0.35]} position={[0, 2.0, 0]} />
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[1.56, 0.28, 0.68]} />
            <meshStandardMaterial color="#686e75" roughness={0.9} />
          </mesh>
          {[-0.48, 0.48].map((px, idx) => (
            <mesh key={idx} position={[px, 1.0, 0]} castShadow>
              <boxGeometry args={[0.14, 1.5, 0.18]} />
              <meshStandardMaterial map={metalTex} color="#2e343b" roughness={0.74} metalness={0.42} />
            </mesh>
          ))}
          <mesh position={[0, 2.75, 0]} castShadow>
            <boxGeometry args={[1.48, 2.25, 0.28]} />
            <meshStandardMaterial map={metalTex} color="#143c6e" roughness={0.74} metalness={0.3} />
          </mesh>
        </RigidBody>

        <RigidBody type="fixed" position={[8.4, 0, 5.6]} rotation={[0, -Math.PI / 2, 0]} colliders={false}>
          <CuboidCollider args={[1.05, 0.65, 0.42]} position={[0, 0.65, 0]} />
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <boxGeometry args={[2.1, 0.12, 0.8]} />
            <meshStandardMaterial color="#70767d" roughness={0.9} />
          </mesh>
          <group position={[-0.48, 0.12, 0]}>
            <mesh position={[0, 0.56, 0]} castShadow>
              <boxGeometry args={[0.46, 1.12, 0.36]} />
              <meshStandardMaterial map={metalTex} color="#1e5c8c" roughness={0.74} metalness={0.34} />
            </mesh>
            <mesh position={[0, 0.82, 0.19]}>
              <boxGeometry args={[0.3, 0.26, 0.02]} />
              <meshStandardMaterial color="#e8e2d5" roughness={0.82} />
            </mesh>
            <mesh position={[0.26, 0.62, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.14, 0.022, 8, 14]} />
              <meshStandardMaterial color="#23272c" roughness={0.9} />
            </mesh>
          </group>
          <group position={[0.46, 0.12, 0.04]}>
            <mesh position={[0, 0.44, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.14, 0.78, 12]} />
              <meshStandardMaterial map={metalTex} color="#b53428" roughness={0.68} metalness={0.36} />
            </mesh>
            <mesh position={[0, 0.86, 0]}>
              <cylinderGeometry args={[0.045, 0.07, 0.12, 10]} />
              <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.54} metalness={0.5} />
            </mesh>
            {[-0.2, 0.2].map((wx, idx) => (
              <mesh key={idx} position={[wx, 0.12, -0.1]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.12, 0.12, 0.045, 10]} />
                <meshStandardMaterial color="#222529" roughness={0.92} />
              </mesh>
            ))}
          </group>
        </RigidBody>

        <RigidBody type="fixed" position={[-4.2, 0, 0.25]} colliders={false}>
          <CuboidCollider args={[0.92, 0.42, 0.28]} position={[0, 0.42, 0]} />
          <mesh position={[-0.25, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.26, 0.055, 0.42]} />
            <meshStandardMaterial map={metalTex} color="#3a434d" roughness={0.74} metalness={0.38} />
          </mesh>
          {[-0.76, 0.26].map((lx, idx) => (
            <mesh key={idx} position={[lx, 0.21, 0]}>
              <boxGeometry args={[0.06, 0.42, 0.36]} />
              <meshStandardMaterial map={metalTex} color="#2c3238" roughness={0.78} metalness={0.4} />
            </mesh>
          ))}
          <mesh position={[0.66, 0.32, 0]} castShadow>
            <boxGeometry args={[0.36, 0.64, 0.34]} />
            <meshStandardMaterial map={plasticTex} color="#287a58" roughness={0.8} />
          </mesh>
          <mesh position={[0.66, 0.67, 0]}>
            <boxGeometry args={[0.38, 0.07, 0.36]} />
            <meshStandardMaterial map={plasticTex} color="#1f6347" roughness={0.78} />
          </mesh>
        </RigidBody>
      </StaticChunk>

      <group position={[-8.6, 2.75, 10.6]} rotation={[0, 0.32, 0]}>
        <mesh position={[0, 0, 0.146]}>
          <planeGeometry args={[1.38, 2.12]} />
          <meshStandardMaterial
            map={totemTex}
            emissiveMap={totemTex}
            emissive="#ffe9bd"
            emissiveIntensity={isNight ? 1.0 : 0.3}
            roughness={0.68}
          />
        </mesh>
        <mesh position={[0, 0, -0.146]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.38, 2.12]} />
          <meshStandardMaterial
            map={totemTex}
            emissiveMap={totemTex}
            emissive="#ffe9bd"
            emissiveIntensity={isNight ? 1.0 : 0.3}
            roughness={0.68}
          />
        </mesh>
      </group>
    </group>
  );
}

function GasStationInteriorStaticProps() {
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const posterSafety = useMemo(
    () =>
      getPosterOrDecalTexture(
        'gs_poster_pccc',
        'NỘI QUY TRẠM XĂNG',
        'CẤM LỬA • TẮT MÁY',
        'KHÔNG DÙNG ĐIỆN THOẠI KHI BƠM',
        '#fff5f0',
        '#b8382c',
        'PCCC'
      ),
    []
  );
  const posterCoffee = useMemo(
    () =>
      getPosterOrDecalTexture(
        'gs_poster_coffee',
        'TIỆN ÍCH 24/7',
        'CÀ PHÊ & MÌ LY',
        'NGHỈ CHÂN ĐƯỜNG DÀI',
        '#fff9ed',
        '#154a8a',
        '24H'
      ),
    []
  );

  return (
    <group>
      <UpperCutawayGroup>
        {[
          [-2.8, 3.12, -3.2],
          [2.8, 3.12, -3.2],
          [0, 3.12, -7.8],
        ].map(([lx, ly, lz], idx) => (
          <group key={idx} position={[lx, ly, lz]}>
            <mesh>
              <boxGeometry args={[1.6, 0.05, 0.24]} />
              <meshStandardMaterial color="#464d54" roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.48, 0.16]} />
              <meshStandardMaterial color="#fff7e6" emissive="#ffe0a3" emissiveIntensity={1.25} />
            </mesh>
          </group>
        ))}
      </UpperCutawayGroup>

      <StaticChunk>
        <mesh position={[-5.86, 1.75, -4.4]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.74, 1.05]} />
          <meshStandardMaterial map={posterSafety} roughness={0.84} />
        </mesh>
        <mesh position={[0.4, 1.75, -5.88]}>
          <planeGeometry args={[0.74, 1.05]} />
          <meshStandardMaterial map={posterCoffee} roughness={0.84} />
        </mesh>

        <RigidBody type="fixed" position={[0.4, 0, -8.65]} colliders={false}>
          <CuboidCollider args={[0.85, 0.4, 0.42]} position={[0, 0.4, 0]} />
          <mesh position={[0, 0.792, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.7, 0.036, 0.84]} />
            <meshStandardMaterial map={woodTex} color="#5c4838" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.764, 0]} receiveShadow>
            <boxGeometry args={[1.66, 0.022, 0.8]} />
            <meshStandardMaterial map={woodTex} color="#47372a" roughness={0.89} />
          </mesh>
          {[
            [-0.75, -0.34],
            [0.75, -0.34],
            [-0.75, 0.34],
            [0.75, 0.34],
          ].map(([lx, lz], idx) => (
            <group key={idx} position={[lx, 0, lz]}>
              <mesh position={[0, 0.405, 0]} castShadow>
                <boxGeometry args={[0.07, 0.69, 0.07]} />
                <meshStandardMaterial map={woodTex} color="#423429" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[0.078, 0.06, 0.078]} />
                <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.66} metalness={0.42} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.19, 0]}>
            <boxGeometry args={[1.46, 0.046, 0.05]} />
            <meshStandardMaterial map={woodTex} color="#423429" roughness={0.9} />
          </mesh>
        </RigidBody>

        {[
          { pos: [2.65, 0.48, -8.75] as [number, number, number], col: '#1f5278' },
          { pos: [3.35, 0.48, -8.85] as [number, number, number], col: '#9c3e2b' },
        ].map((d, idx) => (
          <RigidBody key={idx} type="fixed" position={d.pos} colliders={false}>
            <CuboidCollider args={[0.31, 0.48, 0.31]} />
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.3, 0.3, 0.96, 14]} />
              <meshStandardMaterial map={metalTex} color={d.col} roughness={0.7} metalness={0.42} />
            </mesh>
          </RigidBody>
        ))}

        <mesh position={[-2.2, 1.15, -9.32]} rotation={[0, 0, 0.05]}>
          <boxGeometry args={[1.24, 0.09, 0.06]} />
          <meshStandardMaterial map={woodTex} color="#6e5036" roughness={0.9} />
        </mesh>
      </StaticChunk>
    </group>
  );
}

/**
 * Prefab #5: TRẠM XĂNG & TIỆN ÍCH 24H — QUỐC LỘ BẠCH DƯƠNG
 */
export function GasStationScene() {
  const interactablesRef = useRef<THREE.Group>(null);
  const hoveredId = useGameStore((s) => s.hoveredTarget?.id);
  const radioFreq = useGameStore((s) => s.radioFrequency);
  const officeLampOn = useSceneLootStore((s) => Boolean(s.fixtures.gs_office_lamp));

  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const shopFloorTex = useMemo(() => getCustomFloorTexture('minimart_checker', 10, 8), []);

  useEffect(() => {
    playerRuntime.interactablesRoot = interactablesRef.current;
    return () => {
      playerRuntime.interactablesRoot = null;
    };
  }, []);

  useEffect(() => {
    const chestId = 'chest_gas_station_01';
    const existing = useGameStore.getState().chests[chestId];
    if (!existing) {
      useGameStore.setState((s) => ({
        chests: {
          ...s.chests,
          [chestId]: {
            chestId,
            maxSlots: 12,
            isOpen: false,
            items: [
              {
                instanceId: 'gs_chest_water_01',
                defId: 'water_bottle_pure',
                name: 'Nước Lọc Đóng Chai 500ml',
                color: '#76a5bd',
                accentColor: '#2b6e96',
                iconLabel: 'NƯỚC',
              },
              {
                instanceId: 'gs_chest_biscuit_01',
                defId: 'dry_biscuits',
                name: 'Lương Khô Dự Trữ 90',
                color: '#b89456',
                accentColor: '#694e2c',
                iconLabel: 'L.KHÔ',
              },
              {
                instanceId: 'gs_chest_tape_01',
                defId: 'duct_tape_roll',
                name: 'Cuộn Băng Keo Vải Chịu Lực',
                color: '#757d85',
                accentColor: '#c8bfa8',
                iconLabel: 'KEO',
              },
              {
                instanceId: 'gs_chest_battery_01',
                defId: 'aa_battery_pack',
                name: 'Vỉ Pin Tiểu AA (4 Viên)',
                color: '#d9982b',
                accentColor: '#2a2e33',
                iconLabel: 'PIN',
              },
              {
                instanceId: 'gs_chest_flash_01',
                defId: 'backup_flashlight',
                name: 'Đèn Pin Sắt Dự Phòng',
                color: '#343940',
                accentColor: '#e8b954',
                iconLabel: 'ĐÈN',
              },
            ],
          },
        },
      }));
    }
  }, []);

  const locked945 = Math.abs(radioFreq - TEST_DB.radioConfig.targetFreq) <= 0.3;
  const radioHovered = hoveredId === 'gs_backroom_radio';
  const lampHovered = hoveredId === 'gs_office_lamp';
  const freqRatio = THREE.MathUtils.clamp((radioFreq - 88) / 20, 0, 1);
  const needleX = (freqRatio - 0.5) * (0.32 * 0.86);

  return (
    <Physics gravity={[0, -14.5, 0]}>
      <PrefabYardAndLighting
        yardSize={[30, 34]}
        yardCenterZ={2.5}
        indoorSize={[12, 9]}
        indoorCenterZ={-5.0}
        shadowBounds={18}
        indoorColor="#cfd4d9"
        customIndoorTexture={shopFloorTex}
        indoorRoughness={0.82}
        mainTubePos={[0, 3.06, -3.2]}
        nightTubeColor="#ffdc9c"
        nightTubeIntensity={28}
        auxNightLights={AUX_NIGHT_LIGHTS}
      />

      <GasStationExteriorProps />
      <PlayerController spawnPosition={[0, 0.5, 13.5]} />

      {/* VỎ KIẾN TRÚC CỬA HÀNG TIỆN ÍCH TRẠM XĂNG (X ∈ [-6, 6], Z ∈ [-9.5, -0.5]) */}
      <group>
        <ModularWall position={[-6.0, 1.6, -5.0]} size={[0.24, 3.2, 9.24]} color="#d8dde2" />
        <ModularWall position={[6.0, 1.6, -5.0]} size={[0.24, 3.2, 9.24]} color="#d8dde2" />

        {/* Tường Hậu Bắc (Z = -9.5) chừa ô cửa sắt hậu khóa tạm ở X = -2.2 */}
        <ModularWall position={[-4.365, 1.6, -9.5]} size={[3.27, 3.2, 0.24]} color="#c4cad0" />
        <ModularWall position={[2.165, 1.6, -9.5]} size={[7.67, 3.2, 0.24]} color="#c4cad0" />
        <ModularWall position={[-2.2, 2.7, -9.5]} size={[1.1, 1.0, 0.24]} color="#c4cad0" />

        {/* Tường Ngăn Phòng Trực / Kho Sau (Z = -6.0) chừa cửa gỗ ở X = 2.2 */}
        <ModularWall position={[-2.17, 1.6, -6.0]} size={[7.66, 3.2, 0.2]} color="#cfd5db" cutawayInLowAngle />
        <ModularWall position={[4.37, 1.6, -6.0]} size={[3.26, 3.2, 0.2]} color="#cfd5db" cutawayInLowAngle />
        <ModularWall position={[2.2, 2.7, -6.0]} size={[1.12, 1.0, 0.2]} color="#cfd5db" cutawayInLowAngle />

        {/* Mặt Tiền (Z = -0.5) */}
        <ModularWall position={[-5.45, 1.6, -0.5]} size={[1.1, 3.2, 0.24]} color="#dde3e8" cutawayInLowAngle />
        <ModularWall position={[-0.9, 1.6, -0.5]} size={[0.4, 3.2, 0.24]} color="#dde3e8" cutawayInLowAngle />
        <ModularWall position={[4.45, 1.6, -0.5]} size={[3.1, 3.2, 0.24]} color="#dde3e8" cutawayInLowAngle />

        {/* Lanh-tô trên vách kính trái & khu lối vào */}
        <ModularWall position={[-3.0, 2.86, -0.5]} size={[3.8, 0.68, 0.2]} color="#154a8a" cutawayInLowAngle />
        <ModularWall position={[1.1, 2.86, -0.5]} size={[3.6, 0.68, 0.2]} color="#154a8a" cutawayInLowAngle />

        {/* Vách kính trưng bày lớn bên trái (X ∈ [-4.9, -1.1]) */}
        <RigidBody type="fixed" position={[-3.0, 1.25, -0.52]} colliders={false}>
          <CuboidCollider args={[1.9, 1.25, 0.08]} />
        </RigidBody>
        <ModularWall position={[-3.0, 0.36, -0.52]} size={[3.8, 0.72, 0.16]} color="#154a8a" withCollider={false} />
        <UpperCutawayGroup>
          <mesh position={[-3.0, 1.62, -0.52]}>
            <boxGeometry args={[3.76, 1.8, 0.04]} />
            <meshStandardMaterial color="#b4d9ea" transparent opacity={0.28} roughness={0.18} />
          </mesh>
          {[-3.6, -2.4].map((mx, idx) => (
            <mesh key={idx} position={[mx, 1.62, -0.52]}>
              <boxGeometry args={[0.05, 1.82, 0.07]} />
              <meshStandardMaterial map={metalTex} color="#3a424a" roughness={0.62} metalness={0.44} />
            </mesh>
          ))}
        </UpperCutawayGroup>

        {/* Ô kính phụ bên phải cửa kính chính (X ∈ [0.68, 2.9]) */}
        <RigidBody type="fixed" position={[1.79, 1.25, -0.52]} colliders={false}>
          <CuboidCollider args={[1.11, 1.25, 0.08]} />
        </RigidBody>
        <ModularWall position={[1.79, 0.36, -0.52]} size={[2.22, 0.72, 0.16]} color="#154a8a" withCollider={false} />
        <UpperCutawayGroup>
          <mesh position={[1.79, 1.62, -0.52]}>
            <boxGeometry args={[2.18, 1.8, 0.04]} />
            <meshStandardMaterial color="#b4d9ea" transparent opacity={0.28} roughness={0.18} />
          </mesh>
          <mesh position={[1.79, 1.62, -0.52]}>
            <boxGeometry args={[0.05, 1.82, 0.07]} />
            <meshStandardMaterial map={metalTex} color="#3a424a" roughness={0.62} metalness={0.44} />
          </mesh>
        </UpperCutawayGroup>

        <GasStationInteriorStaticProps />
        <ModularCeiling position={[0, 3.22, -5.0]} size={[12.24, 9.24]} />
      </group>

      {/* TOÀN BỘ VẬT THỂ & CONTAINER TƯƠNG TÁC TRONG TRẠM XĂNG */}
      <group ref={interactablesRef}>
        <FuelPumpDispenser pumpNumber={1} position={[-3.4, 0.14, 7.25]} accentHex="#1a5a9e" />
        <FuelPumpDispenser pumpNumber={2} position={[-3.4, 0.14, 5.15]} accentHex="#1a5a9e" />
        <FuelPumpDispenser pumpNumber={3} position={[3.4, 0.14, 7.25]} accentHex="#c95b22" />
        <FuelPumpDispenser pumpNumber={4} position={[3.4, 0.14, 5.15]} accentHex="#c95b22" />

        <RollerShutter
          fixtureId="gs_shutter_window"
          label="Cửa Cuốn Vách Kính Trạm Xăng"
          switchLabel="Công Tắc Cửa Cuốn Vách Kính"
          position={[-3.0, 0, -0.32]}
          width={3.72}
          height={2.52}
          switchSide="left"
          switchOffsetZ={-0.18}
        />
        <RollerShutter
          fixtureId="gs_shutter_door"
          label="Cửa Cuốn Lối Vào Trạm Xăng"
          switchLabel="Công Tắc Cửa Cuốn Lối Vào"
          position={[1.1, 0, -0.32]}
          width={3.52}
          height={2.52}
          switchSide="right"
          switchOffsetZ={-0.18}
        />

        <HingedRoomDoor
          fixtureId="gs_front_door"
          label="Cửa Kính Cửa Hàng Trạm Xăng"
          position={[0.0, 0, -0.52]}
          width={1.26}
          height={2.44}
          isGlass
          swingSign={1}
          outerBlockedByFixtureId="gs_shutter_door"
        />
        <HingedRoomDoor
          fixtureId="gs_back_door"
          label="Cửa Phòng Trực & Kho Trạm Xăng"
          position={[2.2, 0, -6.0]}
          width={1.08}
          color="#69503c"
          swingSign={1}
        />
        <HingedRoomDoor
          fixtureId="gs_rear_exit_locked"
          label="Cửa Sắt Thoát Hiểm Sau Trạm"
          position={[-2.2, 0, -9.5]}
          width={1.06}
          color="#464d54"
          lockedMessage="Cửa sắt phía sau đã bị chèn thanh gỗ và khóa chốt từ bên trong."
        />

        <VendingMachineUnit
          fixtureId="gs_vending_01"
          position={GAS_STATION_CONTAINERS.vendingFront.position}
          rotationY={GAS_STATION_CONTAINERS.vendingFront.rotationY}
          slots={GAS_STATION_CONTAINERS.vendingFront.slots}
          theme="blue_cold"
          label="Máy Bán Nước Tự Động 24H"
        />

        <CashierCounterUnit
          position={GAS_STATION_CONTAINERS.cashierCounter.position}
          drawerSlots={GAS_STATION_CONTAINERS.cashierCounter.drawerSlots}
          underCounterSlots={GAS_STATION_CONTAINERS.cashierCounter.underCounterSlots}
          fixtureId="gs_cashier_drawer"
        />
        <RetailShelfUnit
          position={GAS_STATION_CONTAINERS.shelfCenter.position}
          slots={GAS_STATION_CONTAINERS.shelfCenter.slots}
          doubleSided
          topDecorKind="minimart"
          accentStripHex="#df6b1d"
        />
        <RetailShelfUnit
          position={GAS_STATION_CONTAINERS.shelfWest.position}
          rotationY={GAS_STATION_CONTAINERS.shelfWest.rotationY}
          slots={GAS_STATION_CONTAINERS.shelfWest.slots}
          accentStripHex="#154a8a"
        />
        <GlassDoorFridge
          position={GAS_STATION_CONTAINERS.fridgeA.position}
          rotationY={GAS_STATION_CONTAINERS.fridgeA.rotationY}
          slots={GAS_STATION_CONTAINERS.fridgeA.slots}
          fixtureId="gs_fridge_a"
          withPointLight={false}
          headerColor="#1554a6"
          doorLabel="Tủ Mát Nước Giải Khát #1"
        />
        <GlassDoorFridge
          position={GAS_STATION_CONTAINERS.fridgeB.position}
          rotationY={GAS_STATION_CONTAINERS.fridgeB.rotationY}
          slots={GAS_STATION_CONTAINERS.fridgeB.slots}
          fixtureId="gs_fridge_b"
          withPointLight={false}
          headerColor="#c95b22"
          doorLabel="Tủ Mát Nước Tăng Lực #2"
        />
        <RetailShelfUnit
          position={GAS_STATION_CONTAINERS.backroomRack.position}
          slots={GAS_STATION_CONTAINERS.backroomRack.slots}
          ironStyle
          topDecorKind="warehouse"
        />

        <StorageChest
          chestId="chest_gas_station_01"
          position={[4.6, 0, -8.5]}
          rotation={[0, Math.PI, 0]}
          maxSlots={12}
        />

        <group
          position={[0.1, 0.81, -8.62]}
          rotation={[0, 0.14, 0]}
          userData={{
            interactTarget: {
              id: 'gs_backroom_radio',
              label: 'Máy Radio Trực Trạm Xăng',
              actionHint: `Nhấn [E] dò sóng Radio (${radioFreq.toFixed(1)} MHz)`,
              kind: 'open_radio',
            },
          }}
        >
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[0.4, 0.24, 0.17]} />
            <meshStandardMaterial
              map={woodTex}
              color="#453930"
              roughness={0.85}
              emissive={radioHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={radioHovered ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[0, 0.2, 0.088]}>
            <planeGeometry args={[0.32, 0.032]} />
            <meshStandardMaterial
              color="#f5deb3"
              emissive={locked945 ? '#52e088' : '#e0a94f'}
              emissiveIntensity={locked945 ? 1.3 : 0.7}
            />
          </mesh>
          <mesh position={[needleX, 0.2, 0.091]}>
            <boxGeometry args={[0.004, 0.03, 0.003]} />
            <meshStandardMaterial color="#c94436" roughness={0.7} />
          </mesh>
          <mesh position={[-0.14, 0.4, -0.04]} rotation={[0, 0, -0.26]}>
            <cylinderGeometry args={[0.005, 0.007, 0.36, 8]} />
            <meshStandardMaterial map={metalTex} color="#b8c0c8" metalness={0.56} roughness={0.5} />
          </mesh>
        </group>

        <group
          position={[0.85, 0.81, -8.72]}
          userData={{
            interactTarget: {
              id: 'gs_office_lamp',
              label: 'Đèn Bàn Phòng Trực Trạm Xăng',
              actionHint: `Nhấn [E] để ${officeLampOn ? 'tắt' : 'bật'} Đèn Bàn Phòng Trực`,
              kind: 'toggle_fixture',
              payload: { fixtureId: 'gs_office_lamp' },
            },
          }}
        >
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.11, 0.12, 0.04, 12]} />
            <meshStandardMaterial
              map={metalTex}
              color="#343a40"
              roughness={0.72}
              emissive={lampHovered ? '#5c4626' : '#000000'}
              emissiveIntensity={lampHovered ? 0.55 : 0}
            />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.016, 0.018, 0.36, 8]} />
            <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.72} />
          </mesh>
          <mesh position={[-0.05, 0.42, 0]} rotation={[0, 0, 0.38]}>
            <coneGeometry args={[0.13, 0.16, 12, 1, true]} />
            <meshStandardMaterial
              color="#1e4e7a"
              emissive={officeLampOn ? '#ffb85c' : '#000000'}
              emissiveIntensity={officeLampOn ? 0.45 : 0}
              roughness={0.78}
              side={THREE.DoubleSide}
            />
          </mesh>
          {officeLampOn && (
            <pointLight position={[-0.08, 0.36, 0.06]} color="#ffc875" intensity={4.5} distance={5.2} decay={1.8} />
          )}
        </group>

        {GAS_BACKROOM_CRATES.map((spec) => (
          <GasDynamicCrate key={spec.id} spec={spec} />
        ))}

        <DroppedLootBodies />
      </group>
    </Physics>
  );
}
