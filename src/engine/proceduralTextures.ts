import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createSeededNoise(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Sinh texture bê tông chia ô gạch bằng ImageData (< 1ms trên CPU, cực nhẹ VRAM cho iGPU).
 */
export function getConcreteTileTextures(repeatCount = 15): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const mapKey = `concrete_map_${repeatCount}`;
  const bumpKey = `concrete_bump_${repeatCount}`;

  if (textureCache.has(mapKey) && textureCache.has(bumpKey)) {
    return {
      map: textureCache.get(mapKey)!,
      bumpMap: textureCache.get(bumpKey)!,
    };
  }

  const size = 256;
  const rand = createSeededNoise(409);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Ghi trực tiếp mảng byte ImageData thay vì hàng nghìn lệnh fillRect
  const cImg = ctx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const cData = cImg.data;
  const bData = bImg.data;

  for (let i = 0; i < cData.length; i += 4) {
    const grain = (rand() - 0.5) * 18;
    const base = 96 + grain;
    cData[i] = base;
    cData[i + 1] = base + 2;
    cData[i + 2] = base + 5;
    cData[i + 3] = 255;

    const bVal = 128 + grain * 2;
    bData[i] = bVal;
    bData[i + 1] = bVal;
    bData[i + 2] = bVal;
    bData[i + 3] = 255;
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Vệt loang nhẹ tự nhiên
  for (let i = 0; i < 12; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 42;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, rand() > 0.5 ? 'rgba(35,38,43,0.14)' : 'rgba(155,162,170,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Đường ron chia ô gạch
  const half = size / 2;
  ctx.strokeStyle = 'rgba(38, 42, 48, 0.62)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  ctx.strokeStyle = 'rgba(48, 52, 58, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  bCtx.strokeStyle = '#303030';
  bCtx.lineWidth = 3;
  bCtx.strokeRect(1, 1, size - 2, size - 2);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatCount, repeatCount);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatCount, repeatCount);

  textureCache.set(mapKey, map);
  textureCache.set(bumpKey, bumpMap);
  return { map, bumpMap };
}

export type SurfaceGrainStyle = 'cardboard' | 'wood' | 'metal' | 'plastic_matte' | 'concrete';

export function getMatteSurfaceTexture(style: SurfaceGrainStyle): THREE.CanvasTexture {
  const key = `surface_${style}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const size = 128;
  const rand = createSeededNoise(style.length * 911);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const rowJitter = style === 'wood' ? (rand() - 0.5) * 24 : 0;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const noise = style === 'wood' ? rowJitter + (rand() - 0.5) * 8 : (rand() - 0.5) * 22;
      const v = Math.min(255, Math.max(185, 228 + noise));
      data[idx] = v;
      data[idx + 1] = style === 'cardboard' || style === 'wood' ? v - 3 : v;
      data[idx + 2] = style === 'cardboard' || style === 'wood' ? v - 7 : v;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = 'rgba(40,35,30,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getBottleLabelTexture(code: string, accentHex: string): THREE.CanvasTexture {
  const key = `bottle_label_${code}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efe8d8';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillRect(0, 108, 256, 20);

  ctx.fillStyle = '#1f2328';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(code, 128, 68);

  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#4c463d';
  ctx.fillText('BẠCH DƯƠNG WATER', 128, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getItemTagTexture(
  label: string,
  accentHex: string
): THREE.CanvasTexture {
  const key = `item_tag_${label}_${accentHex}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(0, 0, 128, 64);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 128, 13);
  ctx.fillRect(0, 53, 128, 11);

  ctx.fillStyle = '#1f2328';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label.slice(0, 10), 64, 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}
