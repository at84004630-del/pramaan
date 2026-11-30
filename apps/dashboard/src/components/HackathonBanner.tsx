'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  FileSpreadsheet,
  Mic,
  LayoutDashboard,
  Play,
  Smartphone,
  ShieldCheck,
  FileText,
  Menu,
  X,
  ExternalLink,
  Radio,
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
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [bannerChallans, setBannerChallans] = useState<any[]>(SEED_CHALLANS);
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
    <>
      <header
        aria-label="Pramaan Unified Navigation Bar"
        className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 text-slate-900 select-none sticky top-0 z-50 shadow-2xs transition-all"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* 1. Left: Brand Identity & Hackathon Badges */}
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

            {/* Hackathon Track Badge */}
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200/80 rounded-full text-slate-800 text-[11px] font-sans font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span className="font-bold text-amber-950">Scaler × Wispr Flow</span>
              <span className="text-amber-300">•</span>
              <span>MSME Track</span>
            </div>
          </div>

          {/* 2. Center: Segmented Navigation Pills (Desktop & Tablet) */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 shadow-2xs gap-1">
            <Link
              href="/gate"
              className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'gate'
                  ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
              }`}
              title="Clerk Voice Interface"
            >
              <span>🎙️</span>
              <span>Gate Terminal</span>
            </Link>

            <Link
              href="/"
              className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
              }`}
              title="Yard Command Center & Money at Risk"
            >
              <span>📊</span>
              <span>Yard Command</span>
            </Link>

            <Link
              href="/replay"
              className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'replay'
                  ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
              }`}
              title="Interactive 4-Stage Demo Walkthrough"
            >
              <span>🎬</span>
              <span>Replay</span>
            </Link>

            <Link
              href="/buyer-simulator"
              className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'buyer-simulator'
                  ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
              }`}
              title="WhatsApp Buyer Confirmation Simulator"
            >
              <span>💬</span>
              <span>WhatsApp</span>
            </Link>

            <Link
              href="/v/CH-2026-0001"
              className={`px-3 py-1.5 rounded-xl font-sans text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'proof'
                  ? 'bg-slate-950 text-amber-400 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
              }`}
              title="Public Verification & Tamper Simulation"
            >
              <span>🔐</span>
              <span>Proof Ledger</span>
            </Link>

            <a
              href="/quick-guide.html"
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 rounded-xl font-sans text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-white/80 transition-all flex items-center gap-1"
              title="Architecture & Demo Poster"
            >
              <span>📄</span>
              <span>Poster ↗</span>
            </a>
          </nav>

          {/* 3. Right: Quick Actions, Pilot Status, Mobile Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live Pilot Status */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-sans font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Lucknow Pilot Active</span>
            </div>

            {/* User-Driven Export Modal Trigger */}
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-black text-amber-400 rounded-xl text-xs font-sans font-bold shadow-xs transition-colors cursor-pointer"
              title="Open User-Driven Excel & Tally Export Studio"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Export Excel / Tally</span>
              <span className="sm:hidden">Export</span>
            </button>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl cursor-pointer"
              aria-label="Toggle mobile navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 shadow-lg animate-slide-up">
            <div className="grid grid-cols-2 gap-2 text-xs font-sans font-bold">
              <Link
                href="/gate"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2.5 rounded-xl flex items-center gap-2 ${
                  activeTab === 'gate' ? 'bg-slate-950 text-amber-400' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <span>🎙️</span>
                <span>Gate Terminal</span>
              </Link>

              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2.5 rounded-xl flex items-center gap-2 ${
                  activeTab === 'dashboard' ? 'bg-slate-950 text-amber-400' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <span>📊</span>
                <span>Yard Command</span>
              </Link>

              <Link
                href="/replay"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2.5 rounded-xl flex items-center gap-2 ${
                  activeTab === 'replay' ? 'bg-slate-950 text-amber-400' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <span>🎬</span>
                <span>Replay</span>
              </Link>

              <Link
                href="/buyer-simulator"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2.5 rounded-xl flex items-center gap-2 ${
                  activeTab === 'buyer-simulator' ? 'bg-slate-950 text-amber-400' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <span>💬</span>
                <span>WhatsApp</span>
              </Link>

              <Link
                href="/v/CH-2026-0001"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2.5 rounded-xl flex items-center gap-2 ${
                  activeTab === 'proof' ? 'bg-slate-950 text-amber-400' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <span>🔐</span>
                <span>Proof Ledger</span>
              </Link>

              <a
                href="/quick-guide.html"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-xl flex items-center gap-2 bg-slate-50 text-slate-700"
              >
                <span>📄</span>
                <span>Poster ↗</span>
              </a>

              {/* Mobile Export Button */}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setExportModalOpen(true);
                }}
                className="p-2.5 rounded-xl flex items-center gap-2 bg-slate-900 text-amber-400 col-span-2 justify-center font-bold"
              >
                <FileSpreadsheet className="w-4 h-4 text-amber-400" />
                <span>Open Export Studio (Excel & Tally)</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-sans">
              <span>Scaler × Wispr Flow • MSME Track</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Lucknow Pilot Active
              </span>
            </div>
          </div>
        )}
      </header>

      {/* User-Driven Export Studio Modal */}
      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        challans={bannerChallans}
      />
    </>
  );
}
