'use client';

import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Send,
  ShieldCheck,
  CheckCheck,
  Phone,
  Video,
  MoreVertical,
  ChevronLeft,
  Clock,
  Sparkles,
  Info,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import { PlateBadge, StatusStamp } from '@pramaan/ui';

const INITIAL_SIM_CHALLANS = [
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
    id: 'ch-003',
    challan_no: 'CH-2026-0003',
    status: 'SENT',
    party_name: 'Shree Balaji Infra',
    site_name: 'Shaheed Path Site #1',
    vehicle_plate: 'UP32 MN 8810',
    driver_name: 'Suresh Yadav',
    total_paise: 3080000,
    created_at: '2026-11-30T10:15:00.000Z',
    lines: [{ material_code: 'M30', qty: 5.5, unit: 'cum', rate_paise: 560000, amount_paise: 3080000 }],
  },
];

export default function BuyerSimulatorPage() {
  const [challans, setChallans] = useState<any[]>(INITIAL_SIM_CHALLANS);
  const [selectedChallan, setSelectedChallan] = useState<any | null>(INITIAL_SIM_CHALLANS[1]);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState<boolean>(false);
  const [disputeReason, setDisputeReason] = useState<string>('Slump loss / concrete set in transit');
  const [claimedQty, setClaimedQty] = useState<number>(5.0);
  const [repliedMessages, setRepliedMessages] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchChallans();
  }, []);

  const fetchChallans = async () => {
    try {
      const res = await fetch('/api/challans');
      if (!res.ok) return;
      const data = await res.json();
      if (data.challans && data.challans.length > 0) {
        setChallans(data.challans);
        const pending = data.challans.find((c: any) => c.status === 'SENT') || data.challans[0];
        setSelectedChallan(pending);
      }
    } catch {}
  };

  const handleConfirm = async () => {
    if (!selectedChallan) return;
    try {
      const gateUrl = process.env.NEXT_PUBLIC_GATE_URL || 'http://localhost:3000';
      fetch(`${gateUrl}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challan_no: selectedChallan.challan_no,
          event_type: 'BUYER_TAP',
          payload: {
            action: 'CONFIRM',
            phone: '+919876500001',
            client: 'WhatsApp Cloud API / Interactive Tap',
            confirmed_at: new Date().toISOString(),
          },
          actor: {
            role: 'BUYER',
            name: selectedChallan.party_name || 'Buyer Site Engineer',
          },
        }),
      }).catch(() => {});
    } catch {}

    const updated = { ...selectedChallan, status: 'CONFIRMED' };
    setSelectedChallan(updated);
    setChallans((prev) => prev.map((c) => (c.challan_no === selectedChallan.challan_no ? updated : c)));
    setRepliedMessages((prev) => ({
      ...prev,
      [selectedChallan.challan_no]: '✅ Delivery confirmed at site pour without issues.',
    }));
    setActionNotice('Receipt confirmed! Status updated to CONFIRMED (सत्यापित) on cryptographic ledger.');
  };

  const handleDispute = async () => {
    if (!selectedChallan) return;
    try {
      const gateUrl = process.env.NEXT_PUBLIC_GATE_URL || 'http://localhost:3000';
      fetch(`${gateUrl}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challan_no: selectedChallan.challan_no,
          event_type: 'DISPUTE',
          payload: {
            dispute_type: 'SHORT_QUANTITY_OR_QUALITY',
            claimed_quantity: claimedQty,
            expected_quantity: selectedChallan.lines?.[0]?.qty || 6,
            reason: disputeReason,
            reported_at: new Date().toISOString(),
          },
          actor: {
            role: 'BUYER',
            name: selectedChallan.party_name || 'Buyer Site Engineer',
          },
        }),
      }).catch(() => {});
    } catch {}

    const updated = { ...selectedChallan, status: 'DISPUTED' };
    setSelectedChallan(updated);
    setChallans((prev) => prev.map((c) => (c.challan_no === selectedChallan.challan_no ? updated : c)));
    setRepliedMessages((prev) => ({
      ...prev,
      [selectedChallan.challan_no]: `⚠️ Disputed: ${claimedQty} cum accepted instead of ${selectedChallan.lines?.[0]?.qty || 6} cum. Reason: ${disputeReason}`,
    }));
    setShowDisputeModal(false);
    setActionNotice('Dispute flagged on ledger! Money at risk alerted on Owner Dashboard.');
  };

  const handleResetStatus = () => {
    if (!selectedChallan) return;
    const updated = { ...selectedChallan, status: 'SENT' };
    setSelectedChallan(updated);
    setChallans((prev) => prev.map((c) => (c.challan_no === selectedChallan.challan_no ? updated : c)));
    setRepliedMessages((prev) => {
      const copy = { ...prev };
      delete copy[selectedChallan.challan_no];
      return copy;
    });
    setActionNotice(`Status for #${selectedChallan.challan_no} reset to SENT (In Transit) for testing.`);
  };

  return (
    <div
      suppressHydrationWarning
      className="min-h-screen bg-[#F0F2F5] text-[#111315] p-3 sm:p-6 font-sans"
    >
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#111315] hover:text-[#059669] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Yard Command Center</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-[#00A884] text-white px-2 py-0.5 rounded font-bold shadow-xs">
              WHATSAPP BSP SIMULATOR
            </span>
          </div>
        </div>

        {/* 2-Column Desktop Grid: Phone Mockup on Left, Technical Explanation on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (Cols 1-6): Realistic WhatsApp Phone Frame */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-sm bg-[#111B21] rounded-[44px] p-3 shadow-2xl border-4 border-[#374151] flex flex-col h-[740px] overflow-hidden relative">
              {/* iPhone Notch / Speaker Grill */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-4 bg-black rounded-full z-20" />

              {/* WhatsApp App Header */}
              <div className="bg-[#008069] text-white pt-6 pb-2.5 px-3 rounded-t-[32px] flex items-center justify-between shadow-md z-10">
                <div className="flex items-center gap-2">
                  <ChevronLeft className="w-5 h-5 cursor-pointer" />
                  <div className="w-9 h-9 rounded-full bg-white text-[#008069] flex items-center justify-center font-mono font-black text-xs shadow-inner">
                    GR
                  </div>
                  <div>
                    <div className="font-bold text-xs flex items-center gap-1">
                      <span>Gomti ReadyMix Dispatch</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#25D366] fill-[#25D366]" />
                    </div>
                    <div className="text-[10px] text-emerald-100 opacity-90">Official Business Account • Online</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-white">
                  <Video className="w-4 h-4 cursor-pointer opacity-90" />
                  <Phone className="w-4 h-4 cursor-pointer opacity-90" />
                  <MoreVertical className="w-4 h-4 cursor-pointer opacity-90" />
                </div>
              </div>

              {/* Challan Selector Strip */}
              <div className="bg-[#1F2C34] p-2 border-b border-gray-700 text-white font-mono text-xs flex items-center justify-between gap-2">
                <span className="text-[10px] text-gray-300 uppercase">Incoming:</span>
                <select
                  value={selectedChallan?.challan_no || ''}
                  onChange={(e) => {
                    const found = challans.find((c) => c.challan_no === e.target.value);
                    if (found) {
                      setSelectedChallan(found);
                      setActionNotice(null);
                    }
                  }}
                  className="bg-[#111B21] border border-gray-600 text-white text-[11px] p-1 rounded outline-none flex-1 truncate"
                >
                  {challans.map((c) => (
                    <option key={c.id} value={c.challan_no}>
                      #{c.challan_no} — {c.party_name} ({c.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* WhatsApp Chat Wallpaper Body */}
              <div
                className="flex-1 p-3 overflow-y-auto space-y-3 font-sans text-xs"
                style={{
                  backgroundColor: '#EFEAE2',
                  backgroundImage:
                    'radial-gradient(#CBD5E1 1px, transparent 1px), radial-gradient(#CBD5E1 1px, #EFEAE2 1px)',
                  backgroundSize: '16px 16px',
                }}
              >
                {/* Date Stamp Pill */}
                <div className="flex justify-center">
                  <span className="bg-white/80 backdrop-blur-xs text-gray-600 text-[10px] px-2 py-0.5 rounded shadow-xs uppercase font-mono">
                    Today
                  </span>
                </div>

                {/* WhatsApp Security Disclosure */}
                <div className="bg-[#FFF3C4] border border-[#FDE047] text-[#854D0E] p-2 rounded text-[10px] text-center font-mono shadow-xs">
                  🔒 Messages and delivery certificates are cryptographically hash-chained by Pramaan.
                </div>

                {/* Incoming Delivery Challan Message Bubble */}
                {selectedChallan && (
                  <div className="space-y-1 max-w-[92%]">
                    <div className="bg-white text-gray-900 p-3 rounded-lg rounded-tl-none shadow-sm space-y-2 border border-gray-200">
                      <div className="flex justify-between items-start border-b border-gray-200 pb-2">
                        <div>
                          <div className="text-[10px] font-mono font-black text-[#008069] uppercase">
                            DELIVERY CHALLAN DISPATCHED
                          </div>
                          <div className="font-mono font-black text-base text-gray-900">
                            #{selectedChallan.challan_no}
                          </div>
                        </div>
                        <StatusStamp status={selectedChallan.status} size="sm" />
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Buyer:</span>
                          <span className="font-bold text-gray-900">{selectedChallan.party_name}</span>
                        </div>

                        <div className="flex justify-between">
                          <span className="text-gray-500">Site:</span>
                          <span className="text-gray-800">{selectedChallan.site_name || 'Vibhuti Khand'}</span>
                        </div>

                        <div className="flex justify-between items-center pt-1">
                          <span className="text-gray-500">Vehicle:</span>
                          <PlateBadge plate={selectedChallan.vehicle_plate} size="sm" />
                        </div>

                        <div className="flex justify-between items-center pt-1 border-t border-dashed border-gray-200">
                          <span className="text-gray-500">Material & Qty:</span>
                          <span className="font-bold text-gray-900">
                            {selectedChallan.lines?.[0]?.qty || 6} {selectedChallan.lines?.[0]?.unit || 'cum'} (
                            {selectedChallan.lines?.[0]?.material_code || 'M25'})
                          </span>
                        </div>

                        <div className="flex justify-between items-center">
                          <span className="text-gray-500">Value (Paise):</span>
                          <span className="font-mono font-black text-sm text-gray-900">
                            ₹{(selectedChallan.total_paise / 100).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <div className="text-[10px] text-gray-500 border-t pt-1 font-mono">
                        Delivery challan. Not a tax invoice. • Rule 55 CGST
                      </div>

                      <div className="flex justify-end items-center gap-1 text-[10px] text-gray-400 font-mono">
                        <span>10:47 AM</span>
                        <CheckCheck className="w-3.5 h-3.5 text-[#53BDEB]" />
                      </div>
                    </div>

                    {/* Interactive Action Buttons */}
                    {selectedChallan.status === 'SENT' ? (
                      <div className="space-y-1.5 pt-1">
                        <button
                          type="button"
                          onClick={handleConfirm}
                          className="w-full py-2.5 bg-[#008069] hover:bg-[#00705c] text-white rounded font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-98"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                          <span>✅ CONFIRM DELIVERY (डिलीवरी स्वीकारें)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowDisputeModal(true)}
                          className="w-full py-2 bg-white hover:bg-red-50 text-[#DC2626] border border-[#DC2626] rounded font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-98"
                        >
                          <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
                          <span>⚠️ REPORT SHORTAGE / DISPUTE (समस्या दर्ज करें)</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <div className="p-2.5 bg-white rounded border border-gray-200 text-center font-mono text-xs font-bold text-[#059669] flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                          <span>Action Logged: Status is {selectedChallan.status}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleResetStatus}
                          className="w-full py-2 bg-white hover:bg-gray-100 text-[#111315] border border-gray-400 rounded font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-[#B45309]" />
                          <span>🔄 Reset to In-Transit (परीक्षण हेतु पुनः शुरू करें)</span>
                        </button>
                      </div>
                    )}

                    {/* Buyer Response Bubble */}
                    {repliedMessages[selectedChallan.challan_no] && (
                      <div className="flex justify-end pt-2">
                        <div className="bg-[#D9FDD3] text-gray-900 p-2.5 rounded-lg rounded-tr-none shadow-xs text-xs space-y-1 max-w-[85%]">
                          <div>{repliedMessages[selectedChallan.challan_no]}</div>
                          <div className="flex justify-end items-center gap-1 text-[10px] text-gray-400 font-mono">
                            <span>10:48 AM</span>
                            <CheckCheck className="w-3.5 h-3.5 text-[#53BDEB]" />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column (Cols 7-12): Explanatory Technical & Regulatory Panel */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white border-2 border-[#111315] p-5 rounded-sm shadow-sm space-y-3 font-mono">
              <div className="flex items-center gap-2 border-b pb-2">
                <ShieldCheck className="w-5 h-5 text-[#059669]" />
                <h2 className="font-black text-sm uppercase text-[#111315]">
                  Zero-Install WhatsApp Delivery Architecture
                </h2>
              </div>

              <p className="text-xs text-[#48525B] leading-relaxed font-sans">
                In Indian construction sites, site engineers and contractors refuse to install proprietary enterprise apps. Pramaan delivers delivery challans directly over official **WhatsApp Business Platform (Cloud API)** with zero friction:
              </p>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 bg-gray-50 border rounded space-y-1">
                  <div className="font-bold text-[#111315]">1. One-Tap Site Confirmation</div>
                  <div className="text-[#6B7280] font-sans">
                    The engineer taps "Confirm Delivery" upon slump test approval. This dispatches an instant webhook to the append-only ledger, locking the delivery timestamp.
                  </div>
                </div>

                <div className="p-2.5 bg-gray-50 border rounded space-y-1">
                  <div className="font-bold text-[#111315]">2. Shortage / Slump Loss Dispute Flagging</div>
                  <div className="text-[#6B7280] font-sans">
                    If concrete sets in transit or volume falls short, the engineer taps "Report Dispute" and inputs accepted quantity, immediately alerting the yard owner.
                  </div>
                </div>

                <div className="p-2.5 bg-gray-50 border rounded space-y-1">
                  <div className="font-bold text-[#111315]">3. 4-Hour Auto-Confirmation Policy</div>
                  <div className="text-[#6B7280] font-sans">
                    If the buyer fails to tap within their agreed consent window (default 4 hours), the ledger transitions to <strong className="text-[#D97706]">AUTO_CONFIRMED</strong>, strictly segregated as *"Billable, unacknowledged"*.
                  </div>
                </div>
              </div>

              {actionNotice && (
                <div className="p-3 bg-[#D1FAE5] border-2 border-[#059669] text-[#065F46] rounded text-xs font-bold animate-fadeIn">
                  {actionNotice}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dispute Modal */}
      {showDisputeModal && selectedChallan && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border-4 border-[#DC2626] rounded-sm max-w-sm w-full p-4 shadow-2xl space-y-3 font-sans">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2 text-[#DC2626] font-mono font-bold text-sm">
                <AlertTriangle className="w-5 h-5" />
                <span>REPORT SHORTAGE / DISPUTE</span>
              </div>
            </div>

            <p className="text-xs text-[#48525B]">
              Enter the actual received volume and reason for shortage on Challan #{selectedChallan.challan_no}:
            </p>

            <div className="space-y-2 text-xs font-mono">
              <div>
                <label className="text-gray-500 block mb-1">Claimed Volume Received (cum):</label>
                <input
                  type="number"
                  step="0.5"
                  value={claimedQty}
                  onChange={(e) => setClaimedQty(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 border border-gray-300 rounded font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-gray-500 block mb-1">Dispute Reason:</label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded text-xs"
                >
                  <option value="Slump loss / concrete set in transit">Slump loss / concrete set in transit</option>
                  <option value="Volume short by pour measurement">Volume short by pour measurement</option>
                  <option value="Late delivery beyond pour window">Late delivery beyond pour window</option>
                  <option value="Wrong grade delivered">Wrong grade delivered</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDisputeModal(false)}
                className="flex-1 py-2 border border-gray-300 rounded text-xs font-mono cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDispute}
                className="flex-1 py-2 bg-[#DC2626] text-white rounded text-xs font-mono font-bold cursor-pointer"
              >
                Submit Dispute
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
