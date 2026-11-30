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

export default function YardDashboardPage() {
  const [lang, setLang] = useState<SupportedLanguage>('hi');
  const [challans, setChallans] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedChallan, setSelectedChallan] = useState<any | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/challans');
      const data = await res.json();
      setChallans(data.challans || []);
      setEvents(data.events || []);
    } catch {} finally {
      setLoading(false);
    }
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
        : c.challan_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.vehicle_plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.party_name.toLowerCase().includes(searchQuery.toLowerCase());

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

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111315] p-3 sm:p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* 1. Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111315] pb-3 bg-white p-4 rounded-sm shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#FBBF24] border border-[#78350F]" />
              <h1 className="text-base sm:text-lg font-mono font-black uppercase tracking-wider text-[#111315]">
                PRAMAAN YARD DASHBOARD (प्रमाण)
              </h1>
            </div>
            <div className="text-xs text-[#48525B] font-mono mt-0.5">
              Gomti ReadyMix & Aggregates Pvt. Ltd. • Er. Pradeep Mishra (Owner)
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

        {/* 2. Money at Risk Hero Section */}
        <MoneyAtRisk challans={challans} />

        {/* 3. Main Operational Layout: Table & DayTape */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
          {/* Left 3 cols: Dense Keyboard-friendly Challan Table */}
          <div className="lg:col-span-3 bg-white border-2 border-[#111315] rounded-sm shadow-sm overflow-hidden font-mono">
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

              {/* Search Box */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter challan, plate, party..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1 bg-white border rounded text-xs outline-none focus:border-[#111315]"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left divide-y divide-gray-200">
                <thead className="bg-[#111315] text-[#FBBF24] uppercase text-[10px] tracking-wider select-none">
                  <tr>
                    <th className="p-3">Challan #</th>
                    <th className="p-3">Vehicle Plate</th>
                    <th className="p-3">Buyer Party & Site</th>
                    <th className="p-3">Material & Qty</th>
                    <th className="p-3">Challan Total</th>
                    <th className="p-3">Lifecycle Status</th>
                    <th className="p-3 text-right">Proof Trail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredChallans.map((c) => {
                    const line = c.lines?.[0];
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedChallan(c)}
                        className="hover:bg-[#FEF08A]/20 cursor-pointer transition-colors group"
                      >
                        <td className="p-3 font-bold text-[#111315]">
                          <span className="group-hover:underline">#{c.challan_no}</span>
                          <div className="text-[10px] text-gray-400 font-normal">
                            {new Date(c.created_at).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>

                        <td className="p-3">
                          <PlateBadge plate={c.vehicle_plate} size="sm" />
                        </td>

                        <td className="p-3 font-sans">
                          <div className="font-bold text-[#111315]">{c.party_name}</div>
                          <div className="text-[11px] text-gray-500 font-mono">
                            Site: {c.site_name || 'Vibhuti Khand'}
                          </div>
                        </td>

                        <td className="p-3">
                          <div className="font-bold text-[#111315]">
                            {line?.qty || 6} {line?.unit || 'cum'}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {line?.material_code || 'M25'}
                          </div>
                        </td>

                        <td className="p-3 font-bold text-[#111315]">
                          ₹{(c.total_paise / 100).toLocaleString('en-IN')}
                        </td>

                        <td className="p-3">
                          <StatusStamp status={c.status} size="sm" />
                        </td>

                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChallan(c);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 group-hover:bg-[#111315] group-hover:text-[#FBBF24] rounded font-bold transition-colors cursor-pointer text-[11px]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Audit</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredChallans.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-gray-400 italic font-mono">
                        No dispatches found matching filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Scope Guard Legal Notice */}
            <div className="p-3 bg-gray-50 border-t border-gray-200 text-center text-[10px] text-[#48525B] font-mono uppercase">
              Delivery challan. Not a tax invoice. • Rule 55, CGST Rules 2017
            </div>
          </div>

          {/* Right 1 col: Physical DayTape Receipt Stream */}
          <div className="flex justify-center">
            <DayTape
              yardName="Gomti ReadyMix & Aggregates"
              dateStr={new Date().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
              items={dayTapeItems}
              onSelectChallan={(id) => {
                const found = challans.find((c) => c.id === id);
                if (found) setSelectedChallan(found);
              }}
            />
          </div>
        </div>
      </div>

      {/* Proof Drawer Modal */}
      {selectedChallan && (
        <ProofDrawer
          challan={selectedChallan}
          events={events.filter((e) => e.challan_id === selectedChallan.id)}
          onClose={() => setSelectedChallan(null)}
        />
      )}
    </div>
  );
}
