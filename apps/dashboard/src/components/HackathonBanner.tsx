'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';

export interface HackathonBannerProps {
  currentApp?: 'gate' | 'dashboard' | 'replay' | 'buyer-simulator' | 'proof';
}

export function HackathonBanner({ currentApp }: HackathonBannerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname() || '/';

  // Automatically detect active page based on pathname if not explicitly passed
  const activeTab = currentApp || (
    pathname.startsWith('/gate')
      ? 'gate'
      : pathname.startsWith('/replay')
      ? 'replay'
      : pathname.startsWith('/buyer-simulator')
      ? 'buyer-simulator'
      : pathname.startsWith('/v/')
      ? 'proof'
      : 'dashboard'
  );

  return (
    <aside
      aria-label="Hackathon Evaluator Quick Navigation"
      className="w-full bg-slate-950 text-white border-b border-amber-500/40 text-xs font-mono select-none sticky top-0 z-50 shadow-md backdrop-blur-md bg-opacity-95"
    >
      <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Hackathon Branding & Badges */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="px-2.5 py-0.5 bg-amber-400 text-slate-950 font-black text-[10px] tracking-wider rounded-full uppercase shadow-xs">
            Scaler × Wispr Flow
          </span>
          <span className="text-slate-200 font-bold text-xs hidden sm:inline">
            India Runs on Voice • <strong>Pramaan (प्रमाण)</strong>
          </span>
          <span className="text-[10px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-700 hidden md:inline">
            MSME Track | Voice-Native | Zero-Key Demo
          </span>
        </div>

        {/* Right: Quick Jump Navigation */}
        <div className="flex items-center gap-2 flex-wrap">
          {!collapsed && (
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              <a
                href="/gate"
                className={`px-3 py-1 rounded-full transition-all font-mono font-bold ${
                  activeTab === 'gate'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Clerk Voice Interface"
              >
                🎙️ Gate Terminal
              </a>

              <a
                href="/"
                className={`px-3 py-1 rounded-full transition-all font-mono font-bold ${
                  activeTab === 'dashboard'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Yard Command Center & Money at Risk"
              >
                📊 Dashboard
              </a>

              <a
                href="/replay"
                className={`px-3 py-1 rounded-full transition-all font-mono font-bold ${
                  activeTab === 'replay'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Scrubbable 4-Stage Demo Walkthrough"
              >
                🎬 Replay
              </a>

              <a
                href="/buyer-simulator"
                className={`px-3 py-1 rounded-full transition-all font-mono font-bold ${
                  activeTab === 'buyer-simulator'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="WhatsApp Buyer Confirmation"
              >
                💬 WhatsApp
              </a>

              <a
                href="/v/CH-2026-0001"
                className={`px-3 py-1 rounded-full transition-all font-mono font-bold ${
                  activeTab === 'proof'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Public Verification & Tamper Simulation"
              >
                🔐 Proof Chain
              </a>

              <a
                href="/quick-guide.html"
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 text-amber-400 hover:text-amber-300 text-xs font-mono font-bold hover:underline"
                title="Architecture & Demo Poster"
              >
                📄 Poster ↗
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="text-slate-400 hover:text-white text-[10px] px-1.5 py-1 rounded hover:bg-slate-800 cursor-pointer"
            title={collapsed ? 'Expand Quick Jump Nav' : 'Collapse Quick Jump Nav'}
          >
            {collapsed ? '▼' : '▲'}
          </button>
        </div>
      </div>
    </aside>
  );
}
