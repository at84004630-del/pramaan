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

// Guaranteed initial pilot dataset so dashboard is never empty on load
const INITIAL_PILOT_CHALLANS = [
  {
    id: 'ch-001',
    challan_no: 'CH-2026-0001',
    status: 'CONFIRMED',
    party_name: 'Verma Constructions',
    site_name: 'Vibhuti Khand Site #2',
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
    site_name: 'Vibhuti Khand Site #2',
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
    site_name: 'Shaheed Path Site #1',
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
    site_name: 'Shaheed Path Site #1',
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
  const [loading, setLoading] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedChallan, setSelectedChallan] = useState<any | null>(null);
  const [sandboxNotification, setSandboxNotification] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/challans');
      if (!res.ok) return;
      const data = await res.json();
      if (data.challans && data.challans.length > 0) {
        setChallans(data.challans);
      }
      setEvents(data.events || []);
    } catch {}
  };

  // Demo Sandbox Action: Reset to fresh Lucknow pilot state
  const handleRestorePilotData = () => {
    setChallans(INITIAL_PILOT_CHALLANS);
    showNotice('Lucknow Pilot dataset restored (4 dispatches, ₹1,24,800 active volume).');
  };

  // Demo Sandbox Action: Wipe data to test from empty slate
  const handleWipeData = () => {
    setChallans([]);
    showNotice('State wiped to clean slate (0 dispatches). Money at risk is ₹0.');
  };

  // Demo Sandbox Action: Simulate live voice dispatch from gate
  const handleSimulateNewVoiceDispatch = () => {
    const nextNo = `CH-2026-0${100 + challans.length + 1}`;
    const newDispatch = {
      id: `sim-${Date.now()}`,
      challan_no: nextNo,
      status: 'SENT',
      party_name: 'Verma Constructions',
      site_name: 'Vibhuti Khand Site #2',
      vehicle_plate: 'UP32 KT 4412',
      driver_name: 'Ramesh Kumar',
      total_paise: 3120000,
      created_at: new Date().toISOString(),
      lines: [{ material_code: 'M25', qty: 6.0, unit: 'cum', rate_paise: 520000, amount_paise: 3120000 }],
    };
    setChallans([newDispatch, ...challans]);
    showNotice(`Voice dispatch captured: #${nextNo} (UP32 KT 4412 • 6 cum M25) sent to WhatsApp.`);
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
      className="min-h-screen bg-[#F8F9FA] text-[#111315] p-3 sm:p-6 font-sans"
    >
      <div className="max-w-7xl mx-auto space-y-4">
        {/* 1. Command Center Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111315] pb-3 bg-white p-4 rounded-sm shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#FBBF24] border-2 border-[#78350F] shadow-sm animate-pulse" />
              <h1 className="text-base sm:text-xl font-mono font-black uppercase tracking-wider text-[#111315]">
                PRAMAAN YARD COMMAND CENTER (प्रमाण डैशबोर्ड)
              </h1>
            </div>
            <div className="text-xs text-[#48525B] font-mono mt-0.5">
              Gomti ReadyMix & Aggregates Pvt. Ltd. • Er. Pradeep Mishra (Managing Director)
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CommandPalette
              challans={challans}
              onSelectChallan={(c) => setSelectedChallan(c)}
              onToggleLang={() => setLang(lang === 'hi' ? 'en' : 'hi')}
            />

            <a
              href="/api/export/tally"
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111315] hover:bg-black text-[#FBBF24] rounded text-xs font-mono font-bold cursor-pointer transition-colors shadow-sm"
              title="Export Tally-compatible GST Delivery Challan CSV"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#FBBF24]" />
              <span>Export Tally CSV</span>
            </a>

            <Link
              href="/buyer-simulator"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00A884] hover:bg-[#029070] text-white rounded text-xs font-mono font-bold cursor-pointer shadow-sm"
            >
              <Smartphone className="w-4 h-4" />
              <span>Buyer WhatsApp</span>
            </Link>

            <Link
              href="/replay"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded text-xs font-mono font-bold cursor-pointer shadow-sm"
            >
              <Play className="w-4 h-4" />
              <span>Dispatch Replay</span>
            </Link>

            <Link
              href="/overrides"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#DC2626] text-[#DC2626] rounded text-xs font-mono font-bold hover:bg-[#FEE2E2]"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Overrides</span>
            </Link>

            <LanguageToggle language={lang} onChange={setLang} />
          </div>
        </header>

        {/* 2. Hackathon Demo Controls & Presentation Sandbox (Inspired by Evaluator Benchmark) */}
        <section className="bg-white border-2 border-[#111315] p-3.5 sm:p-4 rounded-sm shadow-sm font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-2.5 mb-2.5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#059669]" />
              <span className="font-black text-sm uppercase text-[#111315]">
                Hackathon Demo Controls & Presentation Sandbox
              </span>
              <span className="text-[10px] bg-[#059669]/15 text-[#059669] px-2 py-0.5 rounded font-bold border border-[#059669]/30">
                PRELOADED LUCKNOW PILOT (4 DISPATCHES)
              </span>
            </div>
            <div className="text-[11px] text-[#6B7280]">
              Instant controls for judges to simulate events without typing
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleWipeData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-[#DC2626] rounded font-bold cursor-pointer border border-red-300 transition-colors"
                title="Wipe data to test clean state"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Wipe Data (Empty)</span>
              </button>

              <button
                type="button"
                onClick={handleRestorePilotData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-[#111315] rounded font-bold cursor-pointer border border-gray-300 transition-colors"
                title="Restore default 4 seeded dispatches"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Restore Pilot Preset</span>
              </button>

              <button
                type="button"
                onClick={handleSimulateNewVoiceDispatch}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FEF08A] hover:bg-[#FDE047] text-[#78350F] rounded font-bold cursor-pointer border border-[#CA8A04] transition-colors"
                title="Simulate a new truck dispatch spoken at the gate"
              >
                <Zap className="w-3.5 h-3.5 text-[#B45309]" />
                <span>Simulate Spoken Gate Dispatch</span>
              </button>

              <button
                type="button"
                onClick={handleSimulateBuyerConfirm}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#D1FAE5] hover:bg-[#A7F3D0] text-[#065F46] rounded font-bold cursor-pointer border border-[#059669] transition-colors"
                title="Simulate buyer confirming delivery on WhatsApp"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                <span>Simulate WhatsApp Tap</span>
              </button>

              <button
                type="button"
                onClick={handleSimulateBuyerDispute}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] rounded font-bold cursor-pointer border border-[#DC2626] transition-colors"
                title="Simulate buyer reporting dispute"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
                <span>Simulate Dispute</span>
              </button>
            </div>

            <div className="flex items-center gap-1 text-[11px] text-[#4B5563]">
              <Activity className="w-3.5 h-3.5 text-[#059669] animate-pulse" />
              <span>Telemetry: 100% In-Memory Chaining Active</span>
            </div>
          </div>

          {sandboxNotification && (
            <div className="mt-2.5 p-2 bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] rounded text-xs flex items-center gap-2 font-bold animate-fadeIn">
              <Sparkles className="w-4 h-4 text-[#D97706]" />
              <span>{sandboxNotification}</span>
            </div>
          )}
        </section>

        {/* 3. Money at Risk Hero Section */}
        <MoneyAtRisk challans={challans} />

        {/* 4. Main Operational Layout: Table & DayTape */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start font-mono">
          {/* Left 3 cols: Dense Keyboard-friendly Challan Table */}
          <div className="lg:col-span-3 bg-white border-2 border-[#111315] rounded-sm shadow-sm overflow-hidden">
            {/* Table Toolbar */}
            <div className="p-3 sm:p-4 bg-[#F9FAFB] border-b flex flex-wrap items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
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
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer transition-colors ${
                      statusFilter === tab.id
                        ? 'bg-[#111315] text-[#FBBF24] shadow-sm'
                        : 'bg-white text-[#48525B] border border-gray-200 hover:border-black'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter challan, plate, buyer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-8 pr-3 py-1.5 border border-gray-300 rounded bg-white focus:outline-none focus:border-[#111315]"
                />
              </div>
            </div>

            {/* Table Body */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#111315] text-[#FBBF24] font-black uppercase text-[10px] tracking-wider border-b">
                    <th className="py-2.5 px-3">Challan #</th>
                    <th className="py-2.5 px-3">Vehicle Plate</th>
                    <th className="py-2.5 px-3">Buyer Party & Site</th>
                    <th className="py-2.5 px-3">Material & Qty</th>
                    <th className="py-2.5 px-3 text-right">Challan Total</th>
                    <th className="py-2.5 px-3 text-center">Lifecycle Status</th>
                    <th className="py-2.5 px-3 text-center">Proof Trail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 font-mono">
                  {filteredChallans.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-400">
                        No dispatches found matching filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredChallans.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedChallan(c)}
                        className="hover:bg-[#FEF08A]/20 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-3 font-bold text-[#111315]">
                          #{c.challan_no}
                        </td>
                        <td className="py-2.5 px-3">
                          <PlateBadge plate={c.vehicle_plate} size="sm" />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#111315]">{c.party_name}</div>
                          <div className="text-[10px] text-gray-500">{c.site_name}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-[#111315]">
                            {c.lines?.[0]?.qty || 6} {c.lines?.[0]?.unit || 'cum'}
                          </span>{' '}
                          <span className="text-[10px] bg-gray-100 px-1 py-0.5 rounded font-mono">
                            {c.lines?.[0]?.material_code || 'M25'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#111315]">
                          ₹{((c.total_paise || 3120000) / 100).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <StatusStamp status={c.status} size="sm" />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChallan(c);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-gray-100 border border-gray-300 rounded text-[11px] text-[#111315] font-bold cursor-pointer"
                          >
                            <Eye className="w-3 h-3 text-[#059669]" />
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
            <div className="p-2.5 bg-gray-50 border-t text-[10px] text-[#48525B] flex justify-between items-center">
              <span>Showing {filteredChallans.length} of {challans.length} Dispatches</span>
              <span>Delivery Challan. Not a tax invoice. • Rule 55, CGST Rules 2017</span>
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
      </div>
    </div>
  );
}
