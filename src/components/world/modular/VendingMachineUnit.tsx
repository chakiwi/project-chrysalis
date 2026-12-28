import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { ContainerSlotSpec } from '../../../types/game';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { StaticChunk } from '../../../engine/WorldChunkManager';
import { useGameStore } from '../../../store/useGameStore';
import { useSceneLootStore } from '../../../store/useSceneLootStore';
import { SlotLootNode } from './CatalogItemMesh';

export type VendingTheme = 'red_drink' | 'blue_cold' | 'green_snack' | 'amber_industrial';

const THEME_PALETTE: Record<
  VendingTheme,
  { body: string; trim: string; headerBg: string; headerText: string; sub: string; led: string }
> = {
  red_drink: {
    body: '#9c342b',
    trim: '#3a3f46',
    headerBg: '#b83d30',
    headerText: 'NƯỚC GIẢI KHÁT 24H',
    sub: 'COLD DRINKS • TỰ ĐỘNG',
    led: '#ffe4b5',
  },
  blue_cold: {
    body: '#2a5a82',
    trim: '#353c45',
    headerBg: '#1e699c',
    headerText: 'ĐỒ UỐNG LẠNH 24H',
    sub: 'WATER • SODA • ENERGY',
    led: '#c4ecff',
  },
  green_snack: {
    body: '#2c6b53',
    trim: '#353e3b',
    headerBg: '#23805c',
    headerText: 'SNACK & BÁNH KẸO',
    sub: 'MỞ 24/7 • TỰ PHỤC VỤ',
    led: '#d8ffea',
  },
  amber_industrial: {
    body: '#b56724',
    trim: '#32373e',
    headerBg: '#c7691e',
    headerText: 'TRẠM NƯỚC XƯỞNG',
    sub: 'ĐỒ UỐNG • LƯƠNG KHÔ',
    led: '#ffdfab',
  },
};

const marqueeCache = new Map<string, THREE.CanvasTexture>();

function getVendingMarqueeTexture(theme: VendingTheme): THREE.CanvasTexture {
  if (marqueeCache.has(theme)) return marqueeCache.get(theme)!;
  const pal = THEME_PALETTE[theme];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = pal.headerBg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f2e6cf';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#fff8eb';
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(pal.headerText, 256, 62);

  ctx.fillStyle = '#ffe5a8';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(pal.sub, 256, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  marqueeCache.set(theme, tex);
  return tex;
}

/**
 * Máy Bán Hàng Tự Động Tương Tác (Vending Machine — Stylized Matte Giật Cấp):
 * - Cánh cửa kính trưng bày đóng/mở bằng [E] để lấy hoặc đặt đồ từ 3 tầng x 3 slot (9 slot) bên trong.
 * - Thân vỏ tĩnh bọc StaticChunk tự động gộp vào Chunk 8m giúp mượt 60 FPS trên iGPU.
 */
export function VendingMachineUnit({
  position,
  rotationY = 0,
  slots,
  fixtureId,
  theme = 'blue_cold',
  label = 'Máy Bán Hàng Tự Động 24H',
}: {
  position: [number, number, number];
  rotationY?: number;
  slots: ContainerSlotSpec[];
  fixtureId: string;
  theme?: VendingTheme;
  label?: string;
}) {
  const isOpen = useSceneLootStore((s) => Boolean(s.fixtures[fixtureId]));
  const isHovered = useGameStore((s) => s.hoveredTarget?.id === fixtureId);
  const lightingMode = useGameStore((s) => s.lightingMode);

  const doorGroupRef = useRef<THREE.Group>(null);
  const doorAngle = useRef(0);

  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);
  const marqueeTex = useMemo(() => getVendingMarqueeTexture(theme), [theme]);
  const pal = THEME_PALETTE[theme];

  const w = 1.08;
  const h = 1.94;
  const d = 0.72;
  const glassW = 0.68;
  const glassH = 1.14;
  const isNight = lightingMode === 'night_neon';

  useFrame((_, delta) => {
    const target = isOpen ? -Math.PI * 0.58 : 0;
    doorAngle.current = THREE.MathUtils.damp(doorAngle.current, target, 8.5, Math.min(delta, 0.05));
    if (doorGroupRef.current) {
      doorGroupRef.current.rotation.y = doorAngle.current;
    }
  });

  const emColor = isHovered ? '#5c4626' : '#000000';
  const emInt = isHovered ? 0.5 : 0;

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders={false}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      <StaticChunk>
        {[
          [-w / 2 + 0.1, -d / 2 + 0.1],
          [w / 2 - 0.1, -d / 2 + 0.1],
          [-w / 2 + 0.1, d / 2 - 0.1],
          [w / 2 - 0.1, d / 2 - 0.1],
        ].map(([fx, fz], idx) => (
          <mesh key={idx} position={[fx, 0.025, fz]}>
            <cylinderGeometry args={[0.036, 0.042, 0.05, 8]} />
            <meshStandardMaterial color="#1f2328" roughness={0.92} />
          </mesh>
        ))}

        <mesh position={[0, h / 2 + 0.02, -d / 2 + 0.04]} castShadow receiveShadow>
          <boxGeometry args={[w, h - 0.04, 0.08]} />
          <meshStandardMaterial map={metalTex} color={pal.body} roughness={0.74} metalness={0.32} />
        </mesh>
        <mesh position={[-w / 2 + 0.04, h / 2 + 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, h - 0.04, d]} />
          <meshStandardMaterial map={metalTex} color={pal.body} roughness={0.74} metalness={0.32} />
        </mesh>
        <mesh position={[w / 2 - 0.04, h / 2 + 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, h - 0.04, d]} />
          <meshStandardMaterial map={metalTex} color={pal.body} roughness={0.74} metalness={0.32} />
        </mesh>
        {[-w / 2 + 0.018, w / 2 - 0.018].map((nx, idx) => (
          <mesh key={idx} position={[nx, h / 2 + 0.02, d / 2 - 0.008]}>
            <boxGeometry args={[0.044, h - 0.04, 0.028]} />
            <meshStandardMaterial map={metalTex} color={pal.trim} roughness={0.64} metalness={0.44} />
          </mesh>
        ))}

        <mesh position={[0, 1.83, 0]} castShadow>
          <boxGeometry args={[w + 0.012, 0.22, d + 0.014]} />
          <meshStandardMaterial map={metalTex} color={pal.trim} roughness={0.68} metalness={0.4} />
        </mesh>

        <mesh position={[0, 0.305, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.08, 0.51, d - 0.04]} />
          <meshStandardMaterial map={metalTex} color="#282d33" roughness={0.8} metalness={0.34} />
        </mesh>
        <group position={[-0.11, 0.31, d / 2 - 0.01]}>
          <mesh>
            <boxGeometry args={[0.64, 0.26, 0.032]} />
            <meshStandardMaterial map={metalTex} color="#3a4047" roughness={0.66} metalness={0.44} />
          </mesh>
          <mesh position={[0, 0, 0.008]}>
            <boxGeometry args={[0.56, 0.19, 0.026]} />
            <meshStandardMaterial color="#14171a" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.055, 0.024]}>
            <boxGeometry args={[0.52, 0.024, 0.014]} />
            <meshStandardMaterial map={metalTex} color="#9aa3ac" roughness={0.5} metalness={0.56} />
          </mesh>
        </group>

        <mesh position={[-0.11, 1.14, -d / 2 + 0.095]}>
          <boxGeometry args={[glassW + 0.04, glassH, 0.02]} />
          <meshStandardMaterial color="#20252b" roughness={0.88} />
        </mesh>

        {[0.66, 1.04, 1.42].map((ty, idx) => (
          <group key={idx} position={[-0.11, ty, -0.02]}>
            <mesh receiveShadow>
              <boxGeometry args={[glassW - 0.02, 0.026, d - 0.22]} />
              <meshStandardMaterial map={metalTex} color="#454d56" roughness={0.72} metalness={0.42} />
            </mesh>
            <mesh position={[0, -0.004, (d - 0.22) / 2 + 0.006]}>
              <boxGeometry args={[glassW - 0.02, 0.03, 0.012]} />
              <meshStandardMaterial color="#2a3036" roughness={0.8} />
            </mesh>
          </group>
        ))}

        <group position={[0.375, 1.14, 0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, glassH + 0.02, d - 0.06]} />
            <meshStandardMaterial map={metalTex} color="#2c3138" roughness={0.74} metalness={0.42} />
          </mesh>
          <mesh position={[0, 0.36, (d - 0.06) / 2 + 0.008]}>
            <boxGeometry args={[0.16, 0.075, 0.016]} />
            <meshStandardMaterial color="#16191d" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.22, (d - 0.06) / 2 + 0.01]}>
            <boxGeometry args={[0.14, 0.06, 0.02]} />
            <meshStandardMaterial color="#1f242a" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.02, (d - 0.06) / 2 + 0.008]}>
            <boxGeometry args={[0.16, 0.2, 0.014]} />
            <meshStandardMaterial map={plasticTex} color="#3a4149" roughness={0.78} />
          </mesh>
          {[0.07, 0.02, -0.03].map((by, rIdx) => (
            <mesh key={rIdx} position={[0, by, (d - 0.06) / 2 + 0.018]}>
              <boxGeometry args={[0.12, 0.026, 0.008]} />
              <meshStandardMaterial color="#d9d3c5" roughness={0.82} />
            </mesh>
          ))}
          <mesh position={[0.04, -0.17, (d - 0.06) / 2 + 0.012]}>
            <boxGeometry args={[0.04, 0.06, 0.016]} />
            <meshStandardMaterial map={metalTex} color="#8b949e" roughness={0.54} metalness={0.52} />
          </mesh>
          <mesh position={[-0.03, -0.26, (d - 0.06) / 2 + 0.008]}>
            <boxGeometry args={[0.08, 0.09, 0.016]} />
            <meshStandardMaterial color="#14171a" roughness={0.94} />
          </mesh>
          <mesh position={[0, -0.4, (d - 0.06) / 2 + 0.016]}>
            <boxGeometry args={[0.036, 0.085, 0.02]} />
            <meshStandardMaterial map={metalTex} color="#bfa67a" roughness={0.5} metalness={0.54} />
          </mesh>
        </group>
      </StaticChunk>

      <mesh position={[0, 1.83, d / 2 + 0.012]}>
        <planeGeometry args={[w - 0.1, 0.17]} />
        <meshStandardMaterial
          map={marqueeTex}
          emissiveMap={marqueeTex}
          emissive={pal.led}
          emissiveIntensity={isNight ? 0.95 : 0.35}
          roughness={0.68}
        />
      </mesh>
      {[-0.43, 0.21].map((lx, idx) => (
        <mesh key={idx} position={[lx, 1.14, 0.22]}>
          <boxGeometry args={[0.018, glassH - 0.08, 0.016]} />
          <meshStandardMaterial
            color="#eefaff"
            emissive={pal.led}
            emissiveIntensity={isNight ? 1.15 : 0.55}
          />
        </mesh>
      ))}
      <mesh position={[0.375, 1.5, d / 2 - 0.01 + 0.017]}>
        <planeGeometry args={[0.13, 0.044]} />
        <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={1.0} />
      </mesh>
      <mesh position={[0.375, 1.36, d / 2 - 0.01 + 0.022]}>
        <boxGeometry args={[0.085, 0.012, 0.004]} />
        <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={0.95} />
      </mesh>

      {slots.map((slot) => (
        <SlotLootNode key={slot.slotId} slot={slot} accessible={isOpen} />
      ))}

      <group
        ref={doorGroupRef}
        position={[-0.46, 1.14, d / 2 - 0.02]}
        userData={{
          interactTarget: {
            id: fixtureId,
            label,
            actionHint: `Nhấn [E] để ${isOpen ? 'đóng' : 'mở nắp kính'} ${label}`,
            kind: 'toggle_fixture',
            payload: { fixtureId },
          },
        }}
      >
        <mesh position={[glassW / 2, 0, 0.016]}>
          <boxGeometry args={[glassW - 0.08, glassH - 0.08, 0.018]} />
          <meshStandardMaterial
            color="#b4d9ea"
            transparent
            opacity={0.3}
            roughness={0.2}
            emissive={emColor}
            emissiveIntensity={emInt}
          />
        </mesh>
        {[0.024, glassW - 0.024].map((sx, idx) => (
          <mesh key={`v-${idx}`} position={[sx, 0, 0.018]}>
            <boxGeometry args={[0.048, glassH, 0.036]} />
            <meshStandardMaterial
              map={metalTex}
              color="#383f47"
              roughness={0.6}
              metalness={0.46}
              emissive={emColor}
              emissiveIntensity={emInt * 0.75}
            />
          </mesh>
        ))}
        {[glassH / 2 - 0.024, -glassH / 2 + 0.024].map((sy, idx) => (
          <mesh key={`h-${idx}`} position={[glassW / 2, sy, 0.018]}>
            <boxGeometry args={[glassW, 0.048, 0.036]} />
            <meshStandardMaterial
              map={metalTex}
              color="#383f47"
              roughness={0.6}
              metalness={0.46}
              emissive={emColor}
              emissiveIntensity={emInt * 0.75}
            />
          </mesh>
        ))}
        <mesh position={[glassW - 0.03, 0, 0.048]}>
          <boxGeometry args={[0.022, 0.24, 0.026]} />
          <meshStandardMaterial map={metalTex} color="#c2b08a" roughness={0.5} metalness={0.54} />
        </mesh>
      </group>
    </RigidBody>
  );
}
