import { useEffect, useState } from 'react';
import { Camera, Flashlight, Gauge, Moon, Package, Sun } from 'lucide-react';
import { GraphicsQuality } from '../../types/game';
import { TEST_DB, useGameStore } from '../../store/useGameStore';
import { useSceneLootStore } from '../../store/useSceneLootStore';
import { SceneAndLootDebugPanel } from './SceneAndLootDebugPanel';
import { HotbarItemIcon } from './HotbarItemIcon';

const HUD_TITLES: Record<string, { badge: string; title: string }> = {
  test_gym: { badge: 'GĐ1', title: 'Khu Phố Kín — Test Gym' },
  grocery_store: { badge: 'GĐ2A', title: 'Prefab #1 — Tiệm Tạp Hóa' },
  hardware_store: { badge: 'GĐ2B', title: 'Prefab #2 — Tiệm Vật Liệu' },
  pharmacy_store: { badge: 'GĐ2B', title: 'Prefab #3 — Hiệu Thuốc Tây' },
  mini_mart: { badge: 'GĐ2B', title: 'Prefab #4 — Siêu Thị Mini' },
  gas_station: { badge: 'GĐ2C', title: 'Prefab #5 — Trạm Xăng 24H' },
};

export function DebugHudAndHotbar() {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const fps = useGameStore((s) => s.fps);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const perfStats = useGameStore((s) => s.perfStats);
  const hoveredTarget = useGameStore((s) => s.hoveredTarget);
  const heldDynamicId = useGameStore((s) => s.heldDynamicId);
  const hotbar = useGameStore((s) => s.hotbar);
  const selectedSlot = useGameStore((s) => s.selectedSlot);
  const statusToast = useGameStore((s) => s.statusToast);
  const inspectItem = useGameStore((s) => s.inspectItem);
  const inspectCatalogItem = useSceneLootStore((s) => s.inspectCatalogItem);
  const activeScene = useSceneLootStore((s) => s.activeScene);
  const radioOpen = useGameStore((s) => s.radioOpen);
  const chestOpenId = useGameStore((s) => s.chestOpenId);

  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const toggleLightingMode = useGameStore((s) => s.toggleLightingMode);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const setGraphicsQuality = useGameStore((s) => s.setGraphicsQuality);
  const selectHotbarSlot = useGameStore((s) => s.selectHotbarSlot);

  const [pointerLocked, setPointerLocked] = useState(false);

  useEffect(() => {
    const onLockChange = () => {
      setPointerLocked(Boolean(document.pointerLockElement));
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  const heldDef = heldDynamicId
    ? TEST_DB.dynamicProps.find((d) => d.id === heldDynamicId) ?? {
        name: 'Thùng Carton Kho Sau',
      }
    : null;
  const selectedHotbarItem = hotbar[selectedSlot];
  const modalOpen = Boolean(inspectItem) || Boolean(inspectCatalogItem) || radioOpen || Boolean(chestOpenId);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4">
      {/* GÓC TRÊN TRÁI: HUD DEBUG & HƯỚNG DẪN PHÍM TẮT */}
      <div className="flex items-start justify-between">
        <div className="pointer-events-auto w-80 rounded-xl border border-zinc-700/70 bg-zinc-950/80 p-3.5 shadow-xl backdrop-blur-md">
          <div className="mb-2.5 flex items-center justify-between border-b border-zinc-800 pb-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-400/90">
                Project Chrysalis • {HUD_TITLES[activeScene]?.badge ?? 'GĐ2'}
              </span>
              <h1 className="text-sm font-bold text-zinc-100">
                {HUD_TITLES[activeScene]?.title ?? 'Khu Phố Kín'}
              </h1>
            </div>
            <div
              className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                fps >= 50
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              {fps} FPS
            </div>
          </div>

          {/* Trạng thái Camera / Ánh sáng / Đèn pin có thể bấm trực tiếp */}
          <div className="space-y-1.5 text-xs">
            <button
              type="button"
              onClick={toggleCameraMode}
              className="flex w-full items-center justify-between rounded-lg bg-zinc-900/90 px-2.5 py-1.5 text-left transition hover:bg-zinc-800"
            >
              <span className="flex items-center gap-2 text-zinc-300">
                <Camera className="h-3.5 w-3.5 text-amber-400" />
                Góc nhìn <kbd className="rounded bg-zinc-800 px-1 text-[10px] text-amber-300">[V]</kbd>
              </span>
              <span className="font-semibold text-zinc-100">
                {cameraMode === 'fps' ? 'Thứ nhất (FPS)' : '3/4 Thấp (~40°)'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLightingMode}
              className="flex w-full items-center justify-between rounded-lg bg-zinc-900/90 px-2.5 py-1.5 text-left transition hover:bg-zinc-800"
            >
              <span className="flex items-center gap-2 text-zinc-300">
                {lightingMode === 'overcast_day' ? (
                  <Sun className="h-3.5 w-3.5 text-sky-300" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-amber-400" />
                )}
                Ánh sáng <kbd className="rounded bg-zinc-800 px-1 text-[10px] text-amber-300">[L]</kbd>
              </span>
              <span className="font-semibold text-zinc-100">
                {lightingMode === 'overcast_day' ? 'Ban ngày u ám' : 'Đêm + Đèn tuýp'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleFlashlight}
              className="flex w-full items-center justify-between rounded-lg bg-zinc-900/90 px-2.5 py-1.5 text-left transition hover:bg-zinc-800"
            >
              <span className="flex items-center gap-2 text-zinc-300">
                <Flashlight className="h-3.5 w-3.5 text-amber-300" />
                Đèn pin <kbd className="rounded bg-zinc-800 px-1 text-[10px] text-amber-300">[F]</kbd>
              </span>
              <span className={flashlightOn ? 'font-semibold text-emerald-400' : 'text-zinc-500'}>
                {flashlightOn ? 'ĐANG BẬT' : 'TẮT'}
              </span>
            </button>

            {/* Preset Đồ họa 3 mức + Bộ đo Draw Calls / Chunk gộp thực tế */}
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/90 p-2">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                  Đồ họa (iGPU)
                </span>
                <span className="font-mono text-[10px] text-zinc-400">
                  {perfStats.calls} calls • {(perfStats.triangles / 1000).toFixed(1)}k tris
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['low', 'Thấp'],
                    ['balanced', 'Cân bằng'],
                    ['high', 'Cao'],
                  ] as [GraphicsQuality, string][]
                ).map(([q, label]) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setGraphicsQuality(q)}
                    className={`rounded-md border px-1.5 py-1 text-[10px] font-semibold transition ${
                      graphicsQuality === q
                        ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-200'
                        : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {perfStats.mergedMeshes > 0 && (
                <div className="mt-1 text-right font-mono text-[9px] text-emerald-400/85">
                  Chunk 8m: gộp {perfStats.mergedMeshes} mesh → {perfStats.chunkMeshes} draw calls
                </div>
              )}
            </div>
          </div>

          <SceneAndLootDebugPanel />

          {/* Tóm tắt phím điều khiển */}
          <div className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 border-t border-zinc-800/90 pt-2 text-[11px] text-zinc-400">
            <div><strong className="text-zinc-200">WASD / Shift</strong> : Đi / Chạy</div>
            <div><strong className="text-zinc-200">E / I</strong> : Nhặt / Soi đồ</div>
            <div><strong className="text-zinc-200">Q / Chuột trái</strong> : Ném</div>
            <div><strong className="text-zinc-200">R</strong> : Đặt xuống nhẹ</div>
            <div><strong className="text-zinc-200">1 – 5</strong> : Chọn ô túi đồ</div>
            {cameraMode === 'low_angle' && (
              <div className="col-span-2 text-amber-300/90">
                <strong>Giữ Chuột phải</strong> : Xoay góc camera 3/4 quanh nhân vật
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TÂM NGẮM CROSSHAIR GIỮA MÀN HÌNH (CHẾ ĐỘ FPS) */}
      {cameraMode === 'fps' && !modalOpen && (
        <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center">
          {!pointerLocked && (
            <div className="mb-6 rounded-full border border-zinc-700/80 bg-zinc-950/85 px-4 py-1.5 text-xs text-zinc-200 shadow-lg">
              Click chuột trái vào khung cảnh để khóa chuột FPS (hoặc nhấn <strong className="text-amber-300">[V]</strong> sang góc 3/4)
            </div>
          )}
          <div
            className={`transition-all duration-150 ${
              hoveredTarget
                ? 'h-3.5 w-3.5 rounded-full border-2 border-amber-400 bg-amber-400/30 scale-110 shadow-[0_0_10px_rgba(251,191,36,0.8)]'
                : 'h-2 w-2 rounded-full border border-zinc-200/80 bg-zinc-100/40'
            }`}
          />
        </div>
      )}

      {/* DƯỚI ĐÁY: DÒNG GỢI Ý TƯƠNG TÁC + HOTBAR 5 Ô */}
      <div className="flex flex-col items-center gap-2.5 pb-1">
        {statusToast && (
          <div className="rounded-lg border border-amber-500/40 bg-zinc-900/95 px-3.5 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
            {statusToast}
          </div>
        )}

        {/* Dòng gợi ý hành động ngữ cảnh */}
        {!modalOpen && (heldDef || hoveredTarget || selectedHotbarItem) && (
          <div className="rounded-xl border border-zinc-700/80 bg-zinc-950/90 px-4 py-2 text-center text-xs shadow-xl backdrop-blur-md">
            {heldDef ? (
              <span className="text-amber-200">
                Đang cầm: <strong>{heldDef.name}</strong> — Nhấn{' '}
                <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-amber-300">[Q]</kbd> hoặc{' '}
                <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-amber-300">[Chuột trái]</kbd> để ném •{' '}
                <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-zinc-200">[R]</kbd> đặt nhẹ xuống
              </span>
            ) : hoveredTarget ? (
              <span className="font-medium text-amber-300">{hoveredTarget.actionHint}</span>
            ) : selectedHotbarItem ? (
              <span className="text-zinc-300">
                Đang chọn <strong>{selectedHotbarItem.name}</strong> — Ngắm vào Kệ sắt nhấn{' '}
                <kbd className="rounded bg-zinc-800 px-1 font-mono text-amber-300">[E]</kbd> để đặt lên kệ hoặc{' '}
                <kbd className="rounded bg-zinc-800 px-1 font-mono text-zinc-200">[R]</kbd> đặt ra sàn
              </span>
            ) : null}
          </div>
        )}

        {/* Thanh Hotbar 5 Ô */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-zinc-700/80 bg-zinc-950/85 p-2 shadow-2xl backdrop-blur-md">
          {hotbar.map((slot, idx) => {
            const active = selectedSlot === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => selectHotbarSlot(idx)}
                className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border transition ${
                  active
                    ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                    : 'border-zinc-800 bg-zinc-900/80 hover:border-zinc-700'
                }`}
                title={slot ? slot.name : `Ô trống ${idx + 1}`}
              >
                <span className="absolute left-1.5 top-1 font-mono text-[10px] text-zinc-500">
                  {idx + 1}
                </span>
                {slot ? (
                  <HotbarItemIcon item={slot} />
                ) : (
                  <Package className="h-4 w-4 text-zinc-700" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
