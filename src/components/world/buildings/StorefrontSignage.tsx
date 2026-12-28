import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import { useGameStore } from '../../../store/useGameStore';

let cachedMainBannerTex: THREE.CanvasTexture | null = null;
let cachedBladeSignTex: THREE.CanvasTexture | null = null;

function getMainStoreSignTexture(): THREE.CanvasTexture {
  if (cachedMainBannerTex) return cachedMainBannerTex;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Nền hộp đèn vàng kem ấm phong cách tiệm tạp hóa khu phố
  ctx.fillStyle = '#f6ebd2';
  ctx.fillRect(0, 0, 1024, 256);

  // Khung viền đỏ cam & dải chân xanh cổ vịt đậm
  ctx.fillStyle = '#b93c2b';
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillStyle = '#1f5c48';
  ctx.fillRect(0, 184, 1024, 72);

  ctx.strokeStyle = '#d99b38';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 1000, 232);

  // Huy hiệu "SỐ 14" nổi bật bên trái
  ctx.fillStyle = '#b93c2b';
  ctx.fillRect(36, 54, 150, 112);
  ctx.fillStyle = '#fff5e0';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KHU PHỐ 4', 111, 90);
  ctx.font = '900 44px monospace';
  ctx.fillText('SỐ 14', 111, 144);

  // Dòng chữ chính lớn, sắc nét
  ctx.fillStyle = '#1b2421';
  ctx.font = '900 66px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TẠP HÓA BẠCH DƯƠNG', 585, 134);

  // Dòng chữ phụ trên dải nền xanh
  ctx.fillStyle = '#ffe59e';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('THỰC PHẨM KHÔ  •  NƯỚC GIẢI KHÁT  •  VẬT TƯ ĐỜI SỐNG', 512, 230);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedMainBannerTex = tex;
  return tex;
}

function getBladeSignTexture(): THREE.CanvasTexture {
  if (cachedBladeSignTex) return cachedBladeSignTex;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e5945';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#f2be5c';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = '#b93c2b';
  ctx.fillRect(24, 24, 208, 56);

  ctx.fillStyle = '#fff5dc';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TẠP HÓA', 128, 63);

  ctx.fillStyle = '#ffe49c';
  ctx.font = '900 62px monospace';
  ctx.fillText('SỐ 14', 128, 148);

  ctx.fillStyle = '#e8efe9';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('BẠCH DƯƠNG', 128, 206);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBladeSignTex = tex;
  return tex;
}

/**
 * Tổ hợp Biển Hiệu Mặt Tiền Nổi Bật:
 * 1. Biển hộp đèn lớn (8.4m) gắn trên giàn khung thép nhô hẳn ra phía trước (Z = 6.72), tự phát sáng ấm.
 * 2. Biển vẫy hộp đèn vuông 2 mặt nhô ra vỉa hè ở trụ góc trái.
 * 3. Bảng hiệu hộp đèn chữ A đặt dưới vỉa hè bên phải cửa cuốn để góc 3/4 nhìn sát đất vẫn nổi bật.
 */
export function StorefrontSignage() {
  const lightingMode = useGameStore((s) => s.lightingMode);
  const isNight = lightingMode === 'night_neon';

  const mainSignTex = useMemo(() => getMainStoreSignTexture(), []);
  const bladeTex = useMemo(() => getBladeSignTexture(), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);

  const glowIntensity = isNight ? 1.15 : 0.42;

  return (
    <group>
      {/* 1. HAI TRỤ THÉP GÓC & TAY ĐÒN ĐỠ ĐƯA BIỂN HIỆU CHÍNH NHÔ HẲN RA NGOÀI (Z = 6.72) */}
      {[-4.88, 4.88].map((px, idx) => (
        <mesh key={idx} position={[px, 1.85, 6.08]} castShadow>
          <boxGeometry args={[0.16, 3.7, 0.16]} />
          <meshStandardMaterial map={metalTex} color="#343a40" roughness={0.75} metalness={0.42} />
        </mesh>
      ))}
      {[-4.2, -1.4, 1.4, 4.2].map((bx, idx) => (
        <mesh key={idx} position={[bx, 3.35, 6.32]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.78]} />
          <meshStandardMaterial map={metalTex} color="#3b4148" roughness={0.74} metalness={0.45} />
        </mesh>
      ))}

      {/* HỘP ĐÈN BIỂN HIỆU CHÍNH CỠ LỚN (Hơi nghiêng nhẹ xuống vỉa hè để nhìn rõ từ cả FPS và 3/4) */}
      <group position={[0, 3.38, 6.72]} rotation={[0.11, 0, 0]}>
        {/* Khung vỏ thép hộp đèn */}
        <mesh castShadow>
          <boxGeometry args={[8.6, 1.16, 0.22]} />
          <meshStandardMaterial map={metalTex} color="#8c3327" roughness={0.7} metalness={0.3} />
        </mesh>
        {/* Mặt biển hiệu phát sáng hộp đèn */}
        <mesh position={[0, 0, 0.116]}>
          <planeGeometry args={[8.36, 0.98]} />
          <meshStandardMaterial
            map={mainSignTex}
            emissiveMap={mainSignTex}
            emissive="#ffe2a8"
            emissiveIntensity={glowIntensity}
            roughness={0.65}
          />
        </mesh>
        {/* 3 Đèn pha cổ ngỗng rọi mặt biển */}
        {[-2.8, 0, 2.8].map((lx, idx) => (
          <group key={idx} position={[lx, 0.64, 0.24]}>
            <mesh position={[0, 0, -0.14]}>
              <boxGeometry args={[0.05, 0.05, 0.32]} />
              <meshStandardMaterial map={metalTex} color="#2c3138" roughness={0.7} />
            </mesh>
            <mesh>
              <coneGeometry args={[0.12, 0.14, 10]} />
              <meshStandardMaterial
                color="#323840"
                emissive="#ffd485"
                emissiveIntensity={isNight ? 0.9 : 0.2}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* 2. BIỂN VẪY HỘP ĐÈN 2 MẶT NHÔ RA VỈA HÈ Ở CỘT TRÁI */}
      <group position={[-5.32, 2.38, 6.55]}>
        <mesh position={[0.26, 0, -0.22]}>
          <boxGeometry args={[0.52, 0.08, 0.08]} />
          <meshStandardMaterial map={metalTex} color="#343a40" roughness={0.75} metalness={0.4} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[0.14, 0.78, 0.78]} />
          <meshStandardMaterial color="#b88935" roughness={0.72} />
        </mesh>
        {/* Mặt ngoài (-X) & Mặt trong (+X) đều phát sáng */}
        <mesh position={[-0.075, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.7, 0.7]} />
          <meshStandardMaterial
            map={bladeTex}
            emissiveMap={bladeTex}
            emissive="#ffe2a8"
            emissiveIntensity={glowIntensity}
            roughness={0.68}
          />
        </mesh>
        <mesh position={[0.075, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.7, 0.7]} />
          <meshStandardMaterial
            map={bladeTex}
            emissiveMap={bladeTex}
            emissive="#ffe2a8"
            emissiveIntensity={glowIntensity}
            roughness={0.68}
          />
        </mesh>
      </group>

      {/* 3. BẢNG HỘP ĐÈN ĐỨNG VỈA HÈ (Ngay bên phải lối cửa cuốn — luôn nổi bật ở góc nhìn 3/4) */}
      <RigidBody type="fixed" position={[0.95, 0, 6.95]} rotation={[0, -0.22, 0]} colliders={false}>
        <CuboidCollider args={[0.38, 0.56, 0.22]} position={[0, 0.56, 0]} />
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[0.78, 0.1, 0.46]} />
          <meshStandardMaterial map={metalTex} color="#2f343a" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[0.72, 1.02, 0.14]} />
          <meshStandardMaterial color="#8c3327" roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.64, 0.075]}>
          <planeGeometry args={[0.64, 0.88]} />
          <meshStandardMaterial
            map={bladeTex}
            emissiveMap={bladeTex}
            emissive="#ffe2a8"
            emissiveIntensity={glowIntensity}
            roughness={0.68}
          />
        </mesh>
      </RigidBody>
    </group>
  );
}
