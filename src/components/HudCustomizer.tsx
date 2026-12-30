import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Car,
  Crosshair,
  Flag,
  HeartPulse,
  Move,
  RotateCcw,
  RotateCw,
  Save,
  Zap,
} from 'lucide-react';
import { DEFAULT_HUD_LAYOUT } from '../game/constants';
import { clientToStage } from '../game/stageCoords';
import { CustomHudLayout, HudButtonId } from '../game/types';

interface HudCustomizerProps {
  layout: CustomHudLayout;
  rotated: boolean;
  onChange: (next: CustomHudLayout) => void;
  onClose: () => void;
}

const BUTTON_IDS: HudButtonId[] = [
  'joystick',
  'sprint',
  'fire',
  'ads',
  'jump',
  'crouch',
  'reload',
  'drive',
  'ping',
  'heal',
];

export function HudCustomizer({ layout, rotated, onChange, onClose }: HudCustomizerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<HudButtonId>('joystick');
  const [draggingId, setDraggingId] = useState<HudButtonId | null>(null);

  const selected = layout[selectedId];

  const handlePointerDown = (id: HudButtonId, e: React.PointerEvent) => {
    e.stopPropagation();
    setSelectedId(id);
    setDraggingId(id);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (id: HudButtonId, e: React.PointerEvent) => {
    if (draggingId !== id || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const stageW = rotated ? rect.height : rect.width;
    const stageH = rotated ? rect.width : rect.height;
    const origin = clientToStage(
      rotated ? rect.right : rect.left,
      rect.top,
      rotated,
    );
    const cur = clientToStage(e.clientX, e.clientY, rotated);
    const xPct = Math.max(5, Math.min(95, ((cur.x - origin.x) / Math.max(1, stageW)) * 100));
    const yPct = Math.max(12, Math.min(92, ((cur.y - origin.y) / Math.max(1, stageH)) * 100));

    onChange({
      ...layout,
      [id]: {
        ...layout[id],
        xPct: Math.round(xPct * 10) / 10,
        yPct: Math.round(yPct * 10) / 10,
      },
    });
  };

  const handlePointerUp = () => {
    setDraggingId(null);
  };

  const updateSelected = (patch: Partial<{ scale: number; opacity: number }>) => {
    onChange({
      ...layout,
      [selectedId]: { ...layout[selectedId], ...patch },
    });
  };

  const renderGlyph = (id: HudButtonId) => {
    if (id === 'joystick') return <Move className="w-6 h-6 text-white" />;
    if (id === 'sprint') return <Zap className="w-4 h-4 text-[#d98a2b]" />;
    if (id === 'fire') return <span className="text-xs font-bold text-white">ফায়ার</span>;
    if (id === 'ads') return <Crosshair className="w-5 h-5 text-white" />;
    if (id === 'jump') return <ArrowUp className="w-5 h-5 text-white" />;
    if (id === 'crouch') return <ArrowDown className="w-5 h-5 text-white" />;
    if (id === 'reload') return <RotateCw className="w-4 h-4 text-white" />;
    if (id === 'drive') return <Car className="w-5 h-5 text-[#4b8bbe]" />;
    if (id === 'ping') return <Flag className="w-4 h-4 text-[#dc4c3e]" />;
    return <HeartPulse className="w-4 h-4 text-[#5aa66c]" />;
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0d120f]/90 flex flex-col select-none">
      {/* Compact top control strip for selected button */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#151b17] border-b border-white/15 shrink-0">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-display font-bold text-xs md:text-sm text-[#d98a2b]">
            কাস্টম বাটন লেআউট
          </span>
          <span className="text-[#a3aca6] hidden md:inline">বাটন টেনে পছন্দমতো জায়গায় বসান</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 md:gap-4 text-[11px] tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="text-[#b7c0ba]">{selected.label} · আকার</span>
            <input
              type="range"
              min={0.7}
              max={1.4}
              step={0.05}
              value={selected.scale}
              onChange={(e) => updateSelected({ scale: Number(e.target.value) })}
              className="w-16 md:w-20 accent-[#d98a2b] cursor-pointer"
            />
            <span className="w-8 text-right text-[#edf0ec]">{Math.round(selected.scale * 100)}%</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[#b7c0ba]">স্বচ্ছতা</span>
            <input
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              value={selected.opacity}
              onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
              className="w-16 md:w-20 accent-[#4b8bbe] cursor-pointer"
            />
            <span className="w-8 text-right text-[#edf0ec]">{Math.round(selected.opacity * 100)}%</span>
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_HUD_LAYOUT })}
            className="flex items-center gap-1 px-2 py-1 bg-white/8 hover:bg-white/14 border border-white/12 rounded text-[#edf0ec] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>রিসেট</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 px-3 py-1 bg-[#d98a2b] hover:bg-[#e59a3e] text-[#111613] font-bold rounded cursor-pointer"
          >
            <Save className="w-3 h-3" />
            <span>সেভ</span>
          </button>
        </div>
      </div>

      {/* Interactive Drag Canvas */}
      <div
        ref={stageRef}
        className="relative flex-1 overflow-hidden touch-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="px-3 py-1 rounded bg-black/50 border border-white/10 text-[11px] text-[#b7c0ba]">
            নির্বাচিত: <strong className="text-[#d98a2b]">{selected.label}</strong> ({Math.round(selected.xPct)}%, {Math.round(selected.yPct)}%)
          </div>
        </div>

        {BUTTON_IDS.map((id) => {
          const cfg = layout[id];
          const isSel = selectedId === id;
          const isJoy = id === 'joystick';
          const isFire = id === 'fire';
          const baseSize = isJoy ? 104 : isFire ? 68 : 48;

          return (
            <div
              key={id}
              onPointerDown={(e) => handlePointerDown(id, e)}
              onPointerMove={(e) => handlePointerMove(id, e)}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`absolute flex flex-col items-center justify-center rounded-full border-2 cursor-grab active:cursor-grabbing touch-none ${
                isFire ? 'bg-[#dc4c3e]/85' : 'bg-[#161e1a]/90'
              } ${isSel ? 'border-[#d98a2b] ring-2 ring-[#d98a2b]/50 z-10' : 'border-white/35'}`}
              style={{
                left: `${cfg.xPct}%`,
                top: `${cfg.yPct}%`,
                width: `${baseSize}px`,
                height: `${baseSize}px`,
                transform: `translate(-50%, -50%) scale(${cfg.scale})`,
                opacity: cfg.opacity,
              }}
            >
              {renderGlyph(id)}
              {!isFire && (
                <span className="text-[9px] text-[#edf0ec] font-medium leading-none mt-0.5">
                  {cfg.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
