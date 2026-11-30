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
      className="w-full bg-[#111315] text-white border-b-2 border-[#FBBF24] text-xs font-mono select-none sticky top-0 z-50 shadow-md"
    >
      <div className="max-w-7xl mx-auto px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Hackathon Branding & Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-1.5 py-0.5 bg-[#FBBF24] text-[#111315] font-black text-[10px] tracking-wider rounded-xs uppercase">
            Scaler × Wispr Flow
          </span>
          <span className="text-[#D1D5DB] font-bold text-[11px] hidden sm:inline">
            India Runs on Voice • Pramaan (प्रमाण)
          </span>
          <span className="text-[10px] text-[#9CA3AF] bg-[#1F2428] px-1.5 py-0.5 rounded border border-gray-700 hidden md:inline">
            MSME Track | Voice-Native | 0-Key Demo
          </span>
        </div>

        {/* Right: Quick Jump Navigation */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {!collapsed && (
            <div className="flex items-center gap-1 flex-wrap text-[11px]">
              <a
                href="/gate"
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'gate'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Clerk Hold-to-Talk Voice Interface"
              >
                🎙️ Gate PWA
              </a>

              <a
                href="/"
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Owner Money-at-Risk & Audio Provenance"
              >
                📊 Dashboard
              </a>

              <a
                href="/replay"
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'replay'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Scrubbable 4-Stage Demo Walkthrough"
              >
                🎬 Replay
              </a>

              <a
                href="/buyer-simulator"
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'buyer-simulator'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Simulate WhatsApp One-Tap Confirmation"
              >
                💬 WhatsApp
              </a>

              <a
                href="/v/CH-2026-0001"
                className={`px-2 py-0.5 rounded transition-colors ${
                  activeTab === 'proof'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Public Verification & Tamper Simulation"
              >
                🔐 Proof Chain
              </a>

              <a
                href="/quick-guide.html"
                target="_blank"
                rel="noreferrer"
                className="px-2 py-0.5 text-[#FBBF24] hover:underline"
                title="Architecture & Demo Poster"
              >
                📄 Poster ↗
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="text-[#9CA3AF] hover:text-white text-[10px] px-1 py-0.5 rounded hover:bg-[#1F2428] cursor-pointer"
            title={collapsed ? 'Expand Quick Jump Nav' : 'Collapse Quick Jump Nav'}
          >
            {collapsed ? '▼' : '▲'}
          </button>
        </div>
      </div>
    </aside>
  );
}
