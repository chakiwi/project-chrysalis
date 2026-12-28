import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { ChestItem, HotbarItem } from '../../types/game';
import { useGameStore } from '../../store/useGameStore';

interface ChestModalProps {
  chestId: string;
}

/**
 * Bảng UI rương 2 cột song song:
 * - Bên trái: Kho của Rương (Rương chứa đồ)
 * - Bên phải: Túi đồ hiện tại của người chơi (Hành trang)
 * Click vào món đồ sẽ chuyển qua lại giữa rương và túi đồ.
 * Bấm [X] / [Esc] / [E] để đóng UI và khép nắp rương.
 */
export function ChestModal({ chestId }: ChestModalProps) {
  const chest = useGameStore((s) => s.chests[chestId]);
  const hotbar = useGameStore((s) => s.hotbar);
  const selectedSlot = useGameStore((s) => s.selectedSlot);
  const chestOpenId = useGameStore((s) => s.chestOpenId);
  const closeChest = useGameStore((s) => s.closeChest);
  const transferChestItem = useGameStore((s) => s.transferChestItem);
  const pushToast = useGameStore((s) => s.pushToast);

  if (!chest || chestOpenId !== chestId) return null;

  // Khóa chuột khi UI mở (thoát pointer lock nếu đang FPS)
  useEffect(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    return () => {};
  }, [chestId, chestOpenId]);

  const handleClose = () => {
    closeChest();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') {
      handleClose();
    }
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const chestItems: ChestItem[] = chest.items;
  const maxSlots = chest.maxSlots;

  const renderSlot = (item: ChestItem | null, index: number, isChest: boolean) => {
    const isSelectedHotbar = !isChest && index === selectedSlot;
    return (
      <button
        key={item ? item.instanceId : `empty-${index}`}
        type="button"
        onClick={() => {
          if (isChest) {
            // Click món trong rương → chuyển sang túi đồ
            if (item) transferChestItem(chestId, index, true);
          } else {
            // Click món trong túi đồ → chuyển sang rương
            if (item) transferChestItem(chestId, index, false);
          }
        }}
        disabled={!item}
        className={`flex flex-col items-center justify-center gap-1.5 w-20 h-24 rounded-xl border-2 p-1.5 text-center transition-all duration-150 ${
          !item
            ? 'border-zinc-800/50 bg-zinc-900/50 text-zinc-500'
            : isSelectedHotbar
              ? 'border-amber-500 bg-amber-500/10 text-amber-300 shadow-[0_0_15px_rgba(255,165,0,0.3)]'
              : 'border-zinc-700 bg-zinc-800/60 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-700'
        }`}
      >
        {item ? (
          <>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5">
              <span className="text-xs font-bold">{item.iconLabel}</span>
            </div>
            <div className="text-[10px] font-medium leading-tight">{item.name}</div>
          </>
        ) : (
          <div className="text-[10px] text-zinc-500">Trống</div>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <X className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">Rương Gỗ</h2>
              <p className="text-[10px] text-zinc-400">
                {chestItems.length}/{maxSlots} ô
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 2 CỘT SONG SONG */}
        <div className="flex flex-1 overflow-hidden">
          {/* CỘT TRÁI: KHO CỦA RƯỜNG */}
          <div className="flex flex-col border-r border-zinc-800/50 bg-zinc-900/40 p-3 w-1/2">
            <div className="flex items-center justify-between mb-2 border-b border-zinc-800/30 pb-1">
              <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Rương chứa đồ
              </span>
              <span className="text-[10px] text-zinc-500">{chestItems.length}/{maxSlots}</span>
            </div>
            <div className="grid grid-cols-4 gap-2 overflow-y-auto max-h-[400px] pr-1">
              {Array.from({ length: maxSlots }).map((_, i) => (
                renderSlot(chestItems[i] ?? null, i, true)
              ))}
            </div>
            {chestItems.length === 0 && (
              <div className="mt-4 flex h-32 items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 text-xs text-zinc-500">
                Rương đang trống
              </div>
            )}
          </div>

          {/* CỘT PHẢI: TÚI ĐỒ NGƯỜI CHƠI */}
          <div className="flex flex-col p-3 w-1/2">
            <div className="flex items-center justify-between mb-2 border-b border-zinc-800/30 pb-1">
              <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Hành trang
              </span>
              <span className="text-[10px] text-zinc-500">
                {hotbar.filter(Boolean).length}/5
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2 overflow-y-auto max-h-[400px] pr-1">
              {hotbar.map((item, i) => (
                renderSlot(item ?? null, i, false)
              ))}
            </div>
            {hotbar.every((s) => s === null) && (
              <div className="mt-4 flex h-32 items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 text-xs text-zinc-500">
                Túi đồ đang trống
              </div>
            )}
          </div>
        </div>

        {/* Footer hướng dẫn */}
        <div className="border-t border-zinc-800 bg-zinc-900/60 px-4 py-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>
              <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px]">Click</kbd> chuyển đồ
              qua lại
            </span>
            <span>
              <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px]">Esc / E</kbd> hoặc{' '}
              <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px]">X</kbd> để đóng
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
