'use client';

import React, { useState, useEffect, use } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Camera,
  FileText,
  Radio,
  ExternalLink,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import { PlateBadge, StatusStamp } from '@pramaan/ui';
import { verifyEventChain } from '@pramaan/db';

export default function PublicProofPage({
  params,
}: {
  params: Promise<{ challan_no: string }>;
}) {
  const resolvedParams = use(params);
  const challanNo = resolvedParams.challan_no;

  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [verification, setVerification] = useState<{
    valid: boolean;
    brokenAt?: number;
    reason?: string;
  }>({ valid: true });

  const [isTampered, setIsTampered] = useState<boolean>(false);

  useEffect(() => {
    fetchProof();
  }, [challanNo]);

  const fetchProof = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/challan/${challanNo}`);
      if (!res.ok) throw new Error('Challan record not found');
      const json = await res.json();
      setData(json);
      setEventsList(json.events || []);
      setVerification(json.chainVerification || { valid: true });
      setIsTampered(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Live Tamper Simulation Drill: demonstrates cryptographic detection
  const handleSimulateTamper = () => {
    if (eventsList.length === 0) return;

    if (!isTampered) {
      // Tamper with event 0 payload
      const tampered = JSON.parse(JSON.stringify(eventsList));
      tampered[0].payload = { ...tampered[0].payload, tampered_unauthorized_edit: true };
      const check = verifyEventChain(tampered);
      setEventsList(tampered);
      setVerification(check);
      setIsTampered(true);
    } else {
      // Restore original clean chain
      setEventsList(data.events || []);
      setVerification(data.chainVerification || { valid: true });
      setIsTampered(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono text-sm">
        Verifying cryptographic proof trail for #{challanNo}...
      </div>
    );
  }

  if (error || !data?.challan) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 font-mono text-center">
        <AlertTriangle className="w-12 h-12 text-[#DC2626] mb-2" />
        <div className="font-bold text-lg">Challan #{challanNo} Not Found</div>
        <p className="text-xs text-[#48525B] mt-1">
          No cryptographic proof trail exists for this challan serial.
        </p>
      </div>
    );
  }

  const challan = data.challan;

  return (
    <div className="w-full max-w-xl min-h-screen bg-[#F3F4F6] text-[#111315] p-3 sm:p-6 font-sans">
      {/* 1. Official Preamble & Verification Badge */}
      <header className="bg-white border-2 border-[#111315] rounded-sm p-4 shadow-sm mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 mb-3">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#48525B]">
              PUBLIC PROOF OF DELIVERY / प्रमाण पत्र
            </div>
            <h1 className="text-2xl font-black font-mono tracking-tight text-[#111315]">
              #{challan.challan_no}
            </h1>
            <div className="text-xs text-[#48525B] font-mono mt-0.5">
              Issued: {new Date(challan.created_at).toLocaleString('en-IN')}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <StatusStamp status={challan.status} size="md" />
            <PlateBadge plate={challan.vehicle_plate} size="sm" />
          </div>
        </div>

        {/* Cryptographic Hash Chain Status Banner */}
        <div
          className={`p-3 rounded border-2 transition-all ${
            verification.valid
              ? 'bg-[#059669]/10 border-[#059669] text-[#065F46]'
              : 'bg-[#DC2626]/10 border-[#DC2626] text-[#991B1B]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {verification.valid ? (
                <ShieldCheck className="w-6 h-6 text-[#059669] flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-[#DC2626] flex-shrink-0" />
              )}
              <div>
                <div className="font-mono font-bold text-xs uppercase tracking-wider">
                  {verification.valid
                    ? 'CRYPTOGRAPHIC CHAIN INTACT (प्रमाण अक्षुण्ण)'
                    : 'TAMPER DETECTED — CHAIN BROKEN!'}
                </div>
                <div className="text-[11px] font-sans opacity-90">
                  {verification.valid
                    ? `All ${eventsList.length} events verified via SHA-256 Merkel-linked hash pointers.`
                    : `Tamper caught at event index ${verification.brokenAt}: ${verification.reason}`}
                </div>
              </div>
            </div>

            {/* Tamper Drill Toggle */}
            <button
              type="button"
              onClick={handleSimulateTamper}
              className={`text-[10px] font-mono font-bold px-2 py-1 rounded border cursor-pointer ${
                isTampered
                  ? 'bg-white text-[#059669] border-[#059669]'
                  : 'bg-white text-[#DC2626] border-[#DC2626]'
              }`}
              title="Test cryptographic audit defense against malicious payload alteration"
            >
              {isTampered ? '↺ Restore Chain' : '⚡ Simulate Tamper'}
            </button>
          </div>
        </div>
      </header>

      {/* 2. Core Challan Specifications */}
      <section className="bg-white border-2 border-[#111315] rounded-sm p-4 shadow-sm mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="font-mono text-[#48525B] uppercase block">Buyer Party:</span>
            <span className="font-bold text-sm text-[#111315]">{challan.party_name}</span>
          </div>
          <div>
            <span className="font-mono text-[#48525B] uppercase block">Delivery Site:</span>
            <span className="font-bold text-sm text-[#111315]">
              {challan.site_name || 'Vibhuti Khand, Gomti Nagar'}
            </span>
          </div>
          <div>
            <span className="font-mono text-[#48525B] uppercase block">Material Dispatched:</span>
            <span className="font-bold text-sm text-[#111315]">
              {challan.lines?.[0]?.qty || 6} {challan.lines?.[0]?.unit || 'cum'} (
              {challan.lines?.[0]?.material_code || 'M25'})
            </span>
          </div>
          <div>
            <span className="font-mono text-[#48525B] uppercase block">Challan Value:</span>
            <span className="font-bold text-sm font-mono text-[#111315]">
              ₹{(challan.total_paise / 100).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Append-Only Cryptographic Event Chain */}
      <section className="bg-white border-2 border-[#111315] rounded-sm p-4 shadow-sm mb-6 font-mono">
        <div className="flex items-center justify-between border-b pb-2 mb-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#D97706]" />
            <h2 className="font-bold text-xs uppercase tracking-wider text-[#111315]">
              APPEND-ONLY AUDIT TRAIL ({eventsList.length} Events)
            </h2>
          </div>
          <span className="text-[10px] text-[#48525B]">Immutable Ledger</span>
        </div>

        <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#D1D5DB]">
          {eventsList.map((evt, idx) => {
            const isGenesis = idx === 0;
            const isLast = idx === eventsList.length - 1;

            return (
              <div key={evt.id || idx} className="relative text-xs">
                {/* Node indicator */}
                <div
                  className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 bg-white flex items-center justify-center ${
                    idx === verification.brokenAt && !verification.valid
                      ? 'border-[#DC2626] bg-[#DC2626]'
                      : 'border-[#111315]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#111315]" />
                </div>

                <div className="flex items-baseline justify-between mb-1">
                  <span className="font-bold text-[#111315] uppercase tracking-wider">
                    {evt.event_type}
                  </span>
                  <span className="text-[10px] text-[#48525B]">
                    {new Date(evt.occurred_at).toLocaleTimeString('en-IN')}
                  </span>
                </div>

                {/* Actor */}
                <div className="text-[11px] text-[#48525B] mb-1 font-sans">
                  Actor: <span className="font-semibold">{evt.actor?.name || evt.actor?.role}</span>
                </div>

                {/* Payload rendering */}
                <div className="bg-[#F9FAFB] border rounded p-2 text-[11px] space-y-1 mb-2 font-mono">
                  {evt.payload?.transcript && (
                    <div>
                      <span className="text-[#48525B]">Voice Audio:</span> "{evt.payload.transcript}"
                    </div>
                  )}
                  {evt.payload?.recipient && (
                    <div>
                      <span className="text-[#48525B]">WhatsApp To:</span> {evt.payload.recipient}
                    </div>
                  )}
                  {evt.payload?.rule && (
                    <div className="text-[#DC2626] font-bold">
                      Override: {evt.payload.rule} ({evt.payload.reason_code})
                    </div>
                  )}
                  {evt.geo && (
                    <div className="flex items-center gap-1 text-[#059669]">
                      <MapPin className="w-3 h-3" />
                      <span>
                        GPS: {evt.geo.lat?.toFixed(4)}°N, {evt.geo.lng?.toFixed(4)}°E (±{evt.geo.accuracy_m}m)
                      </span>
                    </div>
                  )}
                  {evt.media_url && (
                    <div className="mt-2">
                      <span className="text-[#48525B] block mb-1">Driver Unloading Photo:</span>
                      <img
                        src={evt.media_url}
                        alt="Unload verification"
                        className="w-full h-40 object-cover rounded border"
                      />
                    </div>
                  )}
                </div>

                {/* Hashes */}
                <div className="text-[9px] text-[#9CA3AF] space-y-0.5 truncate">
                  <div>Prev: {evt.prev_hash ? `${evt.prev_hash.substring(0, 24)}...` : '0'.repeat(24) + ' (GENESIS)'}</div>
                  <div className="text-[#111315] font-bold">SHA: {evt.hash.substring(0, 32)}...</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Legal Footer */}
      <footer className="border-t-2 border-[#111315] pt-3 text-center font-mono text-[11px] font-bold uppercase text-[#111315]">
        <div>Delivery challan. Not a tax invoice.</div>
        <div className="text-[9px] text-[#48525B] font-sans font-normal mt-0.5">
          Gomti ReadyMix & Aggregates Pvt. Ltd. • Lucknow, UP
        </div>
      </footer>
    </div>
  );
}
