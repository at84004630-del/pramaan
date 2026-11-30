// packages/ui/src/components/HackathonBanner.tsx
'use client';

import React, { useState } from 'react';

export interface HackathonBannerProps {
  currentApp?: 'gate' | 'dashboard' | 'replay' | 'buyer-simulator' | 'proof';
}

export function HackathonBanner({ currentApp = 'gate' }: HackathonBannerProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="Hackathon Evaluator Quick Navigation"
      className="w-full bg-[#111315] text-white border-b-2 border-[#FBBF24] text-xs font-mono select-none"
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
                href="http://localhost:3000"
                className={`px-2 py-0.5 rounded transition-colors ${
                  currentApp === 'gate'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Clerk Hold-to-Talk Voice Interface"
              >
                🎙️ Gate PWA
              </a>

              <a
                href="http://localhost:3001"
                className={`px-2 py-0.5 rounded transition-colors ${
                  currentApp === 'dashboard'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Owner Money-at-Risk & Audio Provenance"
              >
                📊 Dashboard
              </a>

              <a
                href="http://localhost:3001/replay"
                className={`px-2 py-0.5 rounded transition-colors ${
                  currentApp === 'replay'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Scrubbable 4-Stage Demo Walkthrough"
              >
                🎬 Replay
              </a>

              <a
                href="http://localhost:3001/buyer-simulator"
                className={`px-2 py-0.5 rounded transition-colors ${
                  currentApp === 'buyer-simulator'
                    ? 'bg-[#FBBF24] text-[#111315] font-black'
                    : 'text-[#D1D5DB] hover:text-white hover:bg-[#1F2428]'
                }`}
                title="Simulate WhatsApp One-Tap Confirmation"
              >
                💬 WhatsApp
              </a>

              <a
                href="http://localhost:3000/v/CH-2026-0001"
                className={`px-2 py-0.5 rounded transition-colors ${
                  currentApp === 'proof'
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
                title="Printable A4 Hindi Gate Quick Guide"
              >
                📑 Poster
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="text-[10px] text-gray-400 hover:text-white px-1 py-0.5 rounded bg-gray-800"
            title={collapsed ? 'Expand Evaluator Nav' : 'Collapse Evaluator Nav'}
          >
            {collapsed ? '⚡ Evaluator Links' : '✕'}
          </button>
        </div>
      </div>
    </aside>
  );
}
