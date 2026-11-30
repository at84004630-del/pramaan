// packages/ui/src/components/PlateBadge.tsx
import React from 'react';

export interface PlateBadgeProps {
  plate: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const PlateBadge: React.FC<PlateBadgeProps> = ({
  plate,
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 border',
    md: 'text-sm sm:text-base px-3 py-1 border-2',
    lg: 'text-lg sm:text-xl px-4 py-1.5 border-2',
  }[size];

  return (
    <div
      className={`inline-flex items-center gap-1.5 font-mono font-black tracking-wider bg-[#FBBF24] text-[#111315] border-[#78350F] rounded shadow-sm select-none uppercase ${sizeClasses} ${className}`}
      title={`Commercial Vehicle: ${plate}`}
      style={{
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4), 0 1px 2px rgba(0,0,0,0.2)',
      }}
    >
      <div className="flex flex-col items-center justify-center -space-y-1 pr-1 border-r border-[#78350F]/40 leading-none">
        <span className="text-[7px] text-[#1E3A8A] font-sans font-bold">IND</span>
        <span className="text-[9px] text-[#1E3A8A]">🇮🇳</span>
      </div>
      <span>{plate}</span>
    </div>
  );
};
