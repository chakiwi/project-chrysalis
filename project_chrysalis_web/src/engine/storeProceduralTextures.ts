import * as THREE from 'three';

const customTexCache = new Map<string, THREE.CanvasTexture>();

function createSeededRngLocal(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * 1. Texture Sàn Đặc Trưng Cho 3 Cửa Tiệm:
 * - 'porcelain_white': Gạch men trắng sáng bóng nhẹ của Hiệu Thuốc
 * - 'concrete_stained': Sàn bê tông xám loang dầu, vệt bụi xưởng VLXD
 * - 'minimart_checker': Gạch sáng caro kem - xám nhạt sạch sẽ của Siêu Thị Mini
 */
export type CustomFloorStyle = 'porcelain_white' | 'concrete_stained' | 'minimart_checker';

export function getCustomFloorTexture(
  style: CustomFloorStyle,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const key = `floor_${style}_${repeatX}_${repeatY}`;
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRngLocal(style.length * 1307);

  if (style === 'porcelain_white') {
    ctx.fillStyle = '#e5efec';
    ctx.fillRect(0, 0, size, size);

    // Vân đá cẩm thạch mờ tinh tế
    ctx.strokeStyle = 'rgba(165, 190, 182, 0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      const sx = rand() * size;
      const sy = rand() * size;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 40, sy - 25, sx + 85, sy + 20);
      ctx.stroke();
    }

    // Đường ron gạch mảnh sáng sạch
    const half = size / 2;
    ctx.strokeStyle = 'rgba(140, 162, 156, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();
  } else if (style === 'concrete_stained') {
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = (rand() - 0.5) * 28;
      const base = 104 + g;
      d[i] = base + 2;
      d[i + 1] = base + 1;
      d[i + 2] = base - 2;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    // Vết loang xi măng, vệt dầu máy & vết bánh xe rùa
    for (let i = 0; i < 18; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 16 + rand() * 54;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      const isDarkOil = rand() > 0.45;
      grad.addColorStop(0, isDarkOil ? 'rgba(38, 35, 30, 0.34)' : 'rgba(155, 148, 135, 0.24)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Vết nứt sàn xưởng nhỏ
    ctx.strokeStyle = 'rgba(42, 40, 38, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(24, 40);
    ctx.lineTo(78, 92);
    ctx.lineTo(132, 86);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(48, 48, 48, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
  } else {
    // minimart_checker: Gạch caro sáng hiện đại (kem sáng & xanh xám nhạt)
    const half = size / 2;
    ctx.fillStyle = '#EAE6DF';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#D5DCE2';
    ctx.fillRect(0, 0, half, half);
    ctx.fillRect(half, half, half, half);

    // Chấm hạt terrazzo cực nhẹ
    ctx.fillStyle = 'rgba(120, 130, 140, 0.16)';
    for (let i = 0; i < 90; i++) {
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }

    ctx.strokeStyle = 'rgba(130, 136, 142, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

/**
 * 2. Vạch sơn cảnh báo Sọc Vàng - Đen cho khung cửa xưởng VLXD
 */
export function getHazardStripeTexture(repeatY = 4): THREE.CanvasTexture {
  const key = `hazard_stripes_${repeatY}`;
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e0a92b';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#1f2326';
  for (let offset = -128; offset < 256; offset += 64) {
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + 32, 0);
    ctx.lineTo(offset - 32, 128);
    ctx.lineTo(offset - 64, 128);
    ctx.closePath();
    ctx.fill();
  }

  // Lớp bụi xước nhẹ cho hợp chất xưởng cũ
  ctx.fillStyle = 'rgba(60, 52, 42, 0.14)';
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

/**
 * 3. Texture Tôn Sóng (Corrugated Metal) cho mặt tiền & mái hiên Tiệm VLXD
 */
export function getCorrugatedMetalTexture(
  baseHex = '#5d666e',
  rusty = false,
  repeatX = 6,
  repeatY = 2
): THREE.CanvasTexture {
  const key = `corrugated_${baseHex}_${rusty}_${repeatX}_${repeatY}`;
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRngLocal(773);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Các rãnh sóng tôn dọc
  const ribWidth = 16;
  for (let x = 0; x < 256; x += ribWidth) {
    const grad = ctx.createLinearGradient(x, 0, x + ribWidth, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.34)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, ribWidth, 256);
  }

  if (rusty) {
    for (let i = 0; i < 16; i++) {
      const rx = rand() * 256;
      const ry = rand() * 256;
      const rr = 12 + rand() * 34;
      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
      g.addColorStop(0, 'rgba(138, 66, 34, 0.42)');
      g.addColorStop(1, 'rgba(138, 66, 34, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

/**
 * 4. Biển hiệu ngang lớn chuyên biệt cho từng cửa tiệm
 */
export function getPharmacyBannerTexture(): THREE.CanvasTexture {
  const key = 'pharmacy_main_gpp_banner';
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Nền trắng sạch y tế + dải xanh lá chuẩn GPP
  ctx.fillStyle = '#f3fbf8';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = '#13825c';
  ctx.fillRect(0, 0, 1024, 30);
  ctx.fillStyle = '#0e6346';
  ctx.fillRect(0, 184, 1024, 72);

  // Khung viền xanh ngọc
  ctx.strokeStyle = '#1aa374';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 236);

  // Biểu tượng Chữ Thập Y Tế Xanh bên trái
  ctx.fillStyle = '#e3f5ee';
  ctx.beginPath();
  ctx.arc(110, 108, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#13825c';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#129468';
  ctx.fillRect(92, 62, 36, 92);
  ctx.fillRect(64, 90, 92, 36);

  // Dòng chữ chính sắc nét
  ctx.fillStyle = '#0d593f';
  ctx.font = '900 50px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NHÀ THUỐC BẠCH DƯƠNG', 575, 102);

  ctx.fillStyle = '#198762';
  ctx.font = 'bold 31px sans-serif';
  ctx.fillText('ĐẠT CHUẨN GPP  •  DƯỢC PHẨM & VẬT TƯ Y TẾ', 575, 154);

  // Dải chân
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('TƯ VẤN ĐƠN THUỐC  •  SƠ CỨU  •  THIẾT BỊ Y TẾ GIA ĐÌNH  •  SỐ 22 KHU PHỐ 4', 512, 229);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  customTexCache.set(key, tex);
  return tex;
}

export function getPharmacyCrossTexture(): THREE.CanvasTexture {
  const key = 'pharmacy_green_cross_box';
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f523b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#63f5c4';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 232, 232);

  // Chữ thập phát sáng
  ctx.fillStyle = '#22e39e';
  ctx.fillRect(96, 36, 64, 184);
  ctx.fillRect(36, 96, 184, 64);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GPP', 128, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

export function getHardwareBannerTexture(): THREE.CanvasTexture {
  const key = 'hardware_weathered_tin_banner';
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRngLocal(902);

  // Nền tôn sơn vàng kem cũ bụi bặm
  ctx.fillStyle = '#dfd0b0';
  ctx.fillRect(0, 0, 1024, 256);

  // Gân sóng tôn mờ phía sau chữ
  for (let x = 0; x < 1024; x += 32) {
    ctx.fillStyle = 'rgba(50, 42, 32, 0.07)';
    ctx.fillRect(x, 0, 14, 256);
  }

  // Dải đầu cam đất rỉ & dải chân xám thép đậm
  ctx.fillStyle = '#b5461f';
  ctx.fillRect(0, 0, 1024, 38);
  ctx.fillStyle = '#232a30';
  ctx.fillRect(0, 178, 1024, 78);

  // Sọc cảnh báo vàng đen ở hai góc dải chân
  ctx.fillStyle = '#e0a92b';
  ctx.fillRect(16, 190, 96, 54);
  ctx.fillRect(912, 190, 96, 54);
  ctx.fillStyle = '#1f2326';
  ctx.font = '900 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SỐ 18', 64, 226);
  ctx.fillText('KP.04', 960, 226);

  // Chữ chính to, đậm chất biển hiệu cơ khí
  ctx.fillStyle = '#8f2913';
  ctx.font = '900 54px sans-serif';
  ctx.fillText('VLXD & KIM KHÍ MINH TÂM', 512, 108);

  ctx.fillStyle = '#262c33';
  ctx.font = '900 30px sans-serif';
  ctx.fillText('XI MĂNG  •  GẠCH ĐÁ  •  VÁN GỖ  •  ỐNG NƯỚC PVC', 512, 156);

  ctx.fillStyle = '#f5c249';
  ctx.font = '900 34px sans-serif';
  ctx.fillText('SẮT THÉP  -  SƠN  -  DỤNG CỤ CƠ KHÍ', 512, 229);

  // Vài vệt rỉ sét đinh tán góc biển tôn
  for (const [rx, ry] of [
    [24, 24],
    [1000, 24],
    [24, 232],
    [1000, 232],
    [512, 20],
  ]) {
    ctx.fillStyle = 'rgba(110, 48, 22, 0.5)';
    ctx.beginPath();
    ctx.arc(rx, ry + 8, 12 + rand() * 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c4045';
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  customTexCache.set(key, tex);
  return tex;
}

export function getMiniMartBannerTexture(): THREE.CanvasTexture {
  const key = 'minimart_24h_brand_banner';
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Nền trắng sáng hộp đèn chuỗi cửa hàng tiện lợi
  ctx.fillStyle = '#f7faff';
  ctx.fillRect(0, 0, 1024, 256);

  // 3 Dải sọc thương hiệu nổi bật: Xanh Dương - Cam - Xanh Lá
  ctx.fillStyle = '#1554a6';
  ctx.fillRect(0, 0, 1024, 26);
  ctx.fillStyle = '#eb6b1c';
  ctx.fillRect(0, 26, 1024, 16);
  ctx.fillStyle = '#1554a6';
  ctx.fillRect(0, 186, 1024, 70);

  // Huy hiệu "24H" tròn cam-xanh nổi bật bên trái
  ctx.fillStyle = '#eb6b1c';
  ctx.beginPath();
  ctx.arc(118, 114, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('24H', 118, 128);

  // Tên biển hiệu lớn
  ctx.fillStyle = '#103c78';
  ctx.font = '900 54px sans-serif';
  ctx.fillText('MINI MART 24H - BÁCH HÓA TỔNG HỢP', 588, 118);

  ctx.fillStyle = '#d95a11';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('MỞ CỬA SUỐT NGÀY ĐÊM  •  ĐỒ ĂN NHANH & CÀ PHÊ NÓNG', 588, 162);

  ctx.fillStyle = '#ffe596';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('THỰC PHẨM  •  ĐỒ UỐNG LẠNH  •  NHU YẾU PHẨM  •  ĐÔNG LẠNH', 512, 231);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  customTexCache.set(key, tex);
  return tex;
}

/**
 * 5. Decal cửa kính, Poster y tế, Poster khuyến mãi Siêu thị & Biển treo trần phân khu
 */
export function getPosterOrDecalTexture(
  id: string,
  header: string,
  mainText: string,
  subText: string,
  bgHex: string,
  accentHex: string,
  badgeText?: string
): THREE.CanvasTexture {
  const key = `poster_${id}`;
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 68);
  ctx.fillRect(0, 336, 256, 48);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 368);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(header, 128, 44);

  if (badgeText) {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(128, 150, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8dc';
    ctx.font = '900 40px sans-serif';
    ctx.fillText(badgeText, 128, 164);
  }

  ctx.fillStyle = '#18242b';
  ctx.font = '900 28px sans-serif';
  ctx.fillText(mainText, 128, badgeText ? 252 : 178);

  ctx.fillStyle = '#394852';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subText, 128, badgeText ? 296 : 230);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('KHU PHỐ BẠCH DƯƠNG', 128, 366);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

export function getPharmacyDoorDecalTexture(): THREE.CanvasTexture {
  const key = 'pharmacy_door_hours_decal';
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(240, 250, 246, 0.94)';
  ctx.fillRect(12, 12, 232, 232);
  ctx.strokeStyle = '#14825c';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 224, 224);

  // Chữ thập xanh ở trên
  ctx.fillStyle = '#148f64';
  ctx.fillRect(112, 34, 32, 84);
  ctx.fillRect(86, 60, 84, 32);

  ctx.fillStyle = '#0d543c';
  ctx.font = '900 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GIỜ MỞ CỬA', 128, 152);

  ctx.fillStyle = '#167a58';
  ctx.font = '900 28px monospace';
  ctx.fillText('07:00 - 22:00', 128, 188);

  ctx.fillStyle = '#2d4a40';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('ĐẠT CHUẨN GPP', 128, 222);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

export function getHangingSignTexture(
  code: string,
  title: string,
  accentHex: string
): THREE.CanvasTexture {
  const key = `hanging_aisle_${code}_${title}`;
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2838';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 110, 128);
  ctx.fillRect(0, 114, 512, 14);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(code, 55, 78);

  ctx.fillStyle = '#f5f8fc';
  ctx.font = '900 42px sans-serif';
  ctx.fillText(title, 310, 78);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

/**
 * 6. Texture Bảng lỗ treo dụng cụ (Pegboard) & Màn hình CCTV 4 kênh kho sau
 */
export function getPegboardTexture(): THREE.CanvasTexture {
  const key = 'hardware_pegboard_holes';
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6e553e';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#3d3024';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);

  ctx.fillStyle = '#292018';
  for (let y = 14; y < 118; y += 12) {
    for (let x = 14; x < 246; x += 12) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}

export function getCctvScreenTexture(): THREE.CanvasTexture {
  const key = 'minimart_cctv_quad_screen';
  if (customTexCache.has(key)) return customTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e171f';
  ctx.fillRect(0, 0, 256, 160);

  const cams = [
    { x: 4, y: 4, label: 'CAM 01 - CỬA CHÍNH', ok: true },
    { x: 130, y: 4, label: 'CAM 02 - DÃY KỆ', ok: true },
    { x: 4, y: 82, label: 'CAM 03 - KHO LẠNH', ok: false },
    { x: 130, y: 82, label: 'CAM 04 - HẺM SAU', ok: false },
  ];

  cams.forEach((c) => {
    ctx.fillStyle = c.ok ? '#1c333b' : '#1b1e24';
    ctx.fillRect(c.x, c.y, 122, 74);

    if (c.ok) {
      // Phác họa dãy kệ xanh xám của camera an ninh
      ctx.fillStyle = '#2e515c';
      ctx.fillRect(c.x + 18, c.y + 24, 28, 42);
      ctx.fillRect(c.x + 68, c.y + 24, 28, 42);
    } else {
      ctx.fillStyle = '#d9483b';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NO SIGNAL', c.x + 61, c.y + 44);
    }

    ctx.fillStyle = '#8ef5c8';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(c.label, c.x + 6, c.y + 14);
  });

  // Đường chia 4 kênh
  ctx.strokeStyle = '#3f5866';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 160);
  ctx.moveTo(0, 80);
  ctx.lineTo(256, 80);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  customTexCache.set(key, tex);
  return tex;
}
