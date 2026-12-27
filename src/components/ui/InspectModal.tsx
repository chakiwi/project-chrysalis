import { useState } from 'react';
import { AlertTriangle, Eye, RotateCw, X } from 'lucide-react';
import { TEST_DB, useGameStore } from '../../store/useGameStore';

export function InspectModal() {
  const inspectItem = useGameStore((s) => s.inspectItem);
  const closeInspect = useGameStore((s) => s.closeInspect);
  const openInspect = useGameStore((s) => s.openInspect);

  const [yawDeg, setYawDeg] = useState(-14);
  const [tiltBottom, setTiltBottom] = useState(false);

  if (!inspectItem || !inspectItem.clue) return null;

  const { clue } = inspectItem;
  const isK00 = inspectItem.id.includes('k00');
  const siblingClue = TEST_DB.cluesAndDevices.find(
    (c) => c.category === 'clue_inspect' && c.id !== inspectItem.id
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl md:flex-row">
        {/* CỘT TRÁI: KHUNG SOI VẬT THỂ CẬN CẢNH (XOAY & NGHIÊNG SOI ĐÁY CHAI) */}
        <div className="flex flex-col items-center justify-between border-b border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-950 p-6 md:w-5/12 md:border-b-0 md:border-r">
          <div className="flex w-full items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5 font-semibold text-amber-300">
              <Eye className="h-3.5 w-3.5" /> CHẾ ĐỘ SOI CẬN CẢNH
            </span>
            <span className="font-mono text-[11px]">{isK00 ? 'K-00' : 'K-09'}</span>
          </div>

          {/* Mô hình chai đối chứng xoay góc & nghiêng soi cặn đáy */}
          <div className="my-6 flex h-56 w-full items-center justify-center">
            <div
              className="relative flex flex-col items-center transition-transform duration-300"
              style={{
                transform: `perspective(600px) rotateY(${yawDeg}deg) rotateX(${
                  tiltBottom ? 44 : 6
                }deg)`,
              }}
            >
              {/* Nắp niêm phong */}
              <div
                className="h-5 w-9 rounded-t-md border border-white/20 shadow"
                style={{ backgroundColor: inspectItem.accentColor }}
              />
              {/* Cổ chai */}
              <div
                className="h-5 w-7 border-x border-white/15 opacity-80"
                style={{ backgroundColor: inspectItem.color }}
              />
              {/* Thân chai + Nhãn xoay */}
              <div
                className="relative flex h-40 w-24 flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/20 shadow-inner"
                style={{ backgroundColor: inspectItem.color }}
              >
                <div className="w-full border-y-4 bg-[#efe8d8] px-2 py-2.5 text-center text-zinc-900 shadow"
                  style={{ borderColor: inspectItem.accentColor }}
                >
                  <div className="font-mono text-sm font-black tracking-wider">
                    {isK00 ? 'LÔ K-00' : 'LÔ K-09'}
                  </div>
                  <div className="text-[9px] font-semibold uppercase tracking-tight text-zinc-600">
                    Bạch Dương Water
                  </div>
                  {isK00 && (
                    <div className="mt-1 border-t border-red-800/30 pt-0.5 font-mono text-[8px] font-bold text-red-800">
                      VÀNH ĐAI KÉN • NỘI BỘ
                    </div>
                  )}
                </div>

                {/* Cặn kết tủa ánh bạc dưới đáy chai Lô K-00 */}
                {isK00 && (
                  <div className="absolute bottom-1.5 inset-x-2 flex flex-col items-center">
                    <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-slate-200/40 via-amber-100/80 to-slate-200/40 blur-[0.5px]" />
                    <span className="mt-0.5 text-[8px] font-mono text-amber-100/90">
                      {tiltBottom ? '★ Lộ rõ lớp cặn bạc dưới đáy' : 'cặn lắng mờ'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Điều khiển góc xoay & lật đáy chai */}
          <div className="w-full space-y-2.5">
            <label className="block text-[11px] text-zinc-400">
              Xoay thân chai ({yawDeg}°):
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
              {tiltBottom ? 'Đặt thẳng thân chai' : 'Nghiêng 45° soi cặn đáy chai'}
            </button>
          </div>
        </div>

        {/* CỘT PHẢI: GHI CHÚ TRINH THÁM & ĐỐI CHIẾU */}
        <div className="flex flex-1 flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                  {clue.batchCode}
                </span>
                <h2 className="mt-1 text-lg font-bold text-zinc-100">{inspectItem.name}</h2>
                <p className="text-xs text-zinc-400">{clue.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={closeInspect}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs">
              <div>
                <span className="text-zinc-400">Giờ đóng chai: </span>
                <strong className="text-zinc-200">{clue.manufactureDate}</strong>
              </div>
              <div>
                <span className="text-zinc-400">Đặc điểm nắp: </span>
                <strong className="text-zinc-200">{clue.sealColor}</strong>
              </div>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Ghi nhận quan sát cận cảnh:
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-200">
                {clue.observationNotes.map((note, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-amber-400">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{clue.anomalyWarning}</span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-zinc-800 pt-3">
            {siblingClue && (
              <button
                type="button"
                onClick={() => openInspect(siblingClue.id)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-zinc-800"
              >
                Đối chiếu nhanh với {siblingClue.id.includes('k00') ? 'Lô K-00' : 'Lô K-09'} →
              </button>
            )}
            <button
              type="button"
              onClick={closeInspect}
              className="ml-auto rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              Đặt xuống [E / Esc]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
