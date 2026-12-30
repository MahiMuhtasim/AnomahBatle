import { AppView, GamePhase } from '../game/types';

interface TopBarProps {
  view: AppView;
  phase: GamePhase;
  onChangeView: (view: AppView) => void;
  onPrimaryAction: () => void;
}

export function TopBar({ view, phase, onChangeView, onPrimaryAction }: TopBarProps) {
  const primaryLabel =
    view === 'blueprint'
      ? 'গেমে ফিরুন'
      : phase === 'playing'
        ? 'লবিতে যান'
        : 'ম্যাচ শুরু করুন';

  return (
    <header className="relative z-30 flex items-center justify-between gap-6 px-4 md:px-6 h-11 md:h-12 bg-[#111613]/95 border-b border-white/10 shrink-0">
      {/* Zone 1: Single text element wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('game')}
        className="font-display text-base md:text-lg font-bold tracking-wide text-[#edf0ec] hover:text-[#d98a2b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Anomah War
      </button>

      {/* Zone 2: Clean single-line text nav links */}
      <nav className="flex items-center gap-4 md:gap-6 text-xs md:text-sm font-medium">
        <button
          type="button"
          onClick={() => onChangeView('game')}
          className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            view === 'game'
              ? 'border-[#d98a2b] text-[#edf0ec]'
              : 'border-transparent text-[#a3aca6] hover:text-[#edf0ec]'
          }`}
        >
          থ্রিডি গেম
        </button>
        <button
          type="button"
          onClick={() => onChangeView('blueprint')}
          className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            view === 'blueprint'
              ? 'border-[#d98a2b] text-[#edf0ec]'
              : 'border-transparent text-[#a3aca6] hover:text-[#edf0ec]'
          }`}
        >
          অফলাইন ব্লুপ্রিন্ট
        </button>
      </nav>

      {/* Zone 3: Single primary CTA */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="px-3.5 py-1 text-xs md:text-sm font-semibold text-[#111613] bg-[#d98a2b] hover:bg-[#e59a3e] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {primaryLabel}
        </button>
      </div>
    </header>
  );
}
