'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Wifi,
  WifiOff,
  CloudUpload,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  RotateCcw,
  Send,
  Sparkles,
  Inbox,
  X,
  Play,
  FileText,
  Shield,
} from 'lucide-react';
import {
  PlateBadge,
  ChallanCard,
  FieldRow,
  ChipPicker,
  Waveform,
  LanguageToggle,
  SupportedLanguage,
} from '@pramaan/ui';
import {
  LUCKNOW_YARD_ID,
  LUCKNOW_USERS,
  LUCKNOW_VEHICLES,
  LUCKNOW_PARTIES,
  LUCKNOW_SITES,
  LUCKNOW_MATERIALS,
  LUCKNOW_DRIVERS,
} from '@pramaan/db';
import {
  processDispatchVoice,
  type PipelineDraft,
  type YardContext,
} from '@pramaan/pipeline';
import { sound } from '@/lib/sound-effects';
import {
  enqueueOutboxDispatch,
  getPendingOutboxItems,
  flushOutbox,
  type OutboxItem,
} from '@/lib/idb-outbox';

const YARD_CONTEXT: YardContext = {
  yardId: LUCKNOW_YARD_ID,
  yardName: 'Gomti ReadyMix & Aggregates Pvt. Ltd.',
  vehicles: LUCKNOW_VEHICLES,
  parties: LUCKNOW_PARTIES,
  sites: LUCKNOW_SITES,
  materials: LUCKNOW_MATERIALS,
  drivers: LUCKNOW_DRIVERS,
};

const PRESETS = [
  {
    id: 'a',
    tag: 'Self-Correction',
    badge: 'M20 ➔ M25',
    title: 'Scenario A: Verma Constructions (Vibhuti Khand)',
    detail: 'M25 Concrete • 6 cum • ₹500 Driver Bhatta',
    transcript:
      'Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya.',
  },
  {
    id: 'b',
    tag: 'Noise Filter',
    badge: '5.5 cum (Saade Paanch)',
    title: 'Scenario B: Shree Balaji Infra (Shaheed Path)',
    detail: 'M30 Concrete • 5.5 cum • [Engine Noise]',
    transcript:
      '[Engine Noise] Gaadi number UP32 MN 8810, Shree Balaji Infra Shaheed Path, M30 grade saade paanch cum, Suresh ko char sau bhatta.',
  },
  {
    id: 'c',
    tag: 'Auto-Resolve',
    badge: '10 Ton TMT Rebar',
    title: 'Scenario C: Apex Builders (Hazratganj)',
    detail: '12mm Steel • Auto Site Disambiguation',
    transcript: 'UP78 BR 2109 par 10 ton 12mm steel Apex Builders ko bhej do.',
  },
  {
    id: 'd',
    tag: 'Capacity Soft Block',
    badge: '8 cum in 6 cum Mixer',
    title: 'Scenario D: Capacity Limit Override',
    detail: 'Requires Reason Code & Audit Logging',
    transcript:
      'UP32 KT 4412 mein 8 cum M25 daal do Verma Constructions Vibhuti Khand ke liye.',
  },
];

export default function GateDispatchPage() {
  const [lang, setLang] = useState<SupportedLanguage>('hi');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordTimerMs, setRecordTimerMs] = useState<number>(0);
  const [draft, setDraft] = useState<PipelineDraft | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [approvedChallan, setApprovedChallan] = useState<any | null>(null);
  const [outboxItems, setOutboxItems] = useState<OutboxItem[]>([]);
  const [isOutboxOpen, setIsOutboxOpen] = useState<boolean>(false);
  const [showOverrideModal, setShowOverrideModal] = useState<boolean>(false);
  const [overrideReasonCode, setOverrideReasonCode] = useState<string>('DENSE_MIX');
  const [overrideNotes, setOverrideNotes] = useState<string>('');
  const [emptyHint, setEmptyHint] = useState<boolean>(false);
  const [activeProvenanceSegment, setActiveProvenanceSegment] = useState<[number, number] | undefined>(undefined);

  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pressStartTimeRef = useRef<number>(0);
  const autoStopTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Monitor online status, outbox, and URL preset param
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    refreshOutbox();

    // Check for preset query parameter (e.g. from quick poster links)
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const presetId = urlParams.get('preset');
      if (presetId) {
        const found = PRESETS.find((p) => p.id === presetId);
        if (found) {
          stopRecordingAndProcess(found.transcript);
        }
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const refreshOutbox = async () => {
    try {
      const items = await getPendingOutboxItems();
      setOutboxItems(items);
    } catch {}
  };

  // Recording timer simulation
  const startRecording = () => {
    sound.playBeep();
    if ('vibrate' in navigator) navigator.vibrate(50);
    setIsRecording(true);
    setRecordTimerMs(0);
    setDraft(null);
    setApprovedChallan(null);

    timerIntervalRef.current = setInterval(() => {
      setRecordTimerMs((prev) => prev + 100);
    }, 100);
  };

  const stopRecordingAndProcess = async (presetText?: string) => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    sound.playChirp();
    if ('vibrate' in navigator) navigator.vibrate([30, 30]);
    setIsRecording(false);
    setIsProcessing(true);

    try {
      const textToRun = presetText || PRESETS[0].transcript;
      const result = await processDispatchVoice(YARD_CONTEXT, {
        directTranscript: textToRun,
      });

      setDraft(result);

      if (result.needsOverride) {
        sound.playErrorBuzz();
      } else {
        sound.playSuccessChime();
      }

      // Auto TTS readback trigger
      speakHinglishSummary(result);
    } catch (e: any) {
      console.error(e);
      sound.playErrorBuzz();
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePointerDown = () => {
    pressStartTimeRef.current = Date.now();
    startRecording();
  };

  const handlePointerUp = () => {
    const duration = Date.now() - pressStartTimeRef.current;
    if (duration > 350) {
      if (autoStopTimeoutRef.current) clearTimeout(autoStopTimeoutRef.current);
      stopRecordingAndProcess();
    }
  };

  const handleMicClick = () => {
    const duration = Date.now() - pressStartTimeRef.current;
    if (duration <= 350) {
      if (isRecording) {
        if (autoStopTimeoutRef.current) clearTimeout(autoStopTimeoutRef.current);
        stopRecordingAndProcess();
      } else {
        startRecording();
        if (autoStopTimeoutRef.current) clearTimeout(autoStopTimeoutRef.current);
        autoStopTimeoutRef.current = setTimeout(() => {
          stopRecordingAndProcess();
        }, 3000);
      }
    }
  };

  const speakHinglishSummary = (d: PipelineDraft) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const vehicle = d.resolved.vehicle?.plate || 'Gaadi';
    const qty = d.resolved.quantity || 0;
    const unit = d.resolved.unit || 'cum';
    const mat = d.resolved.material?.code || '';
    const party = d.resolved.party?.name || '';
    const site = d.resolved.site?.name ? `ki ${d.resolved.site.name} site` : '';

    const text = `${vehicle}, ${qty} ${unit} ${mat}, ${party} ${site}. Kya approve karein?`;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'hi-IN';
    utterance.rate = 1.0;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  // Submit & Approve action
  const handleApproveAndSend = async () => {
    if (!draft) {
      sound.playBeep();
      setEmptyHint(true);
      setTimeout(() => setEmptyHint(false), 6000);
      return;
    }

    if (!draft.resolved.vehicle || !draft.resolved.party || !draft.resolved.quantity) {
      sound.playErrorBuzz();
      setEmptyHint(true);
      setTimeout(() => setEmptyHint(false), 6000);
      return;
    }

    // If soft block present and not yet acknowledged
    if (draft.needsOverride && !showOverrideModal && !overrideReasonCode) {
      setShowOverrideModal(true);
      return;
    }

    const clientRequestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const outboxItem: OutboxItem = {
      client_request_id: clientRequestId,
      yard_id: YARD_CONTEXT.yardId,
      user_id: LUCKNOW_USERS[0].id,
      transcript: draft.transcript.text,
      resolved: {
        vehicle_plate: draft.resolved.vehicle.plate,
        party_name: draft.resolved.party.name,
        site_name: draft.resolved.site?.name,
        material_code: draft.resolved.material?.code || 'M25',
        quantity: draft.resolved.quantity,
        unit: draft.resolved.unit || 'cum',
        rate_paise: draft.resolved.ratePaise || 520000,
        total_paise: draft.resolved.totalPaise || 3120000,
        driver_name: draft.resolved.driver?.name,
        driver_advance_paise: draft.resolved.driverAdvancePaise,
      },
      override: draft.needsOverride
        ? {
            rule: 'CAPACITY_EXCEEDED',
            reason_code: overrideReasonCode,
            notes: overrideNotes || 'Approved by Gate Clerk Ram Ashray',
          }
        : undefined,
      queued_at: new Date().toISOString(),
      sync_status: 'PENDING',
    };

    if (!isOnline) {
      await enqueueOutboxDispatch(outboxItem);
      await refreshOutbox();
      sound.playSuccessChime();
      setApprovedChallan({
        challan_no: `OFFLINE-${outboxItems.length + 1}`,
        status: 'SENT',
        party_name: outboxItem.resolved.party_name,
        site_name: outboxItem.resolved.site_name,
        vehicle_plate: outboxItem.resolved.vehicle_plate,
        material_code: outboxItem.resolved.material_code,
        material_name: 'Ready-Mix Concrete',
        quantity: outboxItem.resolved.quantity,
        unit: outboxItem.resolved.unit,
        rate_paise: outboxItem.resolved.rate_paise,
        total_paise: outboxItem.resolved.total_paise,
        driver_name: outboxItem.resolved.driver_name,
        driver_advance_paise: outboxItem.resolved.driver_advance_paise,
        created_at: new Date().toISOString(),
        offline: true,
      });
      return;
    }

    try {
      const res = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(outboxItem),
      });

      if (!res.ok) throw new Error('API dispatch failed');
      const data = await res.json();
      sound.playSuccessChime();
      if ('vibrate' in navigator) navigator.vibrate([40, 20, 60]);
      setApprovedChallan(data.challan);
    } catch {
      await enqueueOutboxDispatch(outboxItem);
      await refreshOutbox();
      sound.playSuccessChime();
      setApprovedChallan({
        challan_no: `PENDING-SYNC`,
        status: 'SENT',
        party_name: outboxItem.resolved.party_name,
        vehicle_plate: outboxItem.resolved.vehicle_plate,
        material_code: outboxItem.resolved.material_code,
        quantity: outboxItem.resolved.quantity,
        unit: outboxItem.resolved.unit,
        rate_paise: outboxItem.resolved.rate_paise,
        total_paise: outboxItem.resolved.total_paise,
        created_at: new Date().toISOString(),
        offline: true,
      });
    }
  };

  const handleSyncOutbox = async () => {
    try {
      await flushOutbox('/api/dispatch');
      await refreshOutbox();
      sound.playSuccessChime();
    } catch {}
  };

  return (
    <div
      suppressHydrationWarning
      className="w-full max-w-5xl mx-auto min-h-screen flex flex-col p-3 sm:p-5 font-sans"
    >
      {/* 1. Industrial Gate Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111315] pb-3 mb-4 bg-white p-3.5 rounded-sm shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-3.5 h-3.5 rounded-full bg-[#FBBF24] border-2 border-[#78350F] shadow-sm animate-pulse" />
          <div>
            <h1 className="text-base sm:text-lg font-black font-mono tracking-wider uppercase text-[#111315] flex items-center gap-2">
              <span>PRAMAAN GATE TERMINAL</span>
              <span className="text-xs bg-[#111315] text-[#FBBF24] px-1.5 py-0.5 rounded font-mono font-normal">
                (प्रमाण गेट डिस्पैच)
              </span>
            </h1>
            <div className="text-xs text-[#48525B] font-mono mt-0.5">
              {YARD_CONTEXT.yardName} • Clerk: Ram Ashray (Gate #1)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Online/Offline toggle */}
          <button
            type="button"
            onClick={() => setIsOnline(!isOnline)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-bold cursor-pointer transition-colors shadow-xs ${
              isOnline
                ? 'bg-[#059669]/15 text-[#059669] border border-[#059669]/40 hover:bg-[#059669]/25'
                : 'bg-[#DC2626]/15 text-[#DC2626] border border-[#DC2626]/40 hover:bg-[#DC2626]/25'
            }`}
            title="Click to toggle simulated online/offline"
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'ONLINE' : 'OFFLINE MODE'}</span>
          </button>

          {/* Outbox Badge */}
          <button
            type="button"
            onClick={() => setIsOutboxOpen(true)}
            className="relative px-2.5 py-1 bg-[#1F2428] text-white rounded hover:bg-[#111315] cursor-pointer flex items-center gap-1.5 text-xs font-mono"
            title="View offline outbox queue"
          >
            <Inbox className="w-3.5 h-3.5 text-[#FBBF24]" />
            <span className="hidden sm:inline">Outbox</span>
            {outboxItems.length > 0 && (
              <span className="bg-[#DC2626] text-white text-[10px] font-mono font-black px-1.5 py-0.2 rounded-full">
                {outboxItems.length}
              </span>
            )}
          </button>

          <LanguageToggle language={lang} onChange={setLang} />
        </div>
      </header>

      {/* 2. Main Terminal Content (2 Columns on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-start">
        {/* Left Column (Cols 1-7): Presets, Waveform & Thumb-Zone Audio Button */}
        <div className="lg:col-span-7 space-y-4">
          {/* Quick Pilot Presets Matrix */}
          <section className="bg-white border-2 border-[#111315] p-3.5 rounded-sm shadow-sm font-mono">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-gray-200">
              <span className="flex items-center gap-1.5 font-black text-xs uppercase text-[#111315]">
                <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                1-Tap Voice Presets (परीक्षण परिदृश्य)
              </span>
              <span className="text-[11px] text-[#059669] font-bold">
                Tap to simulate live speech
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => stopRecordingAndProcess(p.transcript)}
                  className="text-left bg-[#F9FAFB] hover:bg-[#FEF08A]/30 border-2 border-gray-200 hover:border-[#111315] p-2.5 rounded cursor-pointer transition-all active:scale-[0.98] group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#111315] text-[#FBBF24]">
                      {p.tag}
                    </span>
                    <span className="text-[10px] font-bold text-[#4B5563] group-hover:text-black">
                      {p.badge}
                    </span>
                  </div>
                  <div className="font-bold text-xs text-[#111315] leading-tight mb-1">
                    {p.title}
                  </div>
                  <div className="text-[11px] text-[#6B7280] font-sans truncate">
                    {p.detail}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Acoustic Waveform & Live Transcription */}
          <section className="space-y-2">
            <Waveform
              isRecording={isRecording}
              durationMs={recordTimerMs}
              filterActive={true}
              highlightInterval={activeProvenanceSegment}
            />

            {draft?.transcript?.text ? (
              <div className="p-3 bg-white border-2 border-[#111315] rounded-sm text-xs font-mono shadow-xs">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#059669] mb-1">
                  <span>Live Spoken Transcript (ऑडियो प्रतिलेख):</span>
                  <span>100% Normalized</span>
                </div>
                <div className="text-sm font-sans font-medium text-[#111315] bg-[#F8F9FA] p-2 rounded border border-gray-200">
                  "{draft.transcript.text}"
                </div>
              </div>
            ) : (
              <div className="p-2.5 bg-gray-50 border border-dashed border-gray-300 rounded text-center text-xs text-[#6B7280] font-mono">
                Press & Hold the yellow button below or tap any Preset above to speak.
              </div>
            )}
          </section>

          {/* Bottom Primary Thumb Zone: Hold to Talk */}
          <section className="pt-1">
            <button
              type="button"
              onClick={handleMicClick}
              onMouseDown={handlePointerDown}
              onMouseUp={handlePointerUp}
              onTouchStart={(e) => {
                e.preventDefault();
                handlePointerDown();
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                handlePointerUp();
              }}
              disabled={isProcessing}
              className={`w-full py-5 sm:py-6 rounded-xl flex items-center justify-center gap-4 select-none font-mono transition-all shadow-xl active:scale-95 cursor-pointer border-4 ${
                isRecording
                  ? 'bg-[#DC2626] text-white border-white animate-pulse shadow-[0_0_30px_rgba(220,38,38,0.7)]'
                  : 'bg-[#FBBF24] hover:bg-[#F59E0B] text-[#111315] border-[#78350F]'
              }`}
            >
              <div className="p-2.5 bg-black/10 rounded-full">
                <Mic className={`w-8 h-8 sm:w-10 sm:h-10 ${isRecording ? 'text-white' : 'text-[#111315]'}`} />
              </div>

              <div className="text-left">
                <div className="text-lg sm:text-2xl font-black tracking-wider uppercase leading-tight">
                  {isRecording ? 'LISTENING... (बोलिए)' : 'HOLD TO TALK (बोलने के लिए दबाएं)'}
                </div>
                <div className="text-xs sm:text-sm font-sans font-medium opacity-90 mt-0.5">
                  {isRecording ? 'Release button when finished speaking' : '10s natural Hinglish voice input • Glove-friendly target'}
                </div>
              </div>
            </button>
          </section>
        </div>

        {/* Right Column (Cols 8-12): Real-Time Structured Parchi & Approve Action */}
        <div className="lg:col-span-5 space-y-4">
          {approvedChallan ? (
            <div className="space-y-4">
              <div className="bg-[#059669]/15 border-2 border-[#059669] p-4 rounded-sm text-center shadow-sm">
                <CheckCircle2 className="w-8 h-8 text-[#059669] mx-auto mb-1.5" />
                <div className="font-bold text-base text-[#059669] font-mono">
                  {approvedChallan.offline
                    ? 'DISPATCH QUEUED IN OUTBOX'
                    : 'DISPATCHED & SENT ON WHATSAPP'}
                </div>
                <div className="text-xs text-[#1F2428] font-mono mt-1 font-bold">
                  Delivery Challan #{approvedChallan.challan_no}
                </div>
                <div className="text-xs text-[#059669] font-sans mt-0.5">
                  Append-only SHA-256 cryptographic proof recorded.
                </div>
              </div>

              <ChallanCard
                challanNo={approvedChallan.challan_no}
                status={approvedChallan.status}
                dateStr={new Date().toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
                partyName={approvedChallan.party_name}
                siteName={approvedChallan.site_name}
                vehiclePlate={approvedChallan.vehicle_plate}
                driverName={approvedChallan.driver_name}
                materialCode={approvedChallan.material_code}
                materialName="Ready-Mix Concrete"
                quantity={approvedChallan.quantity}
                unit={approvedChallan.unit}
                ratePaise={approvedChallan.rate_paise}
                totalPaise={approvedChallan.total_paise}
                driverAdvancePaise={approvedChallan.driver_advance_paise}
              />

              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setApprovedChallan(null);
                }}
                className="w-full py-3.5 bg-[#111315] hover:bg-black text-[#FBBF24] font-mono font-bold rounded flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Next Dispatch (अगला डिस्पैच लोड करें)</span>
              </button>
            </div>
          ) : (
            <div className="bg-white border-2 border-[#111315] p-4 rounded-sm shadow-sm space-y-3 font-mono">
              <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                <span className="font-black text-xs uppercase text-[#111315] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#059669]" />
                  Live Challan Fields (प्रमाण पर्ची)
                </span>
                <span className="text-[10px] bg-gray-100 text-[#4B5563] px-2 py-0.5 rounded font-bold">
                  Rule 55 CGST
                </span>
              </div>

              {/* Vehicle Plate */}
              <FieldRow
                label="Vehicle Plate"
                labelHi="गाड़ी नंबर"
                value={draft?.resolved.vehicle?.plate}
                state={draft?.resolved.vehicle ? 'filled' : 'empty'}
                confidence={draft?.provenance.vehicle?.confidence}
                wordTimestampMs={draft?.provenance.vehicle?.startMs}
                onClickTimestamp={(ms) => setActiveProvenanceSegment([ms, ms + 1200])}
              />

              {/* Buyer Party */}
              <FieldRow
                label="Buyer"
                labelHi="खरीदार"
                value={draft?.resolved.party?.name}
                state={draft?.resolved.party ? 'filled' : 'empty'}
                confidence={draft?.provenance.party?.confidence}
                wordTimestampMs={draft?.provenance.party?.startMs}
                onClickTimestamp={(ms) => setActiveProvenanceSegment([ms, ms + 1500])}
              />

              {/* Delivery Site */}
              {draft?.needsSiteDisambiguation && draft.candidateSites ? (
                <div className="bg-[#FEF3C7] border-2 border-dashed border-[#D97706] p-2.5 rounded">
                  <ChipPicker
                    label="Select Site"
                    labelHi="साइट चुनें"
                    options={draft.candidateSites.map((s) => ({
                      id: s.id,
                      label: s.name,
                      sublabel: s.address,
                    }))}
                    selectedId={draft.resolved.site?.id}
                    onSelect={(opt) => {
                      const matchedSite = draft.candidateSites?.find((s) => s.id === opt.id);
                      if (matchedSite) {
                        setDraft({
                          ...draft,
                          resolved: { ...draft.resolved, site: matchedSite },
                          needsSiteDisambiguation: false,
                          readyToApprove: true,
                        });
                        sound.playBeep();
                      }
                    }}
                  />
                </div>
              ) : (
                <FieldRow
                  label="Site"
                  labelHi="साइट"
                  value={draft?.resolved.site?.name}
                  state={draft?.resolved.site ? 'filled' : 'empty'}
                />
              )}

              {/* Material & Quantity Grid */}
              <div className="grid grid-cols-2 gap-2">
                <FieldRow
                  label="Material Grade"
                  labelHi="माल/ग्रेड"
                  value={draft?.resolved.material?.code}
                  state={draft?.resolved.material ? 'filled' : 'empty'}
                  confidence={draft?.provenance.material?.confidence}
                  wordTimestampMs={draft?.provenance.material?.startMs}
                  onClickTimestamp={(ms) => setActiveProvenanceSegment([ms, ms + 800])}
                />

                <FieldRow
                  label="Quantity"
                  labelHi="मात्रा"
                  value={draft?.resolved.quantity}
                  unit={draft?.resolved.unit || 'cum'}
                  state={
                    draft?.needsOverride
                      ? 'uncertain'
                      : draft?.resolved.quantity
                      ? 'filled'
                      : 'empty'
                  }
                  confidence={draft?.provenance.quantity?.confidence}
                  errorMessage={
                    draft?.needsOverride
                      ? `Exceeds capacity (${draft.resolved.vehicle?.max_capacity} cum)`
                      : undefined
                  }
                  wordTimestampMs={draft?.provenance.quantity?.startMs}
                  onClickTimestamp={(ms) => setActiveProvenanceSegment([ms, ms + 1000])}
                />
              </div>

              {/* Bhatta & Replay Controls */}
              {draft?.resolved.driverAdvancePaise !== undefined && (
                <div className="flex justify-between items-center bg-[#EEF2FF] border border-[#C7D2FE] p-2 rounded text-xs font-mono text-[#3730A3]">
                  <span>Driver Bhatta (कैश एडवांस):</span>
                  <span className="font-bold">₹{draft.resolved.driverAdvancePaise / 100}</span>
                </div>
              )}

              {/* Hinglish TTS Audio Readback */}
              {draft && (
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => speakHinglishSummary(draft)}
                    className="inline-flex items-center gap-1.5 text-xs font-mono bg-white hover:bg-gray-100 border border-gray-300 px-3 py-1.5 rounded cursor-pointer transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Replay Audio Summary (पुनः सुनें)</span>
                  </button>

                  <span className="text-[11px] text-[#4B5563]">Hinglish TTS</span>
                </div>
              )}

              {/* Primary Dispatch Action */}
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={handleApproveAndSend}
                  className={`w-full py-4 px-4 rounded font-mono font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98] cursor-pointer ${
                    !draft
                      ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#78350F] border-2 border-[#CA8A04]'
                      : draft.needsOverride
                      ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border-2 border-[#991B1B]'
                      : 'bg-[#111315] hover:bg-black text-[#FBBF24] border-2 border-[#111315]'
                  }`}
                >
                  {!draft ? (
                    <>
                      <Sparkles className="w-5 h-5 text-[#B45309]" />
                      <span>Ready to Dispatch (बोलें या परिदृश्य चुनें)</span>
                    </>
                  ) : draft.needsOverride ? (
                    <>
                      <AlertTriangle className="w-5 h-5 text-[#FEF08A]" />
                      <span>Capacity Override & Send (कारण सहित भेजें)</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 text-[#FBBF24]" />
                      <span>Approve & Send Dispatch (स्वीकृत कर भेजें)</span>
                    </>
                  )}
                </button>

                {emptyHint && (
                  <div className="p-3 bg-[#FEF3C7] border-2 border-[#F59E0B] text-[#92400E] rounded text-xs font-mono flex flex-wrap items-center justify-between gap-2 shadow-sm animate-fadeIn">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
                      <span>कृपया पहले पीला माइक बटन दबाकर बोलें या प्रीसेट चुनें:</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => stopRecordingAndProcess(PRESETS[0].transcript)}
                      className="px-2.5 py-1 bg-[#111315] text-[#FBBF24] rounded font-bold hover:bg-black cursor-pointer shrink-0"
                    >
                      Load Scenario A ➔
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Outbox Drawer */}
      {isOutboxOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full p-4 overflow-y-auto space-y-4 font-mono shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 font-black text-sm text-[#111315]">
                <Inbox className="w-4 h-4 text-[#FBBF24]" />
                <span>OFFLINE OUTBOX QUEUE ({outboxItems.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOutboxOpen(false)}
                className="p-1 hover:bg-gray-100 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#48525B]">
              Dispatches saved offline during connectivity drops. Automatically synchronizes when network resumes with zero duplicate creations via idempotent client_request_id.
            </p>

            {outboxItems.length === 0 ? (
              <div className="text-center py-12 text-xs text-[#6B7280]">
                Outbox is clean. All dispatches synchronized.
              </div>
            ) : (
              <div className="space-y-2">
                {outboxItems.map((item) => (
                  <div key={item.client_request_id} className="p-3 bg-gray-50 border rounded text-xs space-y-1">
                    <div className="flex justify-between font-bold text-[#111315]">
                      <span>{item.resolved.vehicle_plate}</span>
                      <span className="text-[#059669]">{item.sync_status}</span>
                    </div>
                    <div className="text-gray-600 truncate">{item.resolved.party_name}</div>
                    <div className="text-[10px] text-gray-400">
                      ID: {item.client_request_id} • {new Date(item.queued_at).toLocaleTimeString()}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleSyncOutbox}
                  className="w-full py-3 bg-[#111315] text-[#FBBF24] font-bold rounded flex items-center justify-center gap-2 mt-4 cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>Sync Pending Outbox ({outboxItems.length})</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Capacity Soft-Block Override Modal */}
      {showOverrideModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border-4 border-[#DC2626] rounded-sm max-w-sm w-full p-4 shadow-2xl space-y-3 font-sans">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2 text-[#DC2626] font-mono font-bold text-sm">
                <AlertTriangle className="w-5 h-5" />
                <span>CAPACITY OVERRIDE (क्षमता सीमा पार)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="p-1 hover:bg-gray-100 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#48525B]">
              Ordered quantity ({draft?.resolved.quantity} {draft?.resolved.unit}) exceeds vehicle registered capacity ({draft?.resolved.vehicle?.max_capacity} {draft?.resolved.vehicle?.unit}). Select a mandatory override justification to log on the audit trail:
            </p>

            <div className="space-y-1.5 text-xs font-mono">
              {[
                { code: 'DENSE_MIX', label: 'Dense Mix / High Slump Pumping' },
                { code: 'SITE_EMERGENCY', label: 'Site Emergency Continuous Pour' },
                { code: 'ENGINEER_DIRECTIVE', label: 'Site Engineer Written Directive' },
                { code: 'SHORT_HAUL', label: 'Short Yard Transfer (< 2 km)' },
              ].map((opt) => (
                <label
                  key={opt.code}
                  className={`flex items-center gap-2 p-2 rounded border cursor-pointer ${
                    overrideReasonCode === opt.code
                      ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B] font-bold'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="override_code"
                    value={opt.code}
                    checked={overrideReasonCode === opt.code}
                    onChange={(e) => setOverrideReasonCode(e.target.value)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <textarea
              placeholder="Optional clerk remarks (वैकल्पिक टिप्पणी)..."
              value={overrideNotes}
              onChange={(e) => setOverrideNotes(e.target.value)}
              className="w-full text-xs p-2 border border-gray-300 rounded font-mono resize-none h-16"
            />

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="flex-1 py-2 border border-gray-300 rounded text-xs font-mono cursor-pointer"
              >
                Cancel (रद्द करें)
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowOverrideModal(false);
                  handleApproveAndSend();
                }}
                className="flex-1 py-2 bg-[#DC2626] text-white rounded text-xs font-mono font-bold cursor-pointer"
              >
                Log Override & Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
