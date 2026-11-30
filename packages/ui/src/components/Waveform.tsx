// packages/ui/src/components/Waveform.tsx
import React, { useEffect, useState } from 'react';
import { ShieldCheck, Volume2, Mic, Activity } from 'lucide-react';

export interface WaveformProps {
  isRecording?: boolean;
  durationMs?: number;
  highlightInterval?: [number, number]; // [startMs, endMs] for audio provenance
  audioLevels?: number[]; // Normalized 0..1 bar heights
  filterActive?: boolean;
  onSeek?: (timestampMs: number) => void;
  className?: string;
}

export const Waveform: React.FC<WaveformProps> = ({
  isRecording = false,
  durationMs = 0,
  highlightInterval,
  audioLevels = [],
  filterActive = true,
  onSeek,
  className = '',
}) => {
  // Ambient bar animation when idle so it never looks dead
  const [ambientTicks, setAmbientTicks] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setAmbientTicks((t) => (t + 1) % 100);
    }, 120);
    return () => clearInterval(interval);
  }, []);

  // Compute baseline ambient bars with pleasant sinusoidal wave
  const bars =
    audioLevels.length > 0
      ? audioLevels
      : [
          0.35, 0.55, 0.75, 0.95, 0.65, 0.85, 0.45, 0.7, 0.55, 0.8, 0.6, 0.4, 0.85,
          0.65, 0.35, 0.5, 0.7, 0.9, 0.6, 0.4, 0.75, 0.85, 0.5, 0.3,
        ];

  const seconds = (durationMs / 1000).toFixed(1);

  return (
    <div
      className={`bg-[#0D1117] text-white p-3 rounded-md border-2 border-[#30363D] shadow-lg font-mono ${className}`}
    >
      <div className="flex items-center justify-between text-xs mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          {isRecording ? (
            <div className="flex items-center gap-1.5 text-[#EF4444] font-bold bg-[#EF4444]/15 px-2 py-0.5 rounded border border-[#EF4444]/40">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-ping" />
              <span>LIVE RECORDING (16kHz OPUS)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[#10B981] font-bold bg-[#10B981]/15 px-2 py-0.5 rounded border border-[#10B981]/40">
              <Activity className="w-3.5 h-3.5 text-[#10B981]" />
              <span>ACOUSTIC PROVENANCE ENGINE</span>
            </div>
          )}

          {filterActive && (
            <div className="flex items-center gap-1 text-[10px] bg-[#1F2937] text-[#FBBF24] px-2 py-0.5 rounded border border-[#FBBF24]/40 font-semibold">
              <ShieldCheck className="w-3 h-3 text-[#FBBF24]" />
              <span>DIESEL & DUST FILTER ACTIVE</span>
            </div>
          )}
        </div>

        <div className="text-sm font-black tracking-wider text-[#FBBF24] bg-black/60 px-2 py-0.5 rounded border border-white/10">
          {seconds}s
        </div>
      </div>

      {/* Waveform Bar Track */}
      <div
        className="h-14 flex items-center justify-between gap-1 px-2 bg-black/70 rounded border border-white/10 overflow-hidden cursor-pointer relative"
        onClick={(e) => {
          if (onSeek && durationMs > 0) {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const fraction = Math.max(0, Math.min(1, clickX / rect.width));
            onSeek(fraction * durationMs);
          }
        }}
      >
        {bars.map((level, idx) => {
          const barFraction = idx / bars.length;
          const barTimeMs = barFraction * (durationMs || 10000);
          const isHighlighted =
            highlightInterval &&
            barTimeMs >= highlightInterval[0] &&
            barTimeMs <= highlightInterval[1];

          // Compute gentle organic variation
          const wavePhase = (idx + ambientTicks * 0.3) % Math.PI;
          const ambientMod = isRecording ? 0 : Math.sin(wavePhase) * 0.25;
          const effectiveLevel = Math.max(0.18, Math.min(1, level + ambientMod));
          const heightPercent = Math.round(effectiveLevel * 100);

          return (
            <div
              key={idx}
              className={`flex-1 rounded-full transition-all duration-100 ${
                isHighlighted
                  ? 'bg-[#FBBF24] scale-y-110 shadow-[0_0_12px_#FBBF24]'
                  : isRecording
                  ? 'bg-[#10B981] animate-pulse'
                  : 'bg-[#4B5563] hover:bg-[#6B7280]'
              }`}
              style={{
                height: `${heightPercent}%`,
              }}
            />
          );
        })}
      </div>

      {highlightInterval ? (
        <div className="mt-1.5 flex justify-between text-[11px] text-[#FBBF24] font-bold">
          <span>
            Active Audio Segment: {(highlightInterval[0] / 1000).toFixed(1)}s –{' '}
            {(highlightInterval[1] / 1000).toFixed(1)}s
          </span>
          <span className="text-[#9CA3AF] font-normal">Click bar to seek</span>
        </div>
      ) : (
        <div className="mt-1 flex justify-between text-[10px] text-[#6B7280]">
          <span>Opus mono 16kHz • Client silence trimmed</span>
          <span>Click bar to inspect provenance</span>
        </div>
      )}
    </div>
  );
};
