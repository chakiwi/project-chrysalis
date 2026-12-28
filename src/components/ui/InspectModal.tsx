import { useState } from 'react';
import { AlertTriangle, Eye, PackagePlus, RotateCw, X } from 'lucide-react';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { useSceneLootStore } from '../../store/useSceneLootStore';
import { ClueMetadata } from '../../types/game';

const RARITY_BADGES: Record<string, { text: string; cls: string }> = {
  common: { text: 'PHỔ BIẾN (COMMON)', cls: 'bg-zinc-800 text-zinc-300' },
  uncommon: { text: 'ÍT GẶP (UNCOMMON)', cls: 'bg-sky-500/20 text-sky-300' },
  rare: { text: 'HIẾM / QUAN TRỌNG (RARE)', cls: 'bg-amber-500/20 text-amber-300' },
};

export function InspectModal() {
  const inspectTestItem = useGameStore((s) => s.inspectItem);
  const closeTestInspect = useGameStore((s) => s.closeInspect);
  const openTestInspect = useGameStore((s) => s.openInspect);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);

  const inspectCatalogItem = useSceneLootStore((s) => s.inspectCatalogItem);
  const closeCatalogInspect = useSceneLootStore((s) => s.closeCatalogInspect);
  const openCatalogInspect = useSceneLootStore((s) => s.openCatalogInspect);
  const pickupLootToHotbar = useSceneLootStore((s) => s.pickupLootToHotbar);

  const [yawDeg, setYawDeg] = useState(-14);
  const [tiltBottom, setTiltBottom] = useState(false);

  const active = inspectCatalogItem ?? inspectTestItem;
  if (!active) return null;

  const closeAll = () => { closeTestInspect(); closeCatalogInspect(); };
  const clue: ClueMetadata | undefined = active.clue;
  const isK00 = active.id.includes('k00');
  const isBottle = ('shape' in active && active.shape === 'clue_bottle') || ('visualShape' in active && active.visualShape === 'bottle');
  const isNote = 'visualShape' in active && active.visualShape === 'note_sheet';
  const rarityInfo = 'rarity' in active ? RARITY_BADGES[active.rarity] : RARITY_BADGES.rare;
  const labelTitle = 'labelText' in active && active.labelText ? active.labelText : isK00 ? 'LÔ K-00' : 'LÔ K-09';
  const hoveredInstanceId = hoveredTarget?.payload?.instanceId;
  const canTakeClueToHotbar = Boolean(inspectCatalogItem) && Boolean(hoveredInstanceId) && hoveredTarget?.payload?.itemId === active.id;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl md:flex-row">
        {/* CỘT TRÁI: KHUNG XOAY VẬT PHẨM 3D CẬN CẢNH */}
        <div className="flex flex-col items-center justify-between border-b border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-950 p-6 md:w-5/12 md:border-b-0 md:border-r">
          <div className="flex w-full items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5 font-semibold text-amber-300">
              <Eye className="h-3.5 w-3.5" /> CHẾ ĐỘ SOI CẬN CẢNH
            </span>
            <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${rarityInfo.cls}`}>
              {rarityInfo.text}
            </span>
          </div>

          <div className="my-6 flex h-56 w-full items-center justify-center">
            <div
              className="relative flex flex-col items-center transition-transform duration-300"
              style={{
                transform: `perspective(600px) rotateY(${yawDeg}deg) rotateX(${
                  tiltBottom ? 44 : 8
                }deg)`,
              }}
            >
              {isBottle ? (
                <>
                  <div
                    className="h-5 w-9 rounded-t-md border border-white/20 shadow"
                    style={{ backgroundColor: active.accentColor }}
                  />
                  <div
                    className="h-5 w-7 border-x border-white/15 opacity-80"
                    style={{ backgroundColor: active.color }}
                  />
                  <div
                    className="relative flex h-40 w-24 flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/20 shadow-inner"
                    style={{ backgroundColor: active.color }}
                  >
                    <div
                      className="w-full border-y-4 bg-[#efe8d8] px-2 py-2.5 text-center text-zinc-900 shadow"
                      style={{ borderColor: active.accentColor }}
                    >
                      <div className="font-mono text-sm font-black tracking-wider">{labelTitle}</div>
                      <div className="text-[9px] font-semibold uppercase text-zinc-600">
                        Bạch Dương
                      </div>
                    </div>
                    {isK00 && (
                      <div className="absolute inset-x-2 bottom-1.5 flex flex-col items-center">
                        <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-slate-200/40 via-amber-100/80 to-slate-200/40" />
                        <span className="mt-0.5 font-mono text-[8px] text-amber-100">
                          {tiltBottom ? '★ Lộ rõ lớp cặn bạc dưới đáy' : 'cặn lắng mờ'}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div
                  className={`relative flex flex-col items-center justify-center rounded-xl border border-white/20 p-4 shadow-xl ${
                    isNote ? 'h-44 w-36' : 'h-32 w-32'
                  }`}
                  style={{ backgroundColor: active.color }}
                >
                  <div
                    className="w-full rounded border-y-4 bg-[#efe8d8] px-2 py-2.5 text-center text-zinc-900 shadow"
                    style={{ borderColor: active.accentColor ?? '#d9a441' }}
                  >
                    <div className="font-mono text-sm font-black">{labelTitle}</div>
                    <div className="mt-0.5 text-[9px] font-semibold uppercase text-zinc-600">
                      {'category' in active ? active.category : 'ITEM'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="w-full space-y-2.5">
            <label className="block text-[11px] text-zinc-400">
              Xoay góc quan sát ({yawDeg}°):
              <input
                type="range"
                min={-120}
                max={120}
                value={yawDeg}
                onChange={(e) => setYawDeg(Number(e.target.value))}
                className="mt-1 w-full accent-amber-400"
              />
            </label>
            <button
              type="button"
              onClick={() => setTiltBottom((v) => !v)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              <RotateCw className="h-3.5 w-3.5 text-amber-400" />
              {tiltBottom ? 'Đặt thẳng vật phẩm' : 'Nghiêng 45° soi mặt đáy / mặt sau'}
            </button>
          </div>
        </div>

        {/* CỘT PHẢI: MÔ TẢ VẬT PHẨM & HỒ SƠ MANH MỐI */}
        <div className="flex flex-1 flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                  {clue ? clue.batchCode : `DANH MỤC: ${String(active.category).toUpperCase()}`}
                </span>
                <h2 className="mt-1 text-lg font-bold text-zinc-100">{active.name}</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-300">{active.description}</p>
              </div>
              <button
                type="button"
                onClick={closeAll}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {clue && (
              <>
                <div className="mt-3.5 grid grid-cols-1 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs">
                  <div>
                    <span className="text-zinc-400">Thời điểm / Nguồn: </span>
                    <strong className="text-zinc-200">{clue.manufactureDate}</strong>
                  </div>
                  <div>
                    <span className="text-zinc-400">Dấu hiệu nhận dạng: </span>
                    <strong className="text-zinc-200">{clue.sealColor}</strong>
                  </div>
                </div>

                <ul className="mt-3.5 space-y-1.5 text-xs leading-relaxed text-zinc-200">
                  {clue.observationNotes.map((note, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-amber-400">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{clue.anomalyWarning}</span>
                </div>
              </>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">
            {inspectTestItem &&
              TEST_DB.cluesAndDevices
                .filter((c) => c.category === 'clue_inspect' && c.id !== active.id)
                .map((sib) => (
                  <button
                    key={sib.id}
                    type="button"
                    onClick={() => openTestInspect(sib.id)}
                    className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-zinc-800"
                  >
                    Đối chiếu nhanh {sib.id.includes('k00') ? 'Lô K-00' : 'Lô K-09'} →
                  </button>
                ))}

            {inspectCatalogItem && (isK00 || active.id.includes('k09')) && (
              <button
                type="button"
                onClick={() =>
                  openCatalogInspect(isK00 ? 'clue_water_k09' : 'clue_water_k00')
                }
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-zinc-800"
              >
                Đối chiếu với {isK00 ? 'Lô K-09 (Ngoài kệ)' : 'Lô K-00 (Gầm quầy)'} →
              </button>
            )}

            {canTakeClueToHotbar && hoveredInstanceId && (
              <button
                type="button"
                onClick={() => {
                  if (pickupLootToHotbar(hoveredInstanceId)) closeAll();
                }}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Cất vào Túi đồ
              </button>
            )}

            <button
              type="button"
              onClick={closeAll}
              className="ml-auto rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              Đóng [E / Esc]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
