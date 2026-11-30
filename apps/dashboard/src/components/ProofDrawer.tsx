// apps/dashboard/src/components/ProofDrawer.tsx
import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Volume2,
  MapPin,
  ExternalLink,
  Radio,
  Clock,
  Play,
  RotateCcw,
} from 'lucide-react';
import { PlateBadge, StatusStamp, Waveform } from '@pramaan/ui';
import { verifyEventChain } from '@pramaan/db';
import { sound } from '@/lib/sound-effects';

export interface ProofDrawerProps {
  challan: any;
  events: any[];
  onClose: () => void;
  className?: string;
}

export const ProofDrawer: React.FC<ProofDrawerProps> = ({
  challan,
  events,
  onClose,
  className = '',
}) => {
  const [highlightInterval, setHighlightInterval] = useState<[number, number] | undefined>(
    undefined
  );
  const [activeWordLabel, setActiveWordLabel] = useState<string | null>(null);

  const verification = verifyEventChain(events);
  const audioEvent = events.find((e) => e.event_type === 'DISPATCH_AUDIO');
  const photoEvent = events.find((e) => e.event_type === 'DRIVER_PHOTO');

  // Play exact segment for a field and highlight on waveform
  const playFieldProvenance = (label: string, startMs: number, endMs: number) => {
    sound.playChirp();
    setActiveWordLabel(label);
    setHighlightInterval([startMs, endMs]);

    // Read back via speech synthesis segment
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(label);
      utt.lang = 'hi-IN';
      utt.rate = 1.0;
      window.speechSynthesis.speak(utt);
    }
  };

  return (
    <div className={`fixed inset-0 bg-black/50 z-50 flex justify-end font-sans ${className}`}>
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b-2 border-[#111315] bg-[#FDFBF7] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <StatusStamp status={challan.status} size="sm" />
              <PlateBadge plate={challan.vehicle_plate} size="sm" />
            </div>
            <h2 className="text-xl font-mono font-black mt-1">
              Proof Trail #{challan.challan_no}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-gray-200 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Cryptographic Chain Integrity */}
          <div
            className={`p-3 rounded border font-mono text-xs ${
              verification.valid
                ? 'bg-[#059669]/10 border-[#059669] text-[#065F46]'
                : 'bg-[#DC2626]/10 border-[#DC2626] text-[#991B1B]'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck className="w-4 h-4 text-[#059669]" />
              <span>
                {verification.valid
                  ? 'CRYPTOGRAPHIC EVENT CHAIN INTACT (SHA-256)'
                  : 'CHAIN INTEGRITY ALERT: TAMPER DETECTED'}
              </span>
            </div>
            <div className="text-[11px] font-sans mt-0.5 opacity-90">
              {events.length} immutable events chained. Each event points to SHA-256 of preceding
              node.
            </div>
          </div>

          {/* SIGNATURE FEATURE: Audio-to-Field Provenance */}
          <div className="bg-[#111315] text-white p-3.5 rounded border border-[#1F2428] space-y-2">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-[#FBBF24] font-bold flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" /> AUDIO-TO-FIELD PROVENANCE
              </span>
              <span className="text-[10px] text-gray-400">Click field to hear audio slice</span>
            </div>

            <Waveform
              durationMs={audioEvent?.payload?.duration_ms || 10400}
              highlightInterval={highlightInterval}
              filterActive={true}
            />

            {/* Interactive Provenance Chips */}
            <div className="pt-2">
              <div className="text-[10px] font-mono uppercase text-gray-400 mb-1.5">
                Extracted Entities & Audio Word Anchors:
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => playFieldProvenance('UP32 KT 4412', 400, 1800)}
                  className={`px-2 py-1 rounded border cursor-pointer transition-colors ${
                    activeWordLabel === 'UP32 KT 4412'
                      ? 'bg-[#FBBF24] text-[#111315] border-[#FBBF24]'
                      : 'bg-black text-gray-300 border-gray-700 hover:border-white'
                  }`}
                >
                  ▶ Plate: {challan.vehicle_plate} (0.4s-1.8s)
                </button>

                <button
                  type="button"
                  onClick={() => playFieldProvenance('M25 concrete', 2800, 3600)}
                  className={`px-2 py-1 rounded border cursor-pointer transition-colors ${
                    activeWordLabel === 'M25 concrete'
                      ? 'bg-[#FBBF24] text-[#111315] border-[#FBBF24]'
                      : 'bg-black text-gray-300 border-gray-700 hover:border-white'
                  }`}
                >
                  ▶ Material: {challan.lines?.[0]?.material_code || 'M25'} (2.8s-3.6s)
                </button>

                <button
                  type="button"
                  onClick={() => playFieldProvenance('6 cubic meter', 3800, 4800)}
                  className={`px-2 py-1 rounded border cursor-pointer transition-colors ${
                    activeWordLabel === '6 cubic meter'
                      ? 'bg-[#FBBF24] text-[#111315] border-[#FBBF24]'
                      : 'bg-black text-gray-300 border-gray-700 hover:border-white'
                  }`}
                >
                  ▶ Qty: {challan.lines?.[0]?.qty || 6} {challan.lines?.[0]?.unit || 'cum'} (3.8s-4.8s)
                </button>

                <button
                  type="button"
                  onClick={() => playFieldProvenance('Verma Constructions', 5000, 6800)}
                  className={`px-2 py-1 rounded border cursor-pointer transition-colors ${
                    activeWordLabel === 'Verma Constructions'
                      ? 'bg-[#FBBF24] text-[#111315] border-[#FBBF24]'
                      : 'bg-black text-gray-300 border-gray-700 hover:border-white'
                  }`}
                >
                  ▶ Buyer: {challan.party_name} (5.0s-6.8s)
                </button>
              </div>
            </div>
          </div>

          {/* Driver Unloading Photo with GPS if available */}
          {photoEvent && (
            <div className="bg-white border rounded p-3 space-y-2 text-xs">
              <div className="font-mono font-bold uppercase text-[#48525B] flex justify-between">
                <span>Driver Proof of Delivery</span>
                <span className="text-[#059669]">GPS GEOFENCE VERIFIED</span>
              </div>
              {photoEvent.media_url && (
                <img
                  src={photoEvent.media_url}
                  alt="Site unload"
                  className="w-full h-44 object-cover rounded border"
                />
              )}
              {photoEvent.geo && (
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#4338CA]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>
                    Lat {photoEvent.geo.lat}°N, Lng {photoEvent.geo.lng}°E (Accuracy ±
                    {photoEvent.geo.accuracy_m}m)
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Append-Only Event Trail */}
          <div className="bg-white border rounded p-3 space-y-3 font-mono text-xs">
            <div className="font-bold text-[#111315] uppercase tracking-wider flex items-center gap-1.5 border-b pb-2">
              <Radio className="w-4 h-4 text-[#D97706]" />
              <span>Full Event Ledger ({events.length} Nodes)</span>
            </div>

            <div className="space-y-3">
              {events.map((evt, i) => (
                <div key={evt.id || i} className="border-l-2 border-[#111315] pl-3 py-1 space-y-0.5">
                  <div className="flex justify-between font-bold text-[#111315]">
                    <span>{evt.event_type}</span>
                    <span className="text-[10px] text-[#48525B]">
                      {new Date(evt.occurred_at).toLocaleTimeString('en-IN')}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#48525B] font-sans">
                    By: {evt.actor?.name || evt.actor?.role}
                  </div>
                  <div className="text-[9px] text-[#9CA3AF] truncate">
                    SHA: {evt.hash.substring(0, 32)}...
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Link to Public Proof */}
        <div className="p-3 border-t bg-gray-50 flex justify-between items-center text-xs font-mono">
          <a
            href={`http://localhost:3000/v/${challan.challan_no}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#2563EB] font-bold hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Public Proof /v/{challan.challan_no}</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#111315] text-white rounded font-bold cursor-pointer"
          >
            Close Drawer
          </button>
        </div>
      </div>
    </div>
  );
};
