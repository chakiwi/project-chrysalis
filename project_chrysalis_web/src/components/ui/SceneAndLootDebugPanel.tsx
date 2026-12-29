import { useEffect, useState } from 'react';
import { Building2, Cross, Dices, FlaskConical, Fuel, Hammer, ShoppingCart } from 'lucide-react';
import { ActiveSceneId } from '../../types/game';
import { useSceneLootStore } from '../../store/useSceneLootStore';
import { playSoftClick } from '../../engine/soundFx';

const SCENE_OPTIONS: {
  id: ActiveSceneId;
  shortLabel: string;
  Icon: typeof Building2;
  spanFull?: boolean;
}[] = [
  { id: 'test_gym', shortLabel: '1. Test Gym', Icon: FlaskConical },
  { id: 'grocery_store', shortLabel: '2. Tạp Hóa', Icon: Building2 },
  { id: 'hardware_store', shortLabel: '3. Vật Liệu', Icon: Hammer },
  { id: 'pharmacy_store', shortLabel: '4. Hiệu Thuốc', Icon: Cross },
  { id: 'mini_mart', shortLabel: '5. Siêu Thị Mini', Icon: ShoppingCart },
  { id: 'gas_station', shortLabel: '6. Trạm Xăng 24H', Icon: Fuel },
];

export function SceneAndLootDebugPanel() {
  const activeScene = useSceneLootStore((s) => s.activeScene);
  const seed = useSceneLootStore((s) => s.seed);
  const totalSlots = useSceneLootStore((s) => s.totalSlots);
  const filledSlots = useSceneLootStore((s) => s.filledSlots);
  const pinnedCount = useSceneLootStore((s) => s.pinnedCount);
  const setActiveScene = useSceneLootStore((s) => s.setActiveScene);
  const rerollBuildingLoot = useSceneLootStore((s) => s.rerollBuildingLoot);

  const [seedInput, setSeedInput] = useState(String(seed));

  useEffect(() => {
    setSeedInput(String(seed));
  }, [seed, activeScene]);

  const applyCustomSeed = () => {
    const parsed = Number(seedInput);
    if (!Number.isNaN(parsed) && parsed > 0) {
      playSoftClick(540, 0.05);
      rerollBuildingLoot(parsed);
    }
  };

  return (
    <div className="mt-2.5 border-t border-zinc-800/90 pt-2.5 text-xs">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        <span>Scene Switcher (GĐ1 ↔ 5 Prefab GĐ2)</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {SCENE_OPTIONS.map(({ id, shortLabel, Icon, spanFull }) => {
          const isCurrent = activeScene === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                playSoftClick(530, 0.05);
                setActiveScene(id);
              }}
              className={`${spanFull ? 'col-span-2' : ''} flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                isCurrent
                  ? 'border-amber-400/80 bg-amber-500/20 text-amber-200'
                  : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{shortLabel}</span>
            </button>
          );
        })}
      </div>

      {activeScene !== 'test_gym' && (
        <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-900/85 p-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-400">
              Loot Slots:{' '}
              <strong className="text-emerald-400">
                {filledSlots}/{totalSlots}
              </strong>{' '}
              <span className="text-[10px] text-amber-300/90">({pinnedCount} ghim)</span>
            </span>
            <span className="font-mono text-[10px] text-zinc-500">
              Trống {Math.round(((totalSlots - filledSlots) / Math.max(1, totalSlots)) * 100)}%
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-1.5">
            <input
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyCustomSeed();
              }}
              className="w-24 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-amber-300 focus:border-amber-400 focus:outline-none"
              title="Nhập Seed cố định rồi nhấn Enter để kiểm chứng đồng bộ Co-op"
            />
            <button
              type="button"
              onClick={() => {
                playSoftClick(610, 0.06);
                rerollBuildingLoot();
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              <Dices className="h-3.5 w-3.5" />
              Re-roll Loot
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
