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
      className={`inline-flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 select-none ${className}`}
    >
      <div className="pl-2 pr-1 text-slate-400">
        <Languages className="w-3.5 h-3.5" />
      </div>

      <button
        type="button"
        onClick={() => onChange('en')}
        className={`px-2.5 py-1 text-xs font-sans font-bold rounded-lg transition-all cursor-pointer ${
          language === 'en'
            ? 'bg-white text-slate-950 shadow-2xs'
            : 'text-slate-500 hover:text-slate-900'
        }`}
      >
        EN
      </button>

      <button
        type="button"
        onClick={() => onChange('hi')}
        className={`px-2.5 py-1 text-xs font-sans font-bold rounded-lg transition-all cursor-pointer ${
          language === 'hi'
            ? 'bg-white text-slate-950 shadow-2xs'
            : 'text-slate-500 hover:text-slate-900'
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
};
