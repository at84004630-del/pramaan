// packages/ui/src/components/FieldRow.tsx
import React, { useRef } from 'react';
import { HelpCircle, AlertCircle, Check, Mic } from 'lucide-react';

export type FieldState = 'empty' | 'filled' | 'uncertain' | 'error';

export interface FieldRowProps {
  label: string;
  labelHi?: string;
  value?: string | number | null;
  unit?: string;
  state: FieldState;
  confidence?: number;
  errorMessage?: string;
  wordTimestampMs?: number;
  onRespeak?: () => void;
  onClickTimestamp?: (ms: number) => void;
  className?: string;
}

export const FieldRow: React.FC<FieldRowProps> = ({
  label,
  labelHi,
  value,
  unit,
  state,
  confidence,
  errorMessage,
  wordTimestampMs,
  onRespeak,
  onClickTimestamp,
  className = '',
}) => {
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleTouchStart = () => {
    if (onRespeak) {
      timerRef.current = setTimeout(() => {
        onRespeak();
      }, 600); // 600ms long press threshold
    }
  };

  const handleTouchEnd = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const stateStyles = {
    empty: 'border-dashed border-[#D1D5DB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-900/60 text-[#9CA3AF] dark:text-slate-400',
    filled: 'border-solid border-[#111315] dark:border-emerald-500/50 bg-white dark:bg-slate-900/90 text-[#111315] dark:text-white',
    uncertain:
      'border-dashed border-2 border-[#D97706] dark:border-amber-500 bg-[#FEF3C7]/40 dark:bg-amber-950/40 text-[#92400E] dark:text-amber-200 font-medium',
    error: 'border-solid border-2 border-[#DC2626] dark:border-rose-500 bg-[#FEE2E2]/50 dark:bg-rose-950/40 text-[#991B1B] dark:text-rose-200',
  }[state];

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleTouchStart}
      onMouseUp={handleTouchEnd}
      onMouseLeave={handleTouchEnd}
      className={`group relative p-3 rounded-sm border transition-colors select-none ${stateStyles} ${className}`}
      title={onRespeak ? 'Long-press to re-speak this field' : undefined}
    >
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-mono uppercase tracking-wider font-semibold text-[#48525B] dark:text-slate-400">
          {label} {labelHi && <span className="font-sans font-normal opacity-80">({labelHi})</span>}
        </span>

        <div className="flex items-center gap-1.5">
          {wordTimestampMs !== undefined && onClickTimestamp && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClickTimestamp(wordTimestampMs);
              }}
              className="text-[10px] font-mono bg-[#E5E7EB] hover:bg-[#D1D5DB] text-[#1F2428] px-1.5 py-0.5 rounded cursor-pointer transition-colors"
              title="Click to hear exact audio segment"
            >
              ▶ {(wordTimestampMs / 1000).toFixed(1)}s
            </button>
          )}

          {state === 'filled' && (
            <Check className="w-3.5 h-3.5 text-[#059669]" />
          )}
          {state === 'uncertain' && (
            <div className="flex items-center gap-0.5 text-xs font-mono font-bold text-[#D97706]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>?</span>
            </div>
          )}
          {state === 'error' && (
            <AlertCircle className="w-3.5 h-3.5 text-[#DC2626]" />
          )}

          {onRespeak && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRespeak();
              }}
              className="p-1 hover:bg-black/5 rounded text-[#48525B] hover:text-[#111315]"
              title="Re-speak field"
            >
              <Mic className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-baseline justify-between min-h-[28px]">
        <div className="text-base sm:text-lg font-bold font-mono tracking-tight truncate">
          {state === 'empty' ? (
            <span className="text-sm font-normal italic">Waiting for voice input...</span>
          ) : (
            <>
              {value} {unit && <span className="text-xs font-sans font-medium ml-1">{unit}</span>}
            </>
          )}
        </div>

        {confidence !== undefined && state !== 'empty' && (
          <span
            className={`text-[10px] font-mono ${
              confidence >= 0.8
                ? 'text-[#059669]'
                : confidence >= 0.6
                ? 'text-[#D97706]'
                : 'text-[#DC2626]'
            }`}
          >
            {Math.round(confidence * 100)}%
          </span>
        )}
      </div>

      {errorMessage && (
        <div className="text-xs text-[#DC2626] font-medium mt-1 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
