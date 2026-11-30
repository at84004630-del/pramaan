// packages/ui/src/components/Waveform.tsx
import React from 'react';
import { ShieldCheck, Volume2 } from 'lucide-react';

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
  // Default bars if none provided
  const bars =
    audioLevels.length > 0
      ? audioLevels
      : [0.2, 0.4, 0.7, 0.9, 0.5, 0.8, 0.3, 0.6, 0.4, 0.7, 0.5, 0.3, 0.8, 0.6, 0.2];

  const seconds = (durationMs / 1000).toFixed(1);

  return (
    <div
      className={`bg-[#111315] text-white p-3 rounded-sm border border-[#1F2428] shadow-inner font-mono ${className}`}
    >
      <div className="flex items-center justify-between text-xs mb-2">
        <div className="flex items-center gap-2">
          {isRecording ? (
            <div className="flex items-center gap-1.5 text-[#DC2626] font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-pulse" />
              <span>REC 16kHz OPUS</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[#059669] font-medium">
              <Volume2 className="w-3.5 h-3.5" />
              <span>AUDIO PROVENANCE</span>
            </div>
          )}

          {filterActive && (
            <div className="flex items-center gap-1 text-[10px] bg-[#1F2428] text-[#FBBF24] px-1.5 py-0.5 rounded border border-[#FBBF24]/30">
              <ShieldCheck className="w-3 h-3 text-[#FBBF24]" />
              <span>YARD NOISE FILTER ACTIVE</span>
            </div>
          )}
        </div>

        <div className="text-sm font-bold tracking-wider text-[#FBBF24]">
          {seconds}s
        </div>
      </div>

      {/* Waveform Bar Track */}
      <div
        className="h-12 flex items-center justify-between gap-1 px-1 bg-black/40 rounded border border-white/10 overflow-hidden cursor-pointer"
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

          const heightPercent = Math.max(12, Math.min(100, Math.round(level * 100)));

          return (
            <div
              key={idx}
              className={`flex-1 rounded-full transition-all duration-75 ${
                isHighlighted
                  ? 'bg-[#FBBF24] scale-y-110 shadow-[0_0_8px_#FBBF24]'
                  : isRecording
                  ? 'bg-[#059669]'
                  : 'bg-[#9CA3AF]'
              }`}
              style={{
                height: `${heightPercent}%`,
              }}
            />
          );
        })}
      </div>

      {highlightInterval && (
        <div className="mt-1.5 flex justify-between text-[10px] text-[#FBBF24]">
          <span>Segment: {(highlightInterval[0] / 1000).toFixed(1)}s - {(highlightInterval[1] / 1000).toFixed(1)}s</span>
          <span>Click bar to seek</span>
        </div>
      )}
    </div>
  );
};
