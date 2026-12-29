import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { useGameStore } from '../../../store/useGameStore';

const bannerTexCache = new Map<string, THREE.CanvasTexture>();
const bladeTexCache = new Map<string, THREE.CanvasTexture>();

export interface PrefabSignageConfig {
  id: string;
  badgeTop: string;
  badgeMain: string;
  title: string;
  subtitle: string;
  bladeTitle: string;
  bgHex: string;
  headerHex: string;
  footerHex: string;
  frameHex: string;
  bannerWidth?: number;
  frontZ: number;
  pillarHalfSpan: number;
  standeeX?: number;
}

function createMainSignTexture(cfg: PrefabSignageConfig): THREE.CanvasTexture {
  if (bannerTexCache.has(cfg.id)) return bannerTexCache.get(cfg.id)!;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = cfg.bgHex;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = cfg.headerHex;
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillStyle = cfg.footerHex;
  ctx.fillRect(0, 184, 1024, 72);

  ctx.strokeStyle = '#d99b38';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 1000, 232);

  ctx.fillStyle = cfg.headerHex;
  ctx.fillRect(34, 52, 156, 114);
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.badgeTop, 112, 88);
  ctx.font = '900 42px monospace';
  ctx.fillText(cfg.badgeMain, 112, 142);

  ctx.fillStyle = '#182220';
  ctx.font = '900 58px sans-serif';
  ctx.fillText(cfg.title, 590, 132);

  ctx.fillStyle = '#ffebad';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(cfg.subtitle, 512, 229);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  bannerTexCache.set(cfg.id, tex);
  return tex;
}

function createBladeTexture(cfg: PrefabSignageConfig): THREE.CanvasTexture {
  if (bladeTexCache.has(cfg.id)) return bladeTexCache.get(cfg.id)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = cfg.footerHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#f2be5c';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = cfg.headerHex;
  ctx.fillRect(24, 24, 208, 58);

  ctx.fillStyle = '#fff7e6';
  ctx.font = '900 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.bladeTitle, 128, 63);

  ctx.fillStyle = '#ffe59c';
  ctx.font = '900 56px monospace';
  ctx.fillText(cfg.badgeMain, 128, 148);

  ctx.fillStyle = '#e8f0ec';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText('BẠCH DƯƠNG', 128, 206);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  bladeTexCache.set(cfg.id, tex);
  return tex;
}

export function PrefabStoreSignage({ config }: { config: PrefabSignageConfig }) {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const isNight = lightingMode === 'night_neon';

  const mainTex = useMemo(() => createMainSignTexture(config), [config]);
  const bladeTex = useMemo(() => createBladeTexture(config), [config]);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const bw = config.bannerWidth ?? 8.8;
  const fz = config.frontZ;
  const pxSpan = config.pillarHalfSpan;
  const glow = isNight ? 1.15 : 0.42;

  return (
    <group>
      {[-pxSpan, pxSpan].map((px, idx) => (
        <mesh key={idx} position={[px, 1.85, fz + 0.16]} castShadow>
          <boxGeometry args={[0.16, 3.7, 0.16]} />
          <meshStandardMaterial map={metalTex} color="#343a40" roughness={0.75} metalness={0.42} />
        </mesh>
      ))}
      {[-bw * 0.42, -bw * 0.14, bw * 0.14, bw * 0.42].map((bx, idx) => (
        <mesh key={idx} position={[bx, 3.35, fz + 0.4]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.78]} />
          <meshStandardMaterial map={metalTex} color="#3b4148" roughness={0.74} metalness={0.45} />
        </mesh>
      ))}

      <group position={[0, 3.38, fz + 0.8]} rotation={[0.11, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[bw, 1.18, 0.22]} />
          <meshStandardMaterial map={metalTex} color={config.frameHex} roughness={0.72} metalness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.116]}>
          <planeGeometry args={[bw - 0.24, 1.0]} />
          <meshStandardMaterial
            map={mainTex}
            emissiveMap={mainTex}
            emissive="#ffe4ad"
            emissiveIntensity={glow}
            roughness={0.65}
          />
        </mesh>
      </group>

      {/* Biển vẫy hộp đèn 2 mặt nhô ra vỉa hè */}
      <group position={[-pxSpan - 0.42, 2.38, fz + 0.62]}>
        <mesh position={[0.24, 0, -0.2]}>
          <boxGeometry args={[0.5, 0.08, 0.08]} />
          <meshStandardMaterial map={metalTex} color="#343a40" roughness={0.75} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[0.14, 0.78, 0.78]} />
          <meshStandardMaterial color={config.frameHex} roughness={0.74} />
        </mesh>
        {[-0.075, 0.075].map((ox, idx) => (
          <mesh
            key={idx}
            position={[ox, 0, 0]}
            rotation={[0, idx === 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
          >
            <planeGeometry args={[0.7, 0.7]} />
            <meshStandardMaterial
              map={bladeTex}
              emissiveMap={bladeTex}
              emissive="#ffe4ad"
              emissiveIntensity={glow}
              roughness={0.68}
            />
          </mesh>
        ))}
      </group>

      {/* Hộp đèn đứng dưới vỉa hè */}
      <RigidBody
        type="fixed"
        position={[config.standeeX ?? 1.8, 0, fz + 1.05]}
        rotation={[0, -0.2, 0]}
        colliders={false}
      >
        <CuboidCollider args={[0.38, 0.56, 0.22]} position={[0, 0.56, 0]} />
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[0.78, 0.1, 0.46]} />
          <meshStandardMaterial map={metalTex} color="#2f343a" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[0.72, 1.02, 0.14]} />
          <meshStandardMaterial color={config.frameHex} roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.64, 0.075]}>
          <planeGeometry args={[0.64, 0.88]} />
          <meshStandardMaterial
            map={bladeTex}
            emissiveMap={bladeTex}
            emissive="#ffe4ad"
            emissiveIntensity={glow}
            roughness={0.68}
          />
        </mesh>
      </RigidBody>
    </group>
  );
}
