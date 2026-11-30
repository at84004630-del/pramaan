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
} from 'lucide-react';
import Link from 'next/link';
import { PlateBadge, StatusStamp } from '@pramaan/ui';

export default function BuyerSimulatorPage() {
  const [challans, setChallans] = useState<any[]>([]);
  const [selectedChallan, setSelectedChallan] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState<boolean>(false);
  const [disputeReason, setDisputeReason] = useState<string>('Slump loss / concrete set in transit');
  const [claimedQty, setClaimedQty] = useState<number>(5.0);

  useEffect(() => {
    fetchChallans();
  }, []);

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/challans');
      const data = await res.json();
      setChallans(data.challans || []);
      if (data.challans && data.challans.length > 0) {
        setSelectedChallan(data.challans[0]);
      }
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!selectedChallan) return;
    try {
      const gateUrl = process.env.NEXT_PUBLIC_GATE_URL || 'http://localhost:3000';
      const res = await fetch(`${gateUrl}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challan_no: selectedChallan.challan_no,
          event_type: 'BUYER_TAP',
          payload: {
            action: 'CONFIRM',
            phone: '+919876500001',
            client: 'WhatsApp Web / Simulator',
            confirmed_at: new Date().toISOString(),
          },
          actor: {
            role: 'BUYER',
            name: selectedChallan.party_name || 'Buyer Site Engineer',
          },
        }),
      });

      if (!res.ok) throw new Error('Confirmation failed');
      const data = await res.json();
      setSelectedChallan(data.challan);
      setActionNotice('Delivery confirmed! Status updated to CONFIRMED (सत्यापित).');
      fetchChallans();
    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  };

  const handleDispute = async () => {
    if (!selectedChallan) return;
    try {
      const gateUrl = process.env.NEXT_PUBLIC_GATE_URL || 'http://localhost:3000';
      const res = await fetch(`${gateUrl}/api/events`, {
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
      });

      if (!res.ok) throw new Error('Dispute failed');
      const data = await res.json();
      setSelectedChallan(data.challan);
      setShowDisputeModal(false);
      setActionNotice('Dispute logged! Status updated to DISPUTED (विवादित).');
      fetchChallans();
    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#E5E7EB] text-[#111315] p-4 sm:p-6 flex flex-col items-center font-sans">
      {/* Top Bar */}
      <div className="w-full max-w-md flex items-center justify-between mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#111315] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
        <span className="text-xs font-mono bg-[#111315] text-[#FBBF24] px-2 py-0.5 rounded font-bold">
          BUYER SIMULATOR
        </span>
      </div>

      {/* Mobile Mockup Frame */}
      <div className="w-full max-w-sm bg-[#0B141A] rounded-[36px] p-3 shadow-2xl border-4 border-[#374151] flex flex-col h-[700px] overflow-hidden">
        {/* WhatsApp Top Bar */}
        <div className="bg-[#202C33] text-white p-3 rounded-t-[26px] flex items-center justify-between border-b border-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#00A884] flex items-center justify-center font-mono font-bold text-xs">
              P
            </div>
            <div>
              <div className="font-bold text-xs">Pramaan Yard Dispatch</div>
              <div className="text-[10px] text-gray-400">Gomti ReadyMix • Verified Business</div>
            </div>
          </div>
          <div className="text-[10px] text-[#00A884] font-mono font-bold">WHATSAPP</div>
        </div>

        {/* WhatsApp Chat Body */}
        <div
          className="flex-1 p-3 overflow-y-auto space-y-3 font-sans text-xs"
          style={{
            backgroundImage:
              'radial-gradient(#1F2C34 1px, transparent 1px), radial-gradient(#1F2C34 1px, #0B141A 1px)',
            backgroundSize: '16px 16px',
          }}
        >
          {/* Challan Selector */}
          <div className="bg-[#182229] p-2 rounded text-gray-300 font-mono text-[11px] space-y-1">
            <span className="text-[10px] text-gray-400 uppercase block">Select Incoming Challan:</span>
            <select
              value={selectedChallan?.challan_no || ''}
              onChange={(e) => {
                const found = challans.find((c) => c.challan_no === e.target.value);
                if (found) {
                  setSelectedChallan(found);
                  setActionNotice(null);
                }
              }}
              className="w-full bg-[#111B21] border border-gray-700 text-white p-1.5 rounded outline-none"
            >
              {challans.map((c) => (
                <option key={c.id} value={c.challan_no}>
                  #{c.challan_no} — {c.party_name} ({c.status})
                </option>
              ))}
            </select>
          </div>

          {actionNotice && (
            <div className="p-2 bg-[#00A884]/20 border border-[#00A884] text-[#00A884] rounded text-center font-mono text-[11px]">
              {actionNotice}
            </div>
          )}

          {/* Incoming WhatsApp Challan Bubble */}
          {selectedChallan && (
            <div className="bg-[#005C4B] text-white p-3.5 rounded-lg rounded-tl-none max-w-[95%] shadow space-y-2">
              <div className="flex justify-between items-start border-b border-[#00A884]/40 pb-2">
                <div>
                  <div className="font-bold text-sm">Pramaan Delivery Challan</div>
                  <div className="text-[10px] text-gray-300 font-mono">
                    #{selectedChallan.challan_no}
                  </div>
                </div>
                <StatusStamp status={selectedChallan.status} size="sm" />
              </div>

              <div className="space-y-1 text-xs text-gray-200">
                <div>
                  <span className="text-gray-400">Buyer:</span>{' '}
                  <span className="font-semibold">{selectedChallan.party_name}</span>
                </div>
                <div>
                  <span className="text-gray-400">Site:</span>{' '}
                  <span>{selectedChallan.site_name || 'Vibhuti Khand'}</span>
                </div>
                <div className="pt-1">
                  <PlateBadge plate={selectedChallan.vehicle_plate} size="sm" />
                </div>
                <div className="pt-1">
                  <span className="text-gray-400">Material:</span>{' '}
                  <span className="font-bold">
                    {selectedChallan.lines?.[0]?.qty || 6} {selectedChallan.lines?.[0]?.unit || 'cum'}{' '}
                    ({selectedChallan.lines?.[0]?.material_code || 'M25'})
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Value:</span>{' '}
                  <span className="font-mono font-bold text-white">
                    ₹{(selectedChallan.total_paise / 100).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Scope Guard Legal Note */}
              <div className="border-t border-[#00A884]/30 pt-1.5 text-[9px] text-gray-300 font-mono text-center">
                Delivery challan. Not a tax invoice.
              </div>

              <div className="text-right text-[9px] text-gray-300 flex items-center justify-end gap-1">
                <span>10:42 AM</span>
                <CheckCheck className="w-3 h-3 text-[#53BDEB]" />
              </div>

              {/* Interactive WhatsApp Buttons */}
              <div className="pt-2 border-t border-[#00A884]/40 space-y-1.5 font-mono">
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={selectedChallan.status === 'CONFIRMED'}
                  className={`w-full py-2 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    selectedChallan.status === 'CONFIRMED'
                      ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
                      : 'bg-[#00A884] hover:bg-[#029070] text-white active:scale-95'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {selectedChallan.status === 'CONFIRMED'
                      ? 'DELIVERY CONFIRMED ✓'
                      : '✅ Confirm Delivery (स्वीकार करें)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDisputeModal(true)}
                  disabled={selectedChallan.status === 'DISPUTED'}
                  className={`w-full py-2 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    selectedChallan.status === 'DISPUTED'
                      ? 'bg-red-900 text-red-200 cursor-not-allowed'
                      : 'bg-[#202C33] hover:bg-[#182229] text-[#EF4444] border border-[#EF4444]/40 active:scale-95'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>
                    {selectedChallan.status === 'DISPUTED'
                      ? 'DISPUTE ACTIVE ⚠️'
                      : '⚠️ Report Short/Issue (समस्या)'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* WhatsApp Footer */}
        <div className="bg-[#202C33] p-2 rounded-b-[26px] flex items-center text-xs text-gray-400 font-mono">
          <div className="w-full bg-[#2A3942] rounded-full px-3 py-1.5 text-[11px] text-gray-400">
            Reply via interactive buttons above...
          </div>
        </div>
      </div>

      {/* Dispute Modal */}
      {showDisputeModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 font-sans">
          <div className="bg-white max-w-sm w-full p-4 rounded-sm border-2 border-[#DC2626] shadow-xl space-y-3 text-xs">
            <div className="font-mono font-bold text-sm text-[#DC2626] flex items-center gap-1.5 border-b pb-2">
              <AlertTriangle className="w-4 h-4" />
              <span>Report Delivery Issue (समस्या दर्ज करें)</span>
            </div>

            <p className="text-[#48525B]">
              Specify discrepancy for Challan #{selectedChallan?.challan_no}:
            </p>

            <div className="space-y-1">
              <label className="font-mono font-bold block text-[11px]">Actual Received Quantity:</label>
              <input
                type="number"
                step="0.1"
                value={claimedQty}
                onChange={(e) => setClaimedQty(parseFloat(e.target.value))}
                className="w-full p-2 border rounded font-mono text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="font-mono font-bold block text-[11px]">Reason / कारण:</label>
              <textarea
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="w-full p-2 border rounded resize-none h-16 text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2 font-mono">
              <button
                type="button"
                onClick={() => setShowDisputeModal(false)}
                className="flex-1 py-2 border rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDispute}
                className="flex-1 py-2 bg-[#DC2626] text-white font-bold rounded cursor-pointer"
              >
                Log Dispute
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
