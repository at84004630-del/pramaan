'use client';

import React, { useState } from 'react';
import { ShieldCheck, ArrowLeft, Trash2, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function DpdpPrivacyPage() {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [requestType, setRequestType] = useState('DATA_DELETION');
  const [reason, setReason] = useState('');
  const [result, setResult] = useState<any | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/dpdp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requester_phone: phone,
          requester_name: name,
          request_type: requestType,
          reason,
        }),
      });
      const data = await res.json();
      setResult(data);
    } catch {}
  };

  return (
    <div className="w-full max-w-lg min-h-screen bg-[#F3F4F6] text-[#111315] p-4 font-sans space-y-4">
      <div className="border-b-2 border-[#111315] pb-2 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Gate</span>
        </Link>
        <span className="text-xs font-mono bg-[#111315] text-[#FBBF24] px-2 py-0.5 rounded font-bold">
          DPDP ACT 2023
        </span>
      </div>

      <div className="bg-white p-4 border-2 border-[#111315] rounded-sm shadow space-y-3 text-xs">
        <div className="flex items-center gap-2 text-[#059669] font-mono font-bold text-sm">
          <ShieldCheck className="w-5 h-5" />
          <span>Privacy Notice & Statutory Disclosures (DPDP Act, 2023)</span>
        </div>

        <div className="space-y-2 text-gray-700">
          <p>
            <strong>1. Purpose of Processing:</strong> Voice audio recorded at the dispatch booth is
            processed strictly to transcribe delivery instructions into statutory Delivery Challans
            under Rule 55 of CGST Rules 2017. Driver photographs and GPS coordinates are collected
            solely to verify physical material discharge at the contracted site.
          </p>
          <p>
            <strong>2. Data Retention Period:</strong> Personal data (voice recordings, driver phone
            numbers, GPS coordinates) is retained for <strong>180 days</strong> (configurable via{' '}
            <code>DPDP_RETENTION_DAYS</code>) before automatic cryptographic anonymization.
          </p>
          <p>
            <strong>3. Right to Correction and Erasure:</strong> Any driver or contractor engineer
            may submit a request below to inspect or delete their phone number or media.
          </p>
        </div>

        {/* Deletion / Correction Request Form */}
        <form onSubmit={handleSubmit} className="pt-3 border-t space-y-2">
          <div className="font-mono font-bold uppercase text-[11px] text-[#111315]">
            Submit DPDP Deletion / Correction Request:
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-mono block">Registered Phone Number:</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 00000"
              className="w-full p-2 border rounded font-mono text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-mono block">Requester Name:</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full p-2 border rounded text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-mono block">Request Type:</label>
            <select
              value={requestType}
              onChange={(e) => setRequestType(e.target.value)}
              className="w-full p-2 border rounded font-mono text-xs bg-white"
            >
              <option value="DATA_DELETION">Data Erasure / Deletion (डेटा हटाना)</option>
              <option value="DATA_CORRECTION">Data Rectification / Correction (सुधार)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-[#111315] hover:bg-black text-[#FBBF24] font-mono font-bold rounded cursor-pointer mt-2"
          >
            Submit Statutory Request
          </button>
        </form>

        {result && (
          <div className="p-3 bg-[#059669]/10 border border-[#059669] text-[#065F46] rounded font-mono text-[11px] space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#059669]" />
              <span>Request Successfully Logged</span>
            </div>
            <div>Ticket ID: {result.ticket_id}</div>
            <div className="font-sans text-gray-700">{result.message}</div>
          </div>
        )}
      </div>
    </div>
  );
}
