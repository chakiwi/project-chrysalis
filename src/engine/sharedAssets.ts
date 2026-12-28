import * as THREE from 'three';

/**
 * Kho Geometry & Material dùng chung (Flyweight Pattern):
 * - Tái sử dụng 1 BufferGeometry đơn vị duy nhất cho hàng trăm vật phẩm trên kệ (giảm 90% bộ nhớ VRAM).
 * - Tái sử dụng MeshStandardMaterial cho mọi bề mặt cùng thuộc tính PBR (giảm mạnh shader state switch).
 */

export const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
export const UNIT_PLANE_GEO = new THREE.PlaneGeometry(1, 1);
export const UNIT_CYL_10_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
export const UNIT_CYL_10_OPEN_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, true);
export const UNIT_CYL_12_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
export const UNIT_CYL_12_OPEN_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, true);
export const UNIT_CONE_NECK_GEO = new THREE.CylinderGeometry(0.24, 0.48, 1, 10);

export const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => {};

const sharedMatCache = new Map<string, THREE.MeshStandardMaterial>();

export interface SharedMatOptions {
  color?: string | number;
  map?: THREE.Texture | null;
  bumpMap?: THREE.Texture | null;
  bumpScale?: number;
  roughness?: number;
  metalness?: number;
  emissive?: string | number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

export function getSharedStandardMaterial(opts: SharedMatOptions): THREE.MeshStandardMaterial {
  const colHex =
    opts.color === undefined
      ? 'ffffff'
      : typeof opts.color === 'number'
        ? opts.color.toString(16).padStart(6, '0')
        : opts.color.replace('#', '').toLowerCase();
  const emHex =
    opts.emissive === undefined
      ? '000000'
      : typeof opts.emissive === 'number'
        ? opts.emissive.toString(16).padStart(6, '0')
        : opts.emissive.replace('#', '').toLowerCase();

  const rough = Number((opts.roughness ?? 0.85).toFixed(2));
  const metal = Number((opts.metalness ?? 0.0).toFixed(2));
  const emInt = Number((opts.emissiveIntensity ?? 0.0).toFixed(2));
  const op = Number((opts.opacity ?? 1.0).toFixed(2));
  const bScale = Number((opts.bumpScale ?? 0.02).toFixed(3));
  const side = opts.side ?? THREE.FrontSide;
  const mapId = opts.map ? opts.map.uuid : 'none';
  const bumpId = opts.bumpMap ? opts.bumpMap.uuid : 'none';

  const key = `${colHex}|${mapId}|${bumpId}|${bScale}|${rough}|${metal}|${emHex}|${emInt}|${opts.transparent ? 1 : 0}|${op}|${side}`;

  let mat = sharedMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: `#${colHex}`,
      map: opts.map ?? null,
      bumpMap: opts.bumpMap ?? null,
      bumpScale: opts.bumpMap ? bScale : 1,
      roughness: rough,
      metalness: metal,
      emissive: `#${emHex}`,
      emissiveIntensity: emInt,
      transparent: Boolean(opts.transparent),
      opacity: op,
      side,
    });
    sharedMatCache.set(key, mat);
  }
  return mat;
}
