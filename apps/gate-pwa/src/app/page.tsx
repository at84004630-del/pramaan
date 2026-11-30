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
    title: 'Scenario (a) M25 / Verma',
    transcript:
      'Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya.',
  },
  {
    id: 'b',
    title: 'Scenario (b) 5.5 cum / Balaji',
    transcript:
      '[Engine Noise] Gaadi number UP32 MN 8810, Shree Balaji Infra Shaheed Path, M30 grade saade paanch cum, Suresh ko char sau bhatta.',
  },
  {
    id: 'c',
    title: 'Scenario (c) 10t Steel / Apex',
    transcript: 'UP78 BR 2109 par 10 ton 12mm steel Apex Builders ko bhej do.',
  },
  {
    id: 'd',
    title: 'Scenario (d) Capacity Override (8 cum)',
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
  const [activeProvenanceSegment, setActiveProvenanceSegment] = useState<[number, number] | undefined>(undefined);

  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Monitor online status and outbox
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    refreshOutbox();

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
    if (!draft || !draft.resolved.vehicle || !draft.resolved.party || !draft.resolved.quantity) {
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
      // Offline mode: queue in IndexedDB outbox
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

    // Online dispatch via server API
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
      // Fallback: save to outbox if network failed during fetch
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
    <div className="w-full max-w-md min-h-screen flex flex-col justify-between p-3 sm:p-4 pb-6">
      {/* 1. Header Bar */}
      <header className="flex items-center justify-between border-b-2 border-[#111315] pb-2.5 mb-3 bg-[#F3F4F6]">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FBBF24] border border-[#78350F]" />
            <h1 className="text-sm font-black font-mono tracking-wider uppercase text-[#111315]">
              PRAMAAN GATE (प्रमाण)
            </h1>
          </div>
          <div className="text-[11px] text-[#48525B] font-mono">
            {YARD_CONTEXT.yardName.split('&')[0]} • Ram Ashray
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Online/Offline toggle */}
          <button
            type="button"
            onClick={() => setIsOnline(!isOnline)}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-mono font-bold cursor-pointer transition-colors ${
              isOnline
                ? 'bg-[#059669]/15 text-[#059669] border border-[#059669]/40'
                : 'bg-[#DC2626]/15 text-[#DC2626] border border-[#DC2626]/40'
            }`}
            title="Click to toggle simulated online/offline"
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          </button>

          {/* Outbox Badge */}
          <button
            type="button"
            onClick={() => setIsOutboxOpen(true)}
            className="relative p-1.5 bg-[#1F2428] text-white rounded hover:bg-[#111315] cursor-pointer"
            title="View offline outbox"
          >
            <Inbox className="w-4 h-4 text-[#FBBF24]" />
            {outboxItems.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#DC2626] text-white text-[9px] font-mono font-black w-4 h-4 rounded-full flex items-center justify-center">
                {outboxItems.length}
              </span>
            )}
          </button>

          <LanguageToggle language={lang} onChange={setLang} />
        </div>
      </header>

      {/* 2. Demo Presets Quick Strip */}
      <section className="mb-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#48525B] mb-1">
          <span className="flex items-center gap-1 font-semibold uppercase">
            <Sparkles className="w-3 h-3 text-[#D97706]" /> Quick Pilot Presets
          </span>
          <span className="text-[10px] text-[#D97706]">Tap to load transcript</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => stopRecordingAndProcess(p.transcript)}
              className="text-left text-xs bg-white hover:bg-[#FEF08A]/40 border border-[#D1D5DB] hover:border-[#111315] p-2 rounded cursor-pointer transition-all active:scale-[0.98]"
            >
              <div className="font-bold text-[#111315] truncate font-mono text-[11px]">{p.title}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Live Audio Waveform Display */}
      <section className="mb-3">
        <Waveform
          isRecording={isRecording}
          durationMs={recordTimerMs}
          filterActive={true}
          highlightInterval={activeProvenanceSegment}
        />

        {draft?.transcript?.text && (
          <div className="mt-1.5 p-2 bg-white border border-[#D1D5DB] rounded text-xs text-[#1F2428] font-sans">
            <span className="font-bold font-mono text-[10px] uppercase text-[#48525B] block mb-0.5">
              Live Transcript (ऑडियो प्रतिलेख):
            </span>
            "{draft.transcript.text}"
          </div>
        )}
      </section>

      {/* 4. Live Structured Field Rows / Result Display */}
      <section className="flex-1 space-y-2 mb-4">
        {approvedChallan ? (
          <div className="space-y-3">
            <div className="bg-[#059669]/10 border-2 border-[#059669] p-3 rounded text-center">
              <CheckCircle2 className="w-6 h-6 text-[#059669] mx-auto mb-1" />
              <div className="font-bold text-sm text-[#059669]">
                {approvedChallan.offline
                  ? 'QUEUED IN OUTBOX (ऑफ़लाइन सुरक्षित)'
                  : 'DISPATCHED & SENT ON WHATSAPP (व्हाट्सएप पर भेजा गया)'}
              </div>
              <div className="text-xs text-[#1F2428] font-mono mt-0.5">
                Challan #{approvedChallan.challan_no}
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
              className="w-full py-3 bg-[#111315] text-[#FBBF24] font-mono font-bold rounded flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <RotateCcw className="w-4 h-4" />
              <span>New Dispatch (नया डिस्पैच)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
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

            {draft && (
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => speakHinglishSummary(draft)}
                  className="inline-flex items-center gap-1 text-xs font-mono bg-white border border-[#D1D5DB] hover:border-[#111315] px-2.5 py-1.5 rounded cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Replay Audio (दोबारा सुनें)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. Primary Action & Thumb Zone */}
      <section className="space-y-3 pt-2 border-t-2 border-[#111315]/20">
        {/* Approve & Send Button */}
        {draft && !approvedChallan && (
          <button
            type="button"
            onClick={handleApproveAndSend}
            className={`w-full py-3.5 px-4 rounded text-base font-mono font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98] cursor-pointer ${
              draft.needsOverride
                ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                : 'bg-[#111315] text-[#FBBF24] hover:bg-black'
            }`}
          >
            {draft.needsOverride ? (
              <>
                <AlertTriangle className="w-5 h-5 text-[#FEF08A]" />
                <span>Override & Send (कारण दे कर भेजें)</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5 text-[#FBBF24]" />
                <span>Approve & Send (स्वीकृत कर भेजें)</span>
              </>
            )}
          </button>
        )}

        {/* Huge Bottom 40% Hold-To-Talk Button */}
        <div className="relative flex flex-col items-center">
          <button
            type="button"
            onMouseDown={startRecording}
            onMouseUp={() => stopRecordingAndProcess()}
            onTouchStart={(e) => {
              e.preventDefault();
              startRecording();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              stopRecordingAndProcess();
            }}
            disabled={isProcessing}
            className={`w-full h-28 rounded-2xl flex flex-col items-center justify-center gap-2 select-none font-mono transition-all shadow-xl active:scale-95 cursor-pointer border-4 ${
              isRecording
                ? 'bg-[#DC2626] text-white border-white animate-pulse'
                : 'bg-[#FBBF24] text-[#111315] border-[#78350F] hover:bg-[#F59E0B]'
            }`}
            style={{
              boxShadow: isRecording
                ? '0 0 25px rgba(220, 38, 38, 0.6)'
                : '0 8px 16px rgba(0,0,0,0.2)',
            }}
          >
            <div className="relative">
              <Mic className={`w-8 h-8 ${isRecording ? 'text-white' : 'text-[#111315]'}`} />
              {isRecording && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full animate-ping" />
              )}
            </div>

            <div className="text-center">
              <div className="text-base sm:text-lg font-black tracking-wider uppercase">
                {isRecording ? 'LISTENING... (बोलिए)' : 'HOLD TO TALK (बोलने के लिए दबाएं)'}
              </div>
              <div className="text-[11px] font-sans opacity-80">
                10-second Hinglish voice input
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 6. Capacity Soft-Block Override Modal */}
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
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#48525B]">
              Vehicle capacity is {draft?.resolved.vehicle?.max_capacity} {draft?.resolved.unit}, but{' '}
              {draft?.resolved.quantity} {draft?.resolved.unit} was requested. Select audit reason code:
            </p>

            <div className="space-y-1.5 text-xs font-mono">
              {[
                { code: 'DENSE_MIX', label: 'Dense Mix / High Slump (सघन कंक्रीट)' },
                { code: 'WEIGHBRIDGE_VARIANCE', label: 'Weighbridge Variance (कांटा अंतर)' },
                { code: 'AUTHORIZED_SPILL', label: 'Authorized Overfill (स्वीकृत ओवरफिल)' },
                { code: 'CUSTOMER_REQUEST', label: 'Buyer Urgent Request (ग्राहक अनुरोध)' },
              ].map((r) => (
                <label
                  key={r.code}
                  className={`flex items-center gap-2 p-2 rounded border cursor-pointer ${
                    overrideReasonCode === r.code
                      ? 'bg-[#FEE2E2] border-[#DC2626] font-bold text-[#991B1B]'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="override_reason"
                    checked={overrideReasonCode === r.code}
                    onChange={() => setOverrideReasonCode(r.code)}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>

            <textarea
              placeholder="Additional remarks / टिप्पणी (Optional)..."
              value={overrideNotes}
              onChange={(e) => setOverrideNotes(e.target.value)}
              className="w-full text-xs p-2 border rounded font-sans resize-none h-16"
            />

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="flex-1 py-2 border font-mono text-xs font-bold rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowOverrideModal(false);
                  handleApproveAndSend();
                }}
                className="flex-1 py-2 bg-[#DC2626] text-white font-mono text-xs font-bold rounded cursor-pointer shadow"
              >
                Confirm & Log Override
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Outbox Drawer Modal */}
      {isOutboxOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
          <div className="w-full max-w-xs bg-white h-full p-4 flex flex-col justify-between shadow-2xl font-mono">
            <div>
              <div className="flex items-center justify-between border-b pb-2 mb-3">
                <div className="flex items-center gap-1.5 font-bold text-sm">
                  <Inbox className="w-4 h-4 text-[#D97706]" />
                  <span>OFFLINE OUTBOX ({outboxItems.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOutboxOpen(false)}
                  className="p-1 hover:bg-gray-100 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 max-h-[70vh] overflow-y-auto">
                {outboxItems.map((item) => (
                  <div
                    key={item.client_request_id}
                    className="p-2.5 bg-[#F9FAFB] border rounded text-xs space-y-1"
                  >
                    <div className="flex justify-between font-bold">
                      <span>{item.resolved.vehicle_plate}</span>
                      <span className="text-[10px] text-[#D97706]">PENDING</span>
                    </div>
                    <div className="truncate text-[#48525B] font-sans">
                      {item.resolved.party_name}
                    </div>
                    <div className="flex justify-between text-[11px] font-bold text-[#111315]">
                      <span>
                        {item.resolved.quantity} {item.resolved.unit} ({item.resolved.material_code})
                      </span>
                      <span>₹{(item.resolved.total_paise / 100).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="text-[9px] text-[#9CA3AF] truncate">
                      ID: {item.client_request_id}
                    </div>
                  </div>
                ))}

                {outboxItems.length === 0 && (
                  <div className="py-8 text-center text-xs text-[#9CA3AF]">
                    Outbox is empty. All challans synced!
                  </div>
                )}
              </div>
            </div>

            {outboxItems.length > 0 && (
              <button
                type="button"
                onClick={handleSyncOutbox}
                className="w-full py-3 bg-[#059669] text-white font-bold rounded flex items-center justify-center gap-2 cursor-pointer shadow"
              >
                <CloudUpload className="w-4 h-4" />
                <span>Sync Now ({outboxItems.length})</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
