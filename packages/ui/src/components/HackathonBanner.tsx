'use client';

import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Mic,
  LayoutDashboard,
  Play,
  Smartphone,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';

export interface HackathonBannerProps {
  currentApp?: 'gate' | 'dashboard' | 'replay' | 'buyer-simulator' | 'proof';
}

export function HackathonBanner({ currentApp = 'gate' }: HackathonBannerProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeTab = currentApp;

  return (
    <header
      aria-label="Pramaan Unified Navigation Bar"
      className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 text-slate-900 select-none sticky top-0 z-50 shadow-2xs transition-all"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        {/* 1. Left: Brand Identity & Hackathon Badges */}
        <div className="flex items-center gap-3 shrink-0">
          <a href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 flex items-center justify-center text-slate-950 font-black text-base shadow-xs ring-1 ring-amber-500/30 group-hover:scale-105 transition-transform">
              प्र
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-sans font-extrabold text-base sm:text-lg text-slate-950 tracking-tight leading-tight">
                  Pramaan
                </span>
                <span className="font-sans font-medium text-xs sm:text-sm text-slate-500 leading-tight">
                  (प्रमाण)
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-sans font-medium leading-none hidden sm:block">
                Yard Voice-to-Challan OS
              </span>
            </div>
          </a>

          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200/80 rounded-full text-slate-800 text-[11px] font-sans font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span className="font-bold text-amber-950">Scaler × Wispr Flow</span>
            <span className="text-amber-300">•</span>
            <span>MSME Track</span>
          </div>
        </div>

        {/* 2. Center: Segmented Navigation Pills */}
        <nav aria-label="Main Navigation" className="hidden lg:flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 shadow-2xs gap-1">
          <a
            href="/gate"
            className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'gate'
                ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
            }`}
          >
            <span>🎙️</span>
            <span>Gate Terminal</span>
          </a>

          <a
            href="/"
            className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'dashboard'
                ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
            }`}
          >
            <span>📊</span>
            <span>Yard Command</span>
          </a>

          <a
            href="/replay"
            className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'replay'
                ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
            }`}
          >
            <span>🎬</span>
            <span>Replay</span>
          </a>

          <a
            href="/buyer-simulator"
            className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'buyer-simulator'
                ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
            }`}
          >
            <span>💬</span>
            <span>WhatsApp</span>
          </a>

          <a
            href="/v/CH-2026-0001"
            className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'proof'
                ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
            }`}
          >
            <span>🔐</span>
            <span>Proof Ledger</span>
          </a>

          <a
            href="/quick-guide.html"
            target="_blank"
            rel="noreferrer"
            className="px-2.5 py-1.5 rounded-xl font-sans text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-white/80 transition-all flex items-center gap-1"
          >
            <span>📄</span>
            <span>Poster ↗</span>
          </a>
        </nav>

        {/* 3. Right: Quick Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-sans font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Lucknow Pilot Active</span>
          </div>

          <a
            href="/api/export/tally"
            download
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-black text-amber-400 rounded-xl text-xs font-sans font-bold shadow-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Export Tally CSV</span>
            <span className="sm:hidden">Tally CSV</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
