import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../game/constants';
import { GameSettings, GraphicsQuality } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onOpenHudCustomizer: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onChange, onOpenHudCustomizer, onClose }: SettingsModalProps) {
  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-2.5 bg-black/74">
      <div className="w-full max-w-lg max-h-[94%] flex flex-col bg-[#151b17] border border-white/15 rounded-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2 font-display font-bold text-lg text-[#edf0ec]">
            <SlidersHorizontal className="w-4 h-4 text-[#d98a2b]" />
            <span>সেটিংস ও সেন্সিটিভিটি</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-[#b7c0ba] hover:text-white cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1 min-h-0 overflow-y-auto text-sm">
          {/* Sensitivity section */}
          <div className="space-y-3.5">
            <div className="text-xs font-semibold text-[#d98a2b]">ক্যামেরা ও এম সেন্সিটিভিটি</div>

            <div>
              <div className="flex justify-between text-xs mb-1 tabular-nums">
                <span className="text-[#c7cfc9]">সাধারণ ক্যামেরা সেন্সিটিভিটি</span>
                <span className="font-display font-semibold text-[#edf0ec]">{Math.round(settings.cameraSensitivity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={2.4}
                step={0.05}
                value={settings.cameraSensitivity}
                onChange={(e) => update('cameraSensitivity', Number(e.target.value))}
                className="w-full accent-[#d98a2b] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 tabular-nums">
                <span className="text-[#c7cfc9]">ADS স্কোপ সেন্সিটিভিটি</span>
                <span className="font-display font-semibold text-[#edf0ec]">{Math.round(settings.adsSensitivity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.8}
                step={0.05}
                value={settings.adsSensitivity}
                onChange={(e) => update('adsSensitivity', Number(e.target.value))}
                className="w-full accent-[#d98a2b] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 tabular-nums">
                <span className="text-[#c7cfc9]">মোবাইল টাচ লুক সেন্সিটিভিটি</span>
                <span className="font-display font-semibold text-[#edf0ec]">{Math.round(settings.touchSensitivity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={2.5}
                step={0.05}
                value={settings.touchSensitivity}
                onChange={(e) => update('touchSensitivity', Number(e.target.value))}
                className="w-full accent-[#d98a2b] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 tabular-nums">
                <span className="text-[#c7cfc9]">গাড়ি স্টিয়ারিং সেন্সিটিভিটি</span>
                <span className="font-display font-semibold text-[#edf0ec]">{Math.round(settings.vehicleSensitivity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.05}
                value={settings.vehicleSensitivity}
                onChange={(e) => update('vehicleSensitivity', Number(e.target.value))}
                className="w-full accent-[#d98a2b] cursor-pointer"
              />
            </div>
          </div>

          {/* Graphics & Audio */}
          <div className="space-y-3.5 pt-4 border-t border-white/10">
            <div className="text-xs font-semibold text-[#4b8bbe]">গ্রাফিক্স ও অডিও</div>

            <div>
              <div className="text-xs text-[#c7cfc9] mb-1.5">গ্রাফিক্স কোয়ালিটি</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => update('graphics', g)}
                    className={`py-1.5 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                      settings.graphics === g
                        ? 'bg-[#4b8bbe] border-[#4b8bbe] text-white'
                        : 'bg-white/5 border-white/12 text-[#c7cfc9] hover:text-white'
                    }`}
                  >
                    {g === 'low' ? 'লো (ফাস্ট)' : g === 'medium' ? 'মিডিয়াম' : 'হাই'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 tabular-nums">
                <span className="text-[#c7cfc9]">মাস্টার অডিও ভলিউম</span>
                <span className="font-display font-semibold text-[#edf0ec]">{Math.round(settings.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => update('volume', Number(e.target.value))}
                className="w-full accent-[#5aa66c] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="flex items-center justify-between px-3 py-2 bg-white/5 rounded border border-white/10 text-xs cursor-pointer">
                <span>Y-অ্যাক্সিস ইনভার্ট</span>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => update('invertY', e.target.checked)}
                  className="accent-[#d98a2b]"
                />
              </label>
              <label className="flex items-center justify-between px-3 py-2 bg-white/5 rounded border border-white/10 text-xs cursor-pointer">
                <span>অটো স্প্রিন্ট</span>
                <input
                  type="checkbox"
                  checked={settings.autoSprint}
                  onChange={(e) => update('autoSprint', e.target.checked)}
                  className="accent-[#d98a2b]"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-white/10 bg-black/25">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_SETTINGS })}
              className="flex items-center gap-1.5 text-xs text-[#b7c0ba] hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ডিফল্ট রিসেট</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHudCustomizer();
              }}
              className="px-3 py-1.5 text-xs font-semibold text-[#edf0ec] bg-white/10 hover:bg-white/18 border border-white/15 rounded cursor-pointer"
            >
              বাটন কাস্টমাইজ করুন
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-[#111613] bg-[#d98a2b] hover:bg-[#e59a3e] rounded cursor-pointer"
          >
            সেভ ও বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
