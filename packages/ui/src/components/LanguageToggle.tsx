// packages/ui/src/components/LanguageToggle.tsx
import React from 'react';
import { Languages } from 'lucide-react';

export type SupportedLanguage = 'hi' | 'en';

export interface LanguageToggleProps {
  language: SupportedLanguage;
  onChange: (lang: SupportedLanguage) => void;
  className?: string;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  language,
  onChange,
  className = '',
}) => {
  return (
    <div
      className={`inline-flex items-center bg-[#1F2428] p-0.5 rounded border border-[#48525B] select-none ${className}`}
    >
      <div className="pl-1.5 pr-1 text-[#9CA3AF]">
        <Languages className="w-3.5 h-3.5" />
      </div>

      <button
        type="button"
        onClick={() => onChange('en')}
        className={`px-2 py-1 text-xs font-mono font-bold rounded-sm transition-all cursor-pointer ${
          language === 'en'
            ? 'bg-[#FBBF24] text-[#111315] shadow-sm'
            : 'text-[#9CA3AF] hover:text-white'
        }`}
      >
        EN
      </button>

      <button
        type="button"
        onClick={() => onChange('hi')}
        className={`px-2 py-1 text-xs font-sans font-bold rounded-sm transition-all cursor-pointer ${
          language === 'hi'
            ? 'bg-[#FBBF24] text-[#111315] shadow-sm'
            : 'text-[#9CA3AF] hover:text-white'
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
};
