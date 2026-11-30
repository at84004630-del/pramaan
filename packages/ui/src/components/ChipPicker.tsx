// packages/ui/src/components/ChipPicker.tsx
import React from 'react';

export interface ChipOption {
  id: string;
  label: string;
  sublabel?: string;
}

export interface ChipPickerProps {
  label: string;
  labelHi?: string;
  options: ChipOption[];
  selectedId?: string;
  onSelect: (option: ChipOption) => void;
  className?: string;
}

export const ChipPicker: React.FC<ChipPickerProps> = ({
  label,
  labelHi,
  options,
  selectedId,
  onSelect,
  className = '',
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between text-xs font-mono font-semibold text-[#48525B] uppercase">
        <span>
          {label} {labelHi && <span className="font-sans font-normal opacity-80">({labelHi})</span>}
        </span>
        <span className="text-[10px] text-[#D97706] font-bold">Tap to select / चुनने के लिए दबाएं</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const isSelected = selectedId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt)}
              className={`min-h-[48px] px-4 py-2 rounded border-2 font-medium text-sm flex flex-col justify-center items-start transition-all cursor-pointer select-none active:scale-[0.98] ${
                isSelected
                  ? 'bg-[#111315] text-[#FBBF24] border-[#111315] shadow-md'
                  : 'bg-white text-[#111315] border-[#D1D5DB] hover:border-[#111315]'
              }`}
            >
              <span className="font-bold text-base leading-tight">{opt.label}</span>
              {opt.sublabel && (
                <span
                  className={`text-xs mt-0.5 leading-tight ${
                    isSelected ? 'text-[#FBBF24]/80' : 'text-[#48525B]'
                  }`}
                >
                  {opt.sublabel}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
