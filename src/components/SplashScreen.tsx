import { useEffect, useState } from 'react';
import logoImg from '../assets/images/anomah_logo_1798734345961.jpg';
import { GAME_CREATOR, GAME_TITLE } from '../game/constants';

interface SplashScreenProps {
  ready: boolean;
  onFinish: () => void;
}

export function SplashScreen({ ready, onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(8);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const minDuration = 2200; // Clean studio reveal duration so players see the branding

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const timePct = Math.min(92, Math.round((elapsed / minDuration) * 92));
      const target = ready && elapsed >= minDuration ? 100 : ready ? Math.max(timePct, 82) : timePct;
      setProgress((prev) => Math.max(prev, target));

      if (ready && elapsed >= minDuration) {
        window.clearInterval(interval);
        setProgress(100);
        setFading(true);
        window.setTimeout(() => onFinish(), 420);
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [ready, onFinish]);

  const statusText =
    progress >= 100
      ? 'প্রস্তুত! লবিতে প্রবেশ করা হচ্ছে...'
      : progress >= 75
        ? 'শহরের দৃশ্য ও ক্যারেক্টার লোড হচ্ছে...'
        : progress >= 40
          ? 'গ্রাফিক্স ইঞ্জিন ও অডিও তৈরি হচ্ছে...'
          : 'Anomah War শুরু হচ্ছে...';

  return (
    <div
      className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0a0d0b] text-[#edf0ec] select-none transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle tactical radial spotlight behind emblem */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(217,138,43,0.18) 0%, rgba(16,22,19,0.55) 45%, rgba(7,10,8,0.98) 80%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-md w-full space-y-3">
        {/* Game Crest Logo */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-[#d98a2b]/55 shadow-[0_0_40px_rgba(217,138,43,0.28)] bg-[#0b0f0c]">
          <img
            src={logoImg}
            alt={GAME_TITLE}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Game Title & Builder Credit */}
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wider text-white drop-shadow-[0_2px_12px_rgba(217,138,43,0.35)]">
            {GAME_TITLE}
          </h1>
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#e5a650]">
            Built by {GAME_CREATOR}
          </p>
        </div>

        {/* Short Game Summary */}
        <p className="text-[11px] sm:text-xs text-[#aeb8b1] max-w-xs leading-relaxed">
          ওপেন ওয়ার্ল্ড অ্যাকশন, ব্যাংক ও সিটি স্টোরি এবং অফলাইন মাল্টিপ্লেয়ার ব্যাটেল গেম
        </p>

        {/* Loading Progress Bar */}
        <div className="w-full max-w-[260px] pt-2 space-y-1.5">
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#b86d1f] via-[#e5a650] to-[#ffd27d] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-[#98a69d] tabular-nums">
            <span>{statusText}</span>
            <span className="font-bold text-[#e5a650]">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Bottom studio footer */}
      <div className="absolute bottom-3 inset-x-0 text-center text-[10px] tracking-wider text-[#6f7c73]">
        {GAME_TITLE} · {GAME_CREATOR}
      </div>
    </div>
  );
}
