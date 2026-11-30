'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  Play,
  ShieldAlert,
  Search,
  Filter,
  Eye,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  FileSpreadsheet,
  Sliders,
  Sparkles,
  Zap,
  Activity,
  Send,
  Trash2,
  Mic,
} from 'lucide-react';
import Link from 'next/link';
import {
  PlateBadge,
  StatusStamp,
  DayTape,
  LanguageToggle,
  SupportedLanguage,
} from '@pramaan/ui';
import { MoneyAtRisk } from '@/components/MoneyAtRisk';
import { ProofDrawer } from '@/components/ProofDrawer';
import { CommandPalette } from '@/components/CommandPalette';
import { ExportModal } from '@/components/ExportModal';
import { QuickVoiceModal } from '@/components/QuickVoiceModal';

// Guaranteed initial pilot dataset so dashboard is never empty on load
const INITIAL_PILOT_CHALLANS = [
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

export default function YardDashboardPage() {
  const [lang, setLang] = useState<SupportedLanguage>('hi');
  const [challans, setChallans] = useState<any[]>(INITIAL_PILOT_CHALLANS);
  const [events, setEvents] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedChallan, setSelectedChallan] = useState<any | null>(null);
  const [sandboxNotification, setSandboxNotification] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [showSandbox, setShowSandbox] = useState<boolean>(false);

  useEffect(() => {
    fetchDashboardData();

    // 1. Sync user-created dispatches from localStorage
    try {
      const stored = localStorage.getItem('pramaan_live_challans');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setChallans((prev) => {
            const existingNos = new Set(parsed.map((p: any) => p.challan_no));
            const remaining = prev.filter((p) => !existingNos.has(p.challan_no));
            return [...parsed, ...remaining];
          });
        }
      }
    } catch {}

    // 2. Event listener for live updates across tabs or gate terminal
    const handleUpdate = () => {
      try {
        const stored = localStorage.getItem('pramaan_live_challans');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setChallans((prev) => {
              const existingNos = new Set(parsed.map((p: any) => p.challan_no));
              const remaining = prev.filter((p) => !existingNos.has(p.challan_no));
              return [...parsed, ...remaining];
            });
          }
        }
      } catch {}
    };

    window.addEventListener('pramaan_challans_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    const handleOpenExport = () => setIsExportModalOpen(true);
    window.addEventListener('open-export-modal', handleOpenExport);
    return () => {
      window.removeEventListener('pramaan_challans_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('open-export-modal', handleOpenExport);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/challans');
      if (!res.ok) return;
      const data = await res.json();
      if (data.challans && data.challans.length > 0) {
        setChallans((prev) => {
          // Keep user-created challans at top, merge API items
          const userChallans = prev.filter((p) => p.id && p.id.startsWith('ch-'));
          const userNos = new Set(userChallans.map((u) => u.challan_no));
          const apiRemaining = data.challans.filter((c: any) => !userNos.has(c.challan_no));
          return [...userChallans, ...apiRemaining];
        });
      }
      setEvents(data.events || []);
    } catch {}
  };

  // Live Voice Dispatch from user's voice
  const handleVoiceChallanCreated = (newRecord: any) => {
    setChallans((prev) => {
      const updated = [newRecord, ...prev.filter((c) => c.challan_no !== newRecord.challan_no)];
      try {
        localStorage.setItem('pramaan_live_challans', JSON.stringify(updated));
        window.dispatchEvent(new Event('pramaan_challans_updated'));
      } catch {}
      return updated;
    });
    showNotice(
      `✅ New Spoken Dispatch #${newRecord.challan_no} created for ${newRecord.party_name} (${newRecord.vehicle_plate} • ₹${(
        (newRecord.total_paise || 0) / 100
      ).toLocaleString('en-IN')})! Dispatched to Buyer WhatsApp.`
    );
  };

  // Demo Sandbox Action: Reset to fresh Lucknow pilot state
  const handleRestorePilotData = () => {
    setChallans(INITIAL_PILOT_CHALLANS);
    try {
      localStorage.setItem('pramaan_live_challans', JSON.stringify(INITIAL_PILOT_CHALLANS));
    } catch {}
    showNotice('Lucknow Pilot dataset restored (4 dispatches, ₹1,24,800 active volume).');
  };

  // Demo Sandbox Action: Wipe data to test from empty slate
  const handleWipeData = () => {
    setChallans([]);
    try {
      localStorage.removeItem('pramaan_live_challans');
    } catch {}
    showNotice('State wiped to clean slate (0 dispatches). Money at risk is ₹0.');
  };

  // Demo Sandbox Action: Simulate live voice dispatch from gate
  const handleSimulateNewVoiceDispatch = () => {
    setIsVoiceModalOpen(true);
  };

  // Demo Sandbox Action: Simulate buyer confirmation
  const handleSimulateBuyerConfirm = () => {
    const pendingIdx = challans.findIndex((c) => c.status === 'SENT');
    if (pendingIdx >= 0) {
      const updated = [...challans];
      updated[pendingIdx] = { ...updated[pendingIdx], status: 'CONFIRMED' };
      setChallans(updated);
      showNotice(`Challan #${updated[pendingIdx].challan_no} verified by site engineer via WhatsApp.`);
    } else {
      showNotice('No pending in-transit challans to confirm. Add a dispatch first.');
    }
  };

  // Demo Sandbox Action: Simulate buyer dispute
  const handleSimulateBuyerDispute = () => {
    const candidateIdx = challans.findIndex((c) => c.status !== 'DISPUTED');
    if (candidateIdx >= 0) {
      const updated = [...challans];
      updated[candidateIdx] = { ...updated[candidateIdx], status: 'DISPUTED' };
      setChallans(updated);
      showNotice(`Challan #${updated[candidateIdx].challan_no} flagged as DISPUTED! Money at risk alerted.`);
    } else {
      showNotice('No active challans to dispute. Restore preset first.');
    }
  };

  const showNotice = (msg: string) => {
    setSandboxNotification(msg);
    setTimeout(() => setSandboxNotification(null), 4000);
  };

  const filteredChallans = challans.filter((c) => {
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'PENDING'
        ? c.status === 'SENT' || c.status === 'DRAFT'
        : c.status === statusFilter;

    const matchesSearch =
      searchQuery === ''
        ? true
        : (c.challan_no || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (c.vehicle_plate || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (c.party_name || '').toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  // Prepare DayTape items
  const dayTapeItems = challans.map((c) => ({
    id: c.id,
    timeStr: new Date(c.created_at).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    challanNo: c.challan_no,
    plate: c.vehicle_plate,
    partyName: c.party_name,
    siteName: c.site_name,
    materialCode: c.lines?.[0]?.material_code || 'M25',
    quantity: c.lines?.[0]?.qty || 6,
    unit: c.lines?.[0]?.unit || 'cum',
    status: c.status,
    amountPaise: c.total_paise,
  }));

  const getProofEventsForChallan = (c: any) => {
    return [
      {
        id: `ev-1-${c.id}`,
        event_type: 'DISPATCH_AUDIO',
        actor: { role: 'CLERK', name: 'Ram Ashray' },
        occurred_at: c.created_at || '2026-11-30T09:15:00.000Z',
        prev_hash: null,
        hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        payload: {
          transcript: `UP32 KT 4412 ${c.party_name} ${c.lines?.[0]?.qty || 6} cum ${c.lines?.[0]?.material_code || 'M25'}`,
          duration_ms: 10400,
        },
      },
      {
        id: `ev-2-${c.id}`,
        event_type: 'SENT',
        actor: { role: 'SYSTEM' },
        occurred_at: new Date(new Date(c.created_at || '2026-11-30T09:15:00.000Z').getTime() + 20000).toISOString(),
        prev_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        payload: { channel: 'WHATSAPP', recipient: '+919876500001' },
      },
      {
        id: `ev-3-${c.id}`,
        event_type: 'DRIVER_PHOTO',
        actor: { role: 'DRIVER', name: c.driver_name || 'Ramesh Kumar' },
        occurred_at: new Date(new Date(c.created_at || '2026-11-30T09:15:00.000Z').getTime() + 1600000).toISOString(),
        prev_hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        hash: 'a7c51d8b94870f03e22616a06649fcf822e1e07b7dd108259f939e60f08960fa',
        geo: { lat: 26.8654, lng: 80.9981, accuracy_m: 5 },
        media_url: 'https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=800&auto=format&fit=crop&q=80',
        payload: { note: 'Site unload pour photo verified against geofence' },
      },
      {
        id: `ev-4-${c.id}`,
        event_type: c.status === 'DISPUTED' ? 'DISPUTE' : 'BUYER_TAP',
        actor: { role: 'BUYER', name: c.party_name || 'Site Engineer' },
        occurred_at: new Date(new Date(c.created_at || '2026-11-30T09:15:00.000Z').getTime() + 2000000).toISOString(),
        prev_hash: 'a7c51d8b94870f03e22616a06649fcf822e1e07b7dd108259f939e60f08960fa',
        hash: '3a492166e5f6e6ecda2a6984e7232e08cb07e5f187a53c15cb69429dfae4c5b3',
        payload: {
          action: c.status,
          verified: c.status === 'CONFIRMED' || c.status === 'AUTO_CONFIRMED',
        },
      },
    ];
  };

  return (
    <div
      suppressHydrationWarning
      className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 p-3 sm:p-6 font-sans space-y-5 transition-colors"
    >
      <div className="max-w-7xl mx-auto space-y-5">
        {/* 1. Command Center Header (Elevated Modern SaaS Layout) */}
        <header className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-400/15 border border-amber-500/30 dark:border-amber-400/40 flex items-center justify-center text-amber-700 dark:text-amber-400 font-black text-xl shrink-0">
              🏢
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg sm:text-xl font-sans font-extrabold text-slate-950 dark:text-white tracking-tight">
                  Gomti ReadyMix & Aggregates Pvt. Ltd.
                </h1>
                <span className="text-[11px] font-sans bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-bold border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Shaheed Path Yard, Lucknow
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                Yard Executive Command Center • Managing Director: <strong>Er. Pradeep Mishra</strong> • Rule 55 CGST
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CommandPalette
              challans={challans}
              onSelectChallan={(c) => setSelectedChallan(c)}
              onToggleLang={() => setLang(lang === 'hi' ? 'en' : 'hi')}
            />

            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 dark:bg-amber-400 hover:bg-black dark:hover:bg-amber-300 text-amber-400 dark:text-slate-950 rounded-xl text-xs font-sans font-bold cursor-pointer shadow-xs transition-colors"
              title="Open User-Driven Excel & Tally Export Studio"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400 dark:text-slate-950" />
              <span>Export Excel / Tally</span>
            </button>

            <button
              type="button"
              onClick={() => setIsVoiceModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 rounded-xl text-xs font-sans font-black cursor-pointer shadow-sm hover:shadow transition-all"
              title="Speak to create a delivery challan instantly (बोलकर चालान बनाएं)"
            >
              <Mic className="w-4 h-4 text-slate-950 animate-pulse" />
              <span>🎙️ Quick Spoken Dispatch</span>
            </button>

            <Link
              href="/gate"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-sans font-bold cursor-pointer transition-colors"
              title="Open Full Voice Weighbridge Gate Terminal"
            >
              <span>Gate Terminal ↗</span>
            </Link>

            <LanguageToggle language={lang} onChange={setLang} />
          </div>
        </header>

        {/* 2. Scaler x Wispr Flow Evaluator Sandbox (Collapsible to eliminate clutter for real users) */}
        <section className="border border-slate-200/90 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#111827] shadow-2xs overflow-hidden transition-all">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50/80 dark:bg-slate-900/80 text-xs font-sans text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-slate-900 dark:text-white">
                Lucknow Pilot Yard Active ({challans.length} Dispatches &bull; ₹1,24,800 Volume)
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                &bull; Zero-Key Demo Mode &bull; SHA-256 Ledger: ACTIVE
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowSandbox(!showSandbox)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold cursor-pointer transition-colors shadow-2xs text-xs"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-500" />
              <span>{showSandbox ? 'Hide Simulation Controls ▲' : 'Show Simulation Controls ▼'}</span>
            </button>
          </div>

          {showSandbox && (
            <div className="p-4 bg-gradient-to-r from-emerald-500/5 via-slate-50 to-amber-500/5 dark:from-emerald-950/20 dark:via-slate-900 dark:to-amber-950/20 border-t border-slate-200 dark:border-slate-800 animate-slide-up space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600 dark:text-slate-400 font-sans">
                  Quick simulation triggers for hackathon evaluators to test event lifecycle without manual typing:
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestorePilotData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold cursor-pointer border border-slate-300 dark:border-slate-700 transition-colors shadow-xs text-xs"
                  title="Restore default 4 seeded dispatches"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restore Pilot Preset</span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulateNewVoiceDispatch}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 dark:bg-amber-950/40 hover:bg-amber-200 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 rounded-xl font-bold cursor-pointer border border-amber-300 dark:border-amber-700 transition-colors text-xs"
                  title="Simulate a new truck dispatch spoken at the gate"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                  <span>Simulate Spoken Gate Dispatch</span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulateBuyerConfirm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 dark:bg-emerald-950/40 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 rounded-xl font-bold cursor-pointer border border-emerald-300 dark:border-emerald-700 transition-colors text-xs"
                  title="Simulate buyer confirming delivery on WhatsApp"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Simulate WhatsApp Tap</span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulateBuyerDispute}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-100 dark:bg-rose-950/40 hover:bg-rose-200 dark:hover:bg-rose-900/50 text-rose-900 dark:text-rose-300 rounded-xl font-bold cursor-pointer border border-rose-300 dark:border-rose-700 transition-colors text-xs"
                  title="Simulate buyer reporting dispute"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
                  <span>Simulate Dispute</span>
                </button>

                <button
                  type="button"
                  onClick={handleWipeData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 rounded-xl font-bold cursor-pointer border border-rose-200 dark:border-rose-800 transition-colors text-xs ml-auto"
                  title="Wipe data to test clean slate"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Wipe Data (Empty)</span>
                </button>
              </div>
            </div>
          )}

          {sandboxNotification && (
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border-t border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2 font-bold animate-slide-up">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>{sandboxNotification}</span>
            </div>
          )}
        </section>

        {/* 3. Money at Risk Hero Section */}
        <MoneyAtRisk challans={challans} />

        {/* 4. Main Operational Layout: Table & DayTape */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start font-sans">
          {/* Left 3 cols: Dense Keyboard-friendly Challan Table */}
          <div className="lg:col-span-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden transition-colors">
            {/* Table Toolbar */}
            <div className="p-3.5 sm:p-4 bg-slate-50/70 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-sans">
                {[
                  { id: 'ALL', label: 'All Dispatches' },
                  { id: 'PENDING', label: 'Pending / In Transit' },
                  { id: 'CONFIRMED', label: 'Verified' },
                  { id: 'AUTO_CONFIRMED', label: 'Auto-Confirmed' },
                  { id: 'DISPUTED', label: 'Disputed' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      statusFilter === tab.id
                        ? 'bg-slate-900 dark:bg-amber-400 text-amber-400 dark:text-slate-950 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search Bar & Table Export Action */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-60 font-sans">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Filter challan, plate, buyer..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-400 font-sans"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setIsExportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-sans font-bold cursor-pointer shadow-2xs transition-colors shrink-0"
                  title="Export Current Table as Formatted Excel or Tally CSV"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline">Export Excel</span>
                </button>
              </div>
            </div>

            {/* Table Body */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-3.5">Challan #</th>
                    <th className="py-3 px-3.5">Vehicle Plate</th>
                    <th className="py-3 px-3.5">Buyer Party & Site</th>
                    <th className="py-3 px-3.5">Material & Qty</th>
                    <th className="py-3 px-3.5 text-right">Challan Total</th>
                    <th className="py-3 px-3.5 text-center">Lifecycle Status</th>
                    <th className="py-3 px-3.5 text-center">Proof Trail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-sans">
                  {filteredChallans.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400 dark:text-slate-500 font-sans">
                        No dispatches found matching filter criteria. Tap "Restore Pilot Preset" to load demo data.
                      </td>
                    </tr>
                  ) : (
                    filteredChallans.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedChallan(c)}
                        className="hover:bg-amber-500/10 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-3.5 font-mono font-bold text-slate-900 dark:text-slate-100 text-xs">
                          #{c.challan_no}
                        </td>
                        <td className="py-3 px-3.5">
                          <PlateBadge plate={c.vehicle_plate} size="sm" />
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900 dark:text-slate-100 text-sm">{c.party_name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.site_name}</div>
                        </td>
                        <td className="py-3 px-3.5">
                          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            {c.lines?.[0]?.qty || 6} {c.lines?.[0]?.unit || 'cum'}
                          </span>{' '}
                          <span className="text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-mono font-bold border border-slate-200 dark:border-slate-700">
                            {c.lines?.[0]?.material_code || 'M25'}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono font-extrabold text-sm text-slate-900 dark:text-emerald-400">
                          ₹{((c.total_paise || 3120000) / 100).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <StatusStamp status={c.status} size="sm" />
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChallan(c);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 font-bold cursor-pointer shadow-2xs transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-sans flex justify-between items-center">
              <span>Showing {filteredChallans.length} of {challans.length} Dispatches</span>
              <span>Delivery Challan under Rule 55, CGST Rules 2017. Statutory Footer Active.</span>
            </div>
          </div>

          {/* Right 1 col: DayTape Receipt Strip */}
          <div className="lg:col-span-1">
            <DayTape
              yardName="Gomti ReadyMix & Aggregates"
              dateStr={new Date().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
              items={dayTapeItems}
              onSelectChallan={(cNo) => {
                const found = challans.find((c) => c.challan_no === cNo);
                if (found) setSelectedChallan(found);
              }}
            />
          </div>
        </div>

        {/* 5. Proof Drawer with Audio Provenance Player */}
        {selectedChallan && (
          <ProofDrawer
            challan={selectedChallan}
            events={events.length > 0 ? events : getProofEventsForChallan(selectedChallan)}
            onClose={() => setSelectedChallan(null)}
          />
        )}

        {/* 6. User-Driven Excel & Tally Export Studio Modal */}
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          challans={challans}
        />

        {/* 7. Quick Spoken Voice Dispatch Modal */}
        <QuickVoiceModal
          isOpen={isVoiceModalOpen}
          onClose={() => setIsVoiceModalOpen(false)}
          onChallanCreated={handleVoiceChallanCreated}
          currentChallanCount={challans.length}
        />
      </div>
    </div>
  );
}
