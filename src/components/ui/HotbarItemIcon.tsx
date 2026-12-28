import { HotbarItem } from '../../types/game';
import { CATALOG_BY_ID } from '../../engine/lootSpawner';

/**
 * Render icon minh họa hình dáng 3D stylized & màu sắc thật của từng vật phẩm (không ghi chữ).
 */
export function HotbarItemIcon({ item }: { item: HotbarItem }) {
  const catalogDef = CATALOG_BY_ID[item.defId];
  const shape = catalogDef?.visualShape ?? 'tin_can';
  const main = item.color || '#b55239';
  const accent = item.accentColor || '#dfd0b0';
  const id = item.defId;

  // 1. Nhóm Chai (Nước lọc, Điện giải, Cồn 70°, Chai K-00 nắp đỏ, Chai K-09 nắp xanh)
  if (shape === 'bottle') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <rect x="14" y="3" width="8" height="4" rx="1.5" fill={accent} />
        <path d="M15 7h6l2.5 5v18a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V12L15 7z" fill={main} stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
        <rect x="12.5" y="16" width="11" height="8" fill="#efe7d6" />
        <rect x="12.5" y="16" width="11" height="2" fill={accent} />
        <rect x="12.5" y="22" width="11" height="2" fill={accent} />
        <path d="M14.5 12.5v16" stroke="rgba(255,255,255,0.35)" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  // 2. Lon Nước Ngọt
  if (shape === 'soda_can') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <ellipse cx="18" cy="7" rx="7" ry="2.2" fill="#cbd5e1" />
        <rect x="11" y="7" width="14" height="22" rx="2.5" fill={main} stroke="rgba(255,255,255,0.25)" strokeWidth="0.9" />
        <path d="M11 19c4-4 10-4 14-8v5c-4 4-10 4-14 8v-5z" fill={accent} opacity="0.9" />
        <ellipse cx="18" cy="29" rx="6.8" ry="2" fill="#94a3b8" />
      </svg>
    );
  }

  // 3. Cuộn Băng Keo Vải
  if (shape === 'tape_roll') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <circle cx="18" cy="18" r="12" fill={main} stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
        <circle cx="18" cy="18" r="6.2" fill="#18181b" stroke={accent} strokeWidth="2.4" />
        <path d="M27 25l4 3-2 2-4.5-2.5" fill={main} />
      </svg>
    );
  }

  // 4. Dụng cụ: Xà Beng / Cưa Sắt / Búa Nhổ Đinh
  if (shape === 'tool_bar') {
    if (id.includes('hacksaw')) {
      return (
        <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
          <path d="M8 22v-7h18v5" fill="none" stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M11 21h15" stroke="#e2e8f0" strokeWidth="1.4" strokeDasharray="2 1.2" />
          <rect x="6" y="14" width="4.5" height="11" rx="1.5" fill={main} />
        </svg>
      );
    }
    if (id.includes('crowbar')) {
      return (
        <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
          <path
            d="M9 28L23 11c2-2.5 5.5-2 6.5.5.7 1.8-.3 3.8-2 4.5"
            fill="none"
            stroke={main}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path d="M25.5 9.5c2.2-.8 4.4.4 5 2.4" fill="none" stroke={accent} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M7.5 29.5l3-3.5" stroke={accent} strokeWidth="3.8" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <path d="M10 28L22 14" stroke={main} strokeWidth="4" strokeLinecap="round" />
        <path d="M16 9l10 8-2.5 3-7-5.5c-2-1.5-3.8-1.5-5.5-.5L16 9z" fill={accent} stroke="rgba(255,255,255,0.3)" strokeWidth="0.9" />
      </svg>
    );
  }

  // 5. Đèn Pin Cầm Tay
  if (shape === 'flashlight_prop') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <g transform="rotate(-35 18 18)">
          <rect x="8" y="15" width="14" height="6" rx="1.5" fill={main} stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
          <path d="M22 15l5-2.5v11L22 21z" fill="#475569" />
          <ellipse cx="27.2" cy="18" rx="1.6" ry="5.2" fill={accent} />
        </g>
      </svg>
    );
  }

  // 6. Thanh Ván Gỗ
  if (shape === 'plank') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <g transform="rotate(-28 18 18)">
          <rect x="5" y="13" width="26" height="10" rx="1.5" fill={main} stroke={accent} strokeWidth="1.2" />
          <path d="M8 16.5h20M9 19.8h17" stroke={accent} strokeWidth="1" opacity="0.65" />
          <circle cx="8" cy="18" r="1" fill="#cbd5e1" />
          <circle cx="28" cy="18" r="1" fill="#cbd5e1" />
        </g>
      </svg>
    );
  }

  // 7. Tờ Phiếu / Ghi chú giấy
  if (shape === 'note_sheet') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <path d="M9 5h14l5 5v21H9V5z" fill={main} stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
        <path d="M23 5v5h5" fill="#cbbda0" />
        <path d="M12 14h12M12 18h12M12 22h8" stroke="#524b3e" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="23" cy="25" r="2.8" fill={accent} opacity="0.88" />
      </svg>
    );
  }

  // 8. Gói phẳng: Vỉ Pin AA / Hộp Đinh / Mì Gói & Lương Khô
  if (shape === 'flat_pack') {
    if (id.includes('battery')) {
      return (
        <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
          {[9, 15, 21].map((x) => (
            <g key={x}>
              <rect x={x + 1.2} y="7" width="2.6" height="2" fill="#e2e8f0" />
              <rect x={x} y="9" width="5" height="7" rx="0.8" fill={accent} />
              <rect x={x} y="16" width="5" height="12" rx="0.8" fill={main} />
            </g>
          ))}
        </svg>
      );
    }
    if (id.includes('nail')) {
      return (
        <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
          <rect x="6" y="10" width="24" height="17" rx="2" fill={main} stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
          <rect x="6" y="10" width="24" height="5" rx="1" fill={accent} />
          <path d="M13 20h10M13 18.2v3.6M23 20l2.2 0" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
    // Mì gói / Lương khô
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <path d="M7 9l2-1.5 2 1.5 2-1.5 2 1.5 2-1.5 2 1.5 2-1.5 2 1.5 2-1.5 2 1.5 2-1.5V28l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5V9z" fill={main} stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
        <circle cx="18" cy="18.5" r="5.5" fill={accent} />
        <path d="M14.5 18.5c1.5-1.6 3.2 1.6 4.8 0s2-.8 2.4 0" fill="none" stroke={main} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 9. Hộp đứng: Hộp Thuốc Y Tế / Hộp Thịt Nguội
  if (shape === 'box_tall') {
    const isMed = catalogDef?.category === 'medical';
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
        <rect x="8" y="7" width="20" height="22" rx="2.5" fill={main} stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
        <rect x="8" y="7" width="20" height="5" rx="1.5" fill={accent} />
        {isMed ? (
          <path d="M18 15v9M13.5 19.5h9" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
        ) : (
          <rect x="11" y="15" width="14" height="8" rx="1.5" fill={accent} />
        )}
      </svg>
    );
  }

  // 10. Mặc định: Lon Đồ Hộp Thiếc / Cuộn Băng Gạc Y Tế
  const isGauze = id.includes('gauze');
  const isLow = shape === 'tin_can_low';
  const topY = isLow ? 12 : 8;
  const bodyH = isLow ? 13 : 19;

  return (
    <svg viewBox="0 0 36 36" className="h-9 w-9 drop-shadow">
      <rect x="9.5" y={topY} width="17" height={bodyH} rx="2" fill={main} stroke="rgba(255,255,255,0.25)" strokeWidth="0.9" />
      <rect x="9.5" y={topY + bodyH * 0.25} width="17" height={bodyH * 0.48} fill={isGauze ? '#f8fafc' : accent} />
      {isGauze && (
        <path
          d={`M18 ${topY + 4}v6M15 ${topY + 7}h6`}
          stroke={accent}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
      <ellipse cx="18" cy={topY} rx="8.5" ry="2.4" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.8" />
      <ellipse cx="18" cy={topY + bodyH} rx="8.5" ry="2.2" fill="#94a3b8" />
    </svg>
  );
}
