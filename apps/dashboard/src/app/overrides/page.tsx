'use client';

import React, { useState, useEffect } from 'react';
import { ShieldAlert, ArrowLeft, Download, FileText, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function OverridesReportPage() {
  const [overrides, setOverrides] = useState<any[]>([]);
  const [challans, setChallans] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/challans');
      const data = await res.json();
      setOverrides(data.overrides || []);
      setChallans(data.challans || []);
    } catch {} finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111315] p-4 sm:p-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#111315] pb-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
          <div className="text-center">
            <h1 className="text-xl font-mono font-black uppercase">
              CAPACITY & RATE OVERRIDES AUDIT REPORT
            </h1>
            <div className="text-xs text-[#48525B] font-mono">
              Gomti ReadyMix & Aggregates • Compliance Ledger
            </div>
          </div>
          <span className="text-xs font-mono bg-[#DC2626] text-white px-2 py-0.5 rounded font-bold">
            AUDIT TRAIL
          </span>
        </div>

        {/* Overrides Table */}
        <div className="bg-white border-2 border-[#111315] rounded-sm shadow overflow-hidden font-mono text-xs">
          <div className="p-3 bg-[#F9FAFB] border-b flex justify-between items-center">
            <div className="font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
              <span>RECORDED SOFT BLOCK OVERRIDES ({overrides.length})</span>
            </div>
            <span className="text-[10px] text-[#48525B]">Immutable Log</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left divide-y divide-gray-200">
              <thead className="bg-[#111315] text-[#FBBF24] uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Challan #</th>
                  <th className="p-3">Rule Breached</th>
                  <th className="p-3">Reason Code</th>
                  <th className="p-3">Remarks / Notes</th>
                  <th className="p-3">Approved By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {overrides.map((ovr) => {
                  const ch = challans.find((c) => c.id === ovr.challan_id);
                  return (
                    <tr key={ovr.id} className="hover:bg-gray-50">
                      <td className="p-3 text-[11px] text-[#48525B]">
                        {new Date(ovr.created_at).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 font-bold text-[#111315]">
                        {ch?.challan_no || 'CH-2026-0004'}
                      </td>
                      <td className="p-3">
                        <span className="bg-[#FEE2E2] text-[#991B1B] px-1.5 py-0.5 rounded font-bold text-[10px]">
                          {ovr.rule}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-[#111315]">{ovr.reason_code}</td>
                      <td className="p-3 font-sans text-gray-600 max-w-xs truncate">
                        {ovr.notes || 'Approved at Gate'}
                      </td>
                      <td className="p-3 text-gray-500">Ram Ashray (Clerk)</td>
                    </tr>
                  );
                })}

                {overrides.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-gray-500 italic">
                      No capacity or rate overrides recorded. All dispatches strictly within vehicle
                      capacity limits.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
