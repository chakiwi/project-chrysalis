import { Radio, Signal, Volume2, X } from 'lucide-react';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { playRadioTuningBlip } from '../../engine/soundFx';

export function RadioModal() {
  const radioOpen = useGameStore((s) => s.radioOpen);
  const radioFrequency = useGameStore((s) => s.radioFrequency);
  const setRadioFrequency = useGameStore((s) => s.setRadioFrequency);
  const closeRadio = useGameStore((s) => s.closeRadio);

  if (!radioOpen) return null;

  const cfg = TEST_DB.radioConfig;
  const matchedStation = cfg.stations.find(
    (st) => Math.abs(st.frequency - radioFrequency) <= st.tolerance
  );

  const isTarget945 =
    matchedStation && Math.abs(matchedStation.frequency - cfg.targetFreq) < 0.05;

  const signalStrength = matchedStation
    ? Math.max(
        25,
        Math.round(
          (1 - Math.abs(matchedStation.frequency - radioFrequency) / matchedStation.tolerance) *
            100
        )
      )
    : Math.round(8 + ((radioFrequency * 13) % 14));

  const handleTune = (next: number) => {
    const clamped = Math.min(cfg.maxFreq, Math.max(cfg.minFreq, Number(next.toFixed(1))));
    setRadioFrequency(clamped);
    const hitTarget = Math.abs(clamped - cfg.targetFreq) <= 0.25;
    playRadioTuningBlip(hitTarget);
  };

  const dialPercent = ((radioFrequency - cfg.minFreq) / (cfg.maxFreq - cfg.minFreq)) * 100;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-700 bg-zinc-950 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">
                Máy Radio Bán Dẫn National • Thu Sóng FM
              </h2>
              <p className="text-xs text-zinc-400">
                Kéo thanh trượt để rà sóng nội bộ Khu phố 4 (Gợi ý: thử vùng 94.x MHz)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeRadio}
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mặt đồng hồ Analog */}
        <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-900/90 p-4">
          <div className="flex items-baseline justify-between">
            <div className="font-mono text-3xl font-black tracking-tight text-amber-300">
              {radioFrequency.toFixed(1)} <span className="text-sm font-semibold text-zinc-400">MHz</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Signal
                className={`h-4 w-4 ${
                  isTarget945
                    ? 'text-emerald-400'
                    : matchedStation
                      ? 'text-amber-400'
                      : 'text-zinc-600'
                }`}
              />
              <span
                className={`rounded px-2 py-0.5 font-mono font-bold ${
                  isTarget945
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : matchedStation
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {matchedStation ? `BẮT ĐƯỢC SÓNG (${signalStrength}%)` : `NHIỄU TRẮNG (${signalStrength}%)`}
              </span>
            </div>
          </div>

          {/* Thước kim chỉ tần số */}
          <div className="relative mt-4 h-10 w-full overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 px-2">
            <div className="flex h-full items-center justify-between font-mono text-[10px] text-zinc-500">
              <span>88</span>
              <span>92</span>
              <span className="text-amber-400/80 font-bold">94.5</span>
              <span>98</span>
              <span>104</span>
              <span>108</span>
            </div>
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)] transition-all duration-75"
              style={{ left: `calc(${dialPercent}% )` }}
            />
          </div>

          {/* Thanh trượt + nút tinh chỉnh 0.1 MHz */}
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleTune(radioFrequency - 0.1)}
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 font-mono text-xs font-bold text-zinc-200 hover:bg-zinc-700"
            >
              -0.1
            </button>
            <input
              type="range"
              min={cfg.minFreq}
              max={cfg.maxFreq}
              step={0.1}
              value={radioFrequency}
              onChange={(e) => handleTune(Number(e.target.value))}
              className="w-full cursor-pointer accent-amber-400"
            />
            <button
              type="button"
              onClick={() => handleTune(radioFrequency + 0.1)}
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 font-mono text-xs font-bold text-zinc-200 hover:bg-zinc-700"
            >
              +0.1
            </button>
          </div>
        </div>

        {/* Khung giải mã âm thanh / lời thoại */}
        <div
          className={`mt-4 rounded-xl border p-4 transition ${
            isTarget945
              ? 'border-emerald-500/40 bg-emerald-950/25'
              : matchedStation
                ? 'border-amber-500/30 bg-amber-950/15'
                : 'border-zinc-800 bg-zinc-900/40'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
            <Volume2 className="h-4 w-4 text-amber-400" />
            <span>
              {matchedStation ? matchedStation.title : 'Đang thu tiếng sôi nhiễu tĩnh điện FM...'}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-200">
            {matchedStation
              ? matchedStation.transcript
              : '« ...xè... xè... [Không có sóng phát thanh ở tần số này. Hãy kéo chậm thanh trượt qua vùng 90.0 – 95.0 MHz]... »'}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleTune(cfg.targetFreq)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-amber-300 hover:bg-zinc-800"
          >
            Test nhanh mốc 94.5 MHz
          </button>
          <button
            type="button"
            onClick={closeRadio}
            className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
          >
            Đóng Radio [E / Esc]
          </button>
        </div>
      </div>
    </div>
  );
}
