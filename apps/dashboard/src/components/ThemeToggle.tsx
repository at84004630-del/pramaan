'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  variant?: 'compact' | 'full';
  className?: string;
}

export function ThemeToggle({ variant = 'compact', className = '' }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
    const checkTheme = () => {
      const isDarkMode = document.documentElement.classList.contains('dark');
      setIsDark(isDarkMode);
    };

    checkTheme();
    window.addEventListener('theme_changed', checkTheme);
    return () => window.removeEventListener('theme_changed', checkTheme);
  }, []);

  const handleToggle = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('pramaan_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('pramaan_theme', 'light');
    }
    window.dispatchEvent(new Event('theme_changed'));
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className={`w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse ${className}`} />
    );
  }

  if (variant === 'full') {
    return (
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold cursor-pointer transition-all border ${
          isDark
            ? 'bg-slate-900 text-amber-400 border-slate-700 hover:bg-slate-800 shadow-sm'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 shadow-xs'
        } ${className}`}
        title={isDark ? 'Switch to Day Shift Mode (Light)' : 'Switch to Night Shift Mode (Dark)'}
      >
        {isDark ? (
          <>
            <Moon className="w-3.5 h-3.5 text-amber-400" />
            <span>Night (रात)</span>
          </>
        ) : (
          <>
            <Sun className="w-3.5 h-3.5 text-amber-600" />
            <span>Day (दिन)</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`p-1.5 rounded-xl border cursor-pointer transition-all flex items-center justify-center ${
        isDark
          ? 'bg-slate-900 border-slate-700 text-amber-400 hover:bg-slate-800 shadow-xs'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-xs'
      } ${className}`}
      title={isDark ? 'Switch to Day Shift Mode (दिन)' : 'Switch to Night Shift Mode (रात)'}
      aria-label="Toggle Light and Dark Mode"
    >
      {isDark ? (
        <Moon className="w-4 h-4 text-amber-400 transition-transform hover:-rotate-12" />
      ) : (
        <Sun className="w-4 h-4 text-amber-600 transition-transform hover:rotate-45" />
      )}
    </button>
  );
}
