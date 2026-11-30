'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  FileSpreadsheet,
  Mic,
  LayoutDashboard,
  Play,
  Smartphone,
  ShieldCheck,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { ExportModal } from './ExportModal';

export interface HackathonBannerProps {
  currentApp?: 'gate' | 'dashboard' | 'replay' | 'buyer-simulator' | 'proof';
}

const SEED_CHALLANS = [
  {
    id: 'ch-001',
    challan_no: 'CH-2026-0001',
    status: 'CONFIRMED',
    party_name: 'Verma Constructions',
    site_name: 'Vibhuti Khand Site #2, Gomti Nagar',
    vehicle_plate: 'UP32 KT 4412',
    driver_name: 'Ramesh Kumar',
    total_paise: 3120000,
    created_at: '2026-11-30T09:15:00.000Z',
    lines: [{ material_code: 'M25', qty: 6.0, unit: 'cum', rate_paise: 520000, amount_paise: 3120000 }],
  },
  {
    id: 'ch-002',
    challan_no: 'CH-2026-0002',
    status: 'AUTO_CONFIRMED',
    party_name: 'Verma Constructions',
    site_name: 'Vibhuti Khand Site #2, Gomti Nagar',
    vehicle_plate: 'UP32 KT 4412',
    driver_name: 'Ramesh Kumar',
    total_paise: 3120000,
    created_at: '2026-11-30T06:15:00.000Z',
    lines: [{ material_code: 'M25', qty: 6.0, unit: 'cum', rate_paise: 520000, amount_paise: 3120000 }],
  },
  {
    id: 'ch-003',
    challan_no: 'CH-2026-0003',
    status: 'SENT',
    party_name: 'Shree Balaji Infra',
    site_name: 'Shaheed Path Site #1, Lucknow',
    vehicle_plate: 'UP32 MN 8810',
    driver_name: 'Suresh Yadav',
    total_paise: 3080000,
    created_at: '2026-11-30T10:30:00.000Z',
    lines: [{ material_code: 'M30', qty: 5.5, unit: 'cum', rate_paise: 560000, amount_paise: 3080000 }],
  },
  {
    id: 'ch-004',
    challan_no: 'CH-2026-0004',
    status: 'DISPUTED',
    party_name: 'Shree Balaji Infra',
    site_name: 'Shaheed Path Site #1, Lucknow',
    vehicle_plate: 'UP32 MN 8810',
    driver_name: 'Suresh Yadav',
    total_paise: 3080000,
    created_at: '2026-11-30T08:00:00.000Z',
    lines: [{ material_code: 'M30', qty: 5.5, unit: 'cum', rate_paise: 560000, amount_paise: 3080000 }],
  },
];

export function HackathonBanner({ currentApp }: HackathonBannerProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoDropdownOpen, setDemoDropdownOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [bannerChallans, setBannerChallans] = useState<any[]>(SEED_CHALLANS);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || '/';

  useEffect(() => {
    fetch('/api/challans')
      .then((res) => res.json())
      .then((data) => {
        if (data.challans && data.challans.length > 0) {
          setBannerChallans(data.challans);
        }
      })
      .catch(() => {});

    const handleOpenExport = () => setExportModalOpen(true);
    window.addEventListener('open-export-modal', handleOpenExport);
    return () => window.removeEventListener('open-export-modal', handleOpenExport);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDemoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Determine active tab
  const isGate = pathname.startsWith('/gate');
  const isDashboard = pathname === '/' || pathname.startsWith('/overrides');
  const isDemo = pathname.startsWith('/replay') || pathname.startsWith('/buyer-simulator') || pathname.startsWith('/v/');

  return (
    <>
      <header
        aria-label="Pramaan Simplified Navigation Bar"
        className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 text-slate-900 select-none sticky top-0 z-50 shadow-2xs transition-all"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* 1. Left: Brand Identity */}
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/" className="flex items-center gap-2.5 group">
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
            </Link>

            {/* Hackathon Badge */}
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200/80 rounded-full text-slate-800 text-[11px] font-sans font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span className="font-bold text-amber-950">Scaler × Wispr Flow</span>
              <span className="text-amber-300">•</span>
              <span>MSME Track</span>
            </div>
          </div>

          {/* 2. Center: ONLY 2 ESSENTIAL PRIMARY TABS (Eliminates confusion!) */}
          <nav aria-label="Essential Primary Navigation" className="hidden md:flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 shadow-2xs gap-1">
            <Link
              href="/gate"
              className={`px-4 py-1.5 rounded-xl font-sans text-xs font-bold flex items-center gap-2 transition-all ${
                isGate
                  ? 'bg-slate-950 text-amber-400 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
              }`}
              title="Gate Clerk Voice Interface: Speak to create delivery challan"
            >
              <span>🎙️</span>
              <span>Gate Terminal (आवाज से डिस्पैच)</span>
            </Link>

            <Link
              href="/"
              className={`px-4 py-1.5 rounded-xl font-sans text-xs font-bold flex items-center gap-2 transition-all ${
                isDashboard
                  ? 'bg-slate-950 text-amber-400 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
              }`}
              title="Yard Owner Dashboard: Money at risk & real-time dispatch ledger"
            >
              <span>📊</span>
              <span>Yard Dashboard (डैशबोर्ड व खाता)</span>
            </Link>
          </nav>

          {/* 3. Right: Essential Export, Clean Evaluator Dropdown, Mobile Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live Pilot Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-sans font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Lucknow Active</span>
            </div>

            {/* Essential 1-Click Export Excel Button */}
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-black text-amber-400 rounded-xl text-xs font-sans font-bold shadow-xs transition-colors cursor-pointer"
              title="Export Formatted Excel or Tally CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
              <span>Export Excel</span>
            </button>

            {/* Clean Secondary Dropdown: Demo & Evaluator Tools (Keeps primary nav clean!) */}
            <div className="relative hidden md:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDemoDropdownOpen(!demoDropdownOpen)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-sans font-semibold border transition-all cursor-pointer ${
                  isDemo || demoDropdownOpen
                    ? 'bg-amber-100/80 text-amber-950 border-amber-300'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
                title="Evaluator demo tools: Replay walkthrough, WhatsApp simulator, Proof ledger"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Demo Tools</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {demoDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50 text-xs font-sans animate-slide-up">
                  <div className="px-3 py-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                    Evaluator Walkthroughs
                  </div>

                  <Link
                    href="/replay"
                    onClick={() => setDemoDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-950 transition-colors"
                  >
                    <Play className="w-4 h-4 text-blue-600" />
                    <div>
                      <div className="font-bold">4-Stage Demo Replay</div>
                      <div className="text-[10px] text-slate-400">Step-by-step product walkthrough</div>
                    </div>
                  </Link>

                  <Link
                    href="/buyer-simulator"
                    onClick={() => setDemoDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-950 transition-colors"
                  >
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="font-bold">WhatsApp Simulator</div>
                      <div className="text-[10px] text-slate-400">Site engineer 1-tap confirmation</div>
                    </div>
                  </Link>

                  <Link
                    href="/v/CH-2026-0001"
                    onClick={() => setDemoDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-950 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <div>
                      <div className="font-bold">Proof Chain Ledger</div>
                      <div className="text-[10px] text-slate-400">Public tamper-evident verify</div>
                    </div>
                  </Link>

                  <div className="border-t border-slate-100 my-1" />

                  <a
                    href="/quick-guide.html"
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setDemoDropdownOpen(false)}
                    className="flex items-center justify-between px-3 py-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  >
                    <span>Architecture Poster</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-xl cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 shadow-lg animate-slide-up">
            <div className="text-[10px] font-bold uppercase text-slate-400 px-1">Core Product</div>
            <div className="grid grid-cols-2 gap-2 text-xs font-sans font-bold">
              <Link
                href="/gate"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-3 rounded-xl flex items-center gap-2 ${
                  isGate ? 'bg-slate-950 text-amber-400' : 'bg-slate-100 text-slate-800'
                }`}
              >
                <span>🎙️</span>
                <span>Gate Terminal</span>
              </Link>

              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-3 rounded-xl flex items-center gap-2 ${
                  isDashboard ? 'bg-slate-950 text-amber-400' : 'bg-slate-100 text-slate-800'
                }`}
              >
                <span>📊</span>
                <span>Yard Dashboard</span>
              </Link>
            </div>

            <div className="text-[10px] font-bold uppercase text-slate-400 px-1 pt-2">Evaluator Tools</div>
            <div className="grid grid-cols-3 gap-1.5 text-xs font-sans font-semibold">
              <Link
                href="/replay"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg bg-slate-50 text-slate-700 text-center"
              >
                🎬 Replay
              </Link>
              <Link
                href="/buyer-simulator"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg bg-slate-50 text-slate-700 text-center"
              >
                💬 WhatsApp
              </Link>
              <Link
                href="/v/CH-2026-0001"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg bg-slate-50 text-slate-700 text-center"
              >
                🔐 Proof
              </Link>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setExportModalOpen(true);
              }}
              className="w-full mt-2 py-2.5 rounded-xl flex items-center justify-center gap-2 bg-slate-900 text-amber-400 font-bold text-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <span>Export Excel / Tally Report</span>
            </button>
          </div>
        )}
      </header>

      {/* User-Driven Export Modal */}
      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        challans={bannerChallans}
      />
    </>
  );
}
