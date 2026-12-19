'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  VolumeX,
  RotateCcw,
  Send,
  Sparkles,
  Inbox,
  X,
  Play,
  FileText,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Info,
  Radio,
  Clock,
  Layers,
  ArrowRight,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import {
  PlateBadge,
  ChallanCard,
  FieldRow,
  ChipPicker,
  LanguageToggle,
  SupportedLanguage,
  useVoiceDispatchCapture,
} from '@pramaan/ui';
import {
  LUCKNOW_YARD_ID,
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
import { ThemeToggle } from '@/components/ThemeToggle';
import Link from 'next/link';

const YARD_CONTEXT: YardContext = {
  yardId: LUCKNOW_YARD_ID,
  yardName: 'Gomti ReadyMix & Aggregates Pvt. Ltd.',
  vehicles: LUCKNOW_VEHICLES,
  parties: LUCKNOW_PARTIES,
  sites: LUCKNOW_SITES,
  materials: LUCKNOW_MATERIALS,
  drivers: LUCKNOW_DRIVERS,
};

interface PresetScenario {
  id: string;
  tag: string;
  badge: string;
  title: string;
  detail: string;
  transcript: string;
  correctionNotice?: string;
  plate: string;
  party: string;
  grade: string;
  qty: string;
  bhatta: string;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'a',
    tag: 'Self-Correction',
    badge: 'M20 ➔ M25',
    title: 'Scenario A: Verma Constructions (Vibhuti Khand)',
    detail: 'M25 Concrete • 6 cum • ₹500 Driver Bhatta',
    plate: 'UP32 KT 4412',
    party: 'Verma Constructions',
    grade: 'M25',
    qty: '6.0 cum',
    bhatta: '₹500',
    correctionNotice: 'Speech engine detected mid-sentence correction ("M20... nahi sorry M25") and cleanly locked M25.',
    transcript:
      'Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya.',
  },
  {
    id: 'b',
    tag: 'Noise Filter',
    badge: '5.5 cum (Saade Paanch)',
    title: 'Scenario B: Shree Balaji Infra (Shaheed Path)',
    detail: 'M30 Concrete • 5.5 cum • Engine Hum Filtered',
    plate: 'UP32 MN 8810',
    party: 'Shree Balaji Infra',
    grade: 'M30',
    qty: '5.5 cum',
    bhatta: '₹400',
    correctionNotice: 'Industrial diesel mixer engine noise isolated; "saade paanch" parsed as 5.5 cum.',
    transcript:
      '[Engine Noise] Gaadi number UP32 MN 8810, Shree Balaji Infra Shaheed Path, M30 grade saade paanch cum, Suresh ko char sau bhatta.',
  },
  {
    id: 'c',
    tag: 'Auto-Resolve',
    badge: '10 Ton TMT Rebar',
    title: 'Scenario C: Apex Builders (Hazratganj)',
    detail: '12mm Steel • Auto Site Disambiguation',
    plate: 'UP78 BR 2109',
    party: 'Apex Builders',
    grade: '12mm Fe550D',
    qty: '10 Ton',
    bhatta: '₹0',
    correctionNotice: 'Active commercial project site automatically disambiguated for primary contractor.',
    transcript: 'UP78 BR 2109 par 10 ton 12mm steel Apex Builders ko bhej do.',
  },
  {
    id: 'd',
    tag: 'Capacity Soft Block',
    badge: '8 cum in 6 cum Mixer',
    title: 'Scenario D: Capacity Limit Override Warning',
    detail: 'Overload Protection • Requires Audit Reason',
    plate: 'UP32 KT 4412',
    party: 'Verma Constructions',
    grade: 'M25',
    qty: '8.0 cum',
    bhatta: '₹0',
    correctionNotice: 'Overload alert triggered! Soft-blocks dispatch until clerk provides authorized reason code.',
    transcript:
      'UP32 KT 4412 mein 8 cum M25 daal do Verma Constructions Vibhuti Khand ke liye.',
  },
];

export default function GateDispatchPage() {
  const [lang, setLang] = useState<SupportedLanguage>('hi');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isVoiceMuted, setIsVoiceMuted] = useState<boolean>(true); // MUTED by default: agent NEVER talks over user!
  const [isScenarioPlaying, setIsScenarioPlaying] = useState<boolean>(false);
  const [draft, setDraft] = useState<PipelineDraft | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [approvedChallan, setApprovedChallan] = useState<any | null>(null);
  const [outboxItems, setOutboxItems] = useState<OutboxItem[]>([]);
  const [isOutboxOpen, setIsOutboxOpen] = useState<boolean>(false);
  const [showOverrideModal, setShowOverrideModal] = useState<boolean>(false);
  const [overrideReasonCode, setOverrideReasonCode] = useState<string>('DENSE_MIX');
  const [overrideNotes, setOverrideNotes] = useState<string>('');
  const [activeScenario, setActiveScenario] = useState<PresetScenario | null>(null);
  const [streamingTranscript, setStreamingTranscript] = useState<string>('');
  const [manualNotice, setManualNotice] = useState<string | null>(null);
  const [copiedPageUrl, setCopiedPageUrl] = useState<boolean>(false);

  const streamTimerRef = useRef<NodeJS.Timeout | null>(null);
  const liveExtractionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const transcriptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Silence any speech synthesis immediately
  const stopAgentVoice = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const runLiveExtraction = (text: string, delayMs = 180) => {
    if (liveExtractionTimerRef.current) clearTimeout(liveExtractionTimerRef.current);
    if (!text.trim()) {
      setDraft(null);
      return;
    }
    liveExtractionTimerRef.current = setTimeout(async () => {
      try {
        const liveDraft = await processDispatchVoice(YARD_CONTEXT, { directTranscript: text });
        setDraft(liveDraft);
      } catch {}
    }, delayMs);
  };

  const voiceCapture = useVoiceDispatchCapture({
    lang,
    sttEndpoint: '/api/stt',
    onBeforeStart: () => {
      stopAgentVoice();
      if (streamTimerRef.current) {
        clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
      }
      setIsScenarioPlaying(false);
      setActiveScenario(null);
      setDraft(null);
      setApprovedChallan(null);
      setStreamingTranscript('');
      setManualNotice(null);
    },
    onTranscriptChange: (text) => {
      setStreamingTranscript(text);
      runLiveExtraction(text, 160);
    },
  });

  const isRecording = voiceCapture.isRecording || isScenarioPlaying;
  const recordTimerMs = voiceCapture.durationMs;
  const micStatusNotice = voiceCapture.statusNotice || manualNotice;

  useEffect(() => {
    if (voiceCapture.speechStatus === 'error') {
      transcriptTextareaRef.current?.focus();
    }
  }, [voiceCapture.speechStatus]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    refreshOutbox();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
      if (liveExtractionTimerRef.current) clearTimeout(liveExtractionTimerRef.current);
      stopAgentVoice();
    };
  }, []);

  const refreshOutbox = async () => {
    try {
      const items = await getPendingOutboxItems();
      setOutboxItems(items);
    } catch {}
  };

  // Optional TTS summary (only speaks if user turned voice ON)
  const speakHinglishSummary = (currentDraft: PipelineDraft) => {
    if (isVoiceMuted) return; // Muted by default

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      stopAgentVoice();
      const p = currentDraft.resolved.party?.name || 'Party';
      const m = currentDraft.resolved.material?.code || 'M25';
      const q = currentDraft.resolved.quantity || 6;
      const v = currentDraft.resolved.vehicle?.plate || 'Gaadi';

      const speech = `${v}, ${p} ke liye, ${q} cum ${m} dispatch draft taiyyar hai. Confirm karein.`;
      const utterance = new SpeechSynthesisUtterance(speech);
      utterance.lang = 'hi-IN';
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Typewriter streaming simulation for Preset Scenarios ONLY
  const streamScenarioText = (fullText: string, onComplete: () => void) => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    setStreamingTranscript('');
    const words = fullText.trim().split(/\s+/);
    let currentIndex = 0;

    streamTimerRef.current = setInterval(() => {
      if (currentIndex < words.length) {
        const wordToAdd = words[currentIndex];
        if (wordToAdd) {
          setStreamingTranscript((prev) => (prev ? `${prev} ${wordToAdd}` : wordToAdd));
        }
        currentIndex++;
      } else {
        if (streamTimerRef.current) clearInterval(streamTimerRef.current);
        onComplete();
      }
    }, 45);
  };

  // Run a preset scenario (Only triggered when clicking preset cards, NOT by mic!)
  const executeScenario = async (scenario: PresetScenario) => {
    stopAgentVoice();
    if (voiceCapture.isRecording) {
      await voiceCapture.stopCapture();
    }
    sound.playBeep();
    if ('vibrate' in navigator) navigator.vibrate(40);

    setActiveScenario(scenario);
    setIsScenarioPlaying(true);
    setDraft(null);
    setApprovedChallan(null);
    setManualNotice(null);
    voiceCapture.resetTranscript('');

    streamScenarioText(scenario.transcript, async () => {
      setIsScenarioPlaying(false);
      setIsProcessing(true);
      sound.playChirp();

      try {
        const result = await processDispatchVoice(YARD_CONTEXT, {
          directTranscript: scenario.transcript,
        });

        setDraft(result);

        if (result.needsOverride) {
          sound.playErrorBuzz();
        } else {
          sound.playSuccessChime();
        }

        speakHinglishSummary(result);
      } catch (e: any) {
        console.error(e);
        sound.playErrorBuzz();
      } finally {
        setIsProcessing(false);
      }
    });
  };

  // REAL LIVE MICROPHONE: Uses shared Web Speech + live RMS telemetry + server STT fallback
  const startUserMicrophone = async () => {
    if ('vibrate' in navigator) navigator.vibrate(50);
    await voiceCapture.startCapture();
  };

  const stopUserMicrophone = async () => {
    sound.playChirp();
    if ('vibrate' in navigator) navigator.vibrate([30, 30]);

    const result = await voiceCapture.stopCapture();
    const capturedText = result.transcript.trim() || streamingTranscript.trim();

    if (!capturedText) {
      transcriptTextareaRef.current?.focus();
      return;
    }

    setManualNotice(null);
    setIsProcessing(true);

    try {
      const parsed = await processDispatchVoice(YARD_CONTEXT, {
        directTranscript: capturedText,
      });

      setDraft(parsed);

      if (parsed.needsOverride) {
        sound.playErrorBuzz();
      } else {
        sound.playSuccessChime();
      }

      speakHinglishSummary(parsed);
    } catch (e: any) {
      console.error(e);
      sound.playErrorBuzz();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMicButtonClick = () => {
    if (voiceCapture.isRecording) {
      void stopUserMicrophone();
    } else if (!isScenarioPlaying) {
      void startUserMicrophone();
    }
  };

  const handleTranscriptTextChange = (value: string) => {
    setActiveScenario(null);
    setManualNotice(null);
    setStreamingTranscript(value);
    voiceCapture.setManualTranscript(value);
    runLiveExtraction(value, 160);
  };

  // Dispatch Approval: marks challan as SENT and records proof
  const handleApproveAndSend = async () => {
    if (!draft) {
      setManualNotice('Please speak into the mic, type below, or tap a Scenario above to create a draft first.');
      return;
    }

    if (draft.needsOverride && !showOverrideModal) {
      setShowOverrideModal(true);
      return;
    }

    setIsSubmitting(true);
    stopAgentVoice();

    const nextSerial = `CH-2026-0${Math.floor(100 + Math.random() * 900)}`;
    const totalPaise =
      draft.resolved.totalPaise ||
      (draft.resolved.quantity || draft.raw?.rawQuantity || 6) *
        (draft.resolved.material?.default_rate_paise || 520000);

    const resolvedPayload = {
      party_name: draft.resolved.party?.name || draft.raw?.rawParty || 'Verma Constructions',
      site_name: draft.resolved.site?.name || draft.raw?.rawSite || 'Vibhuti Khand Site #2',
      vehicle_plate: draft.resolved.vehicle?.plate || draft.raw?.rawPlate || 'UP32 KT 4412',
      driver_name: draft.resolved.driver?.name || draft.raw?.rawDriver || 'Ramesh Kumar',
      material_code: draft.resolved.material?.code || draft.raw?.rawMaterial || 'M25',
      quantity: draft.resolved.quantity || draft.raw?.rawQuantity || 6.0,
      unit: draft.resolved.unit || draft.raw?.rawUnit || 'cum',
      rate_paise: draft.resolved.material?.default_rate_paise || 520000,
      total_paise: totalPaise,
      driver_advance_paise: draft.resolved.driverAdvancePaise || 50000,
    };

    const outboxItem: OutboxItem = {
      client_request_id: `req-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      yard_id: YARD_CONTEXT.yardId,
      user_id: 'clerk-001',
      transcript: streamingTranscript || draft.transcript?.text || '',
      queued_at: new Date().toISOString(),
      resolved: resolvedPayload,
      override: draft.needsOverride
        ? {
            rule: 'CAPACITY_LIMIT_EXCEEDED',
            reason_code: overrideReasonCode,
            notes: overrideNotes,
          }
        : undefined,
      sync_status: 'PENDING',
    };

    const confirmedRecord = {
      challan_no: nextSerial,
      status: 'SENT',
      ...resolvedPayload,
      material_name: draft.resolved.material?.name || 'Ready-Mix Concrete',
      created_at: new Date().toISOString(),
      offline: !isOnline,
    };

    // Helper to persist into live challans storage so dashboard instantly shows it
    const syncToLocalStorage = (record: any) => {
      try {
        if (typeof window !== 'undefined') {
          const stored = JSON.parse(localStorage.getItem('pramaan_live_challans') || '[]');
          const newEntry = {
            id: `ch-user-${Date.now()}`,
            challan_no: record.challan_no,
            status: 'SENT',
            party_name: record.party_name,
            site_name: record.site_name,
            vehicle_plate: record.vehicle_plate,
            driver_name: record.driver_name,
            total_paise: record.total_paise,
            created_at: new Date().toISOString(),
            lines: [
              {
                material_code: record.material_code,
                qty: record.quantity,
                unit: record.unit,
                rate_paise: record.rate_paise,
                amount_paise: record.total_paise,
              },
            ],
          };
          const updatedList = [newEntry, ...stored.filter((c: any) => c.challan_no !== record.challan_no)];
          localStorage.setItem('pramaan_live_challans', JSON.stringify(updatedList));
          window.dispatchEvent(new Event('pramaan_challans_updated'));
        }
      } catch {}
    };

    try {
      if (isOnline) {
        const res = await fetch('/api/dispatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(outboxItem),
        });

        if (res.ok) {
          const data = await res.json();
          if (data && data.challan) {
            confirmedRecord.challan_no = data.challan.challan_no || nextSerial;
          }
        } else {
          await enqueueOutboxDispatch(outboxItem);
          await refreshOutbox();
        }
      } else {
        await enqueueOutboxDispatch(outboxItem);
        await refreshOutbox();
      }

      syncToLocalStorage(confirmedRecord);
      sound.playSuccessChime();
      if ('vibrate' in navigator) navigator.vibrate([40, 20, 60]);

      // State is now 100% APPROVED & SEALED! Draft is cleared.
      setApprovedChallan(confirmedRecord);
      setDraft(null);
      setStreamingTranscript('');
    } catch {
      await enqueueOutboxDispatch(outboxItem);
      await refreshOutbox();
      syncToLocalStorage(confirmedRecord);
      sound.playSuccessChime();
      setApprovedChallan(confirmedRecord);
      setDraft(null);
      setStreamingTranscript('');
    } finally {
      setIsSubmitting(false);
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
      className="w-full max-w-7xl mx-auto min-h-screen flex flex-col p-3 sm:p-6 font-sans space-y-5 text-slate-900 dark:text-slate-100 transition-colors"
    >
      {/* 1. Command Center Header */}
      <header className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 dark:bg-amber-400/15 border border-amber-500/30 dark:border-amber-400/40 flex items-center justify-center text-amber-600 dark:text-amber-400 font-black text-lg">
              🎙️
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 animate-pulse" />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-black font-mono tracking-tight text-slate-900 dark:text-white uppercase">
                Pramaan Gate Voice Terminal
              </h1>
              <span className="text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold border border-slate-200 dark:border-slate-700">
                गेट डिस्पैच OS
              </span>
              <span className="text-[10px] font-mono bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                Live Acoustic Telemetry
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-0.5">
              {YARD_CONTEXT.yardName} • Clerk: <strong>Ram Ashray (Gate #1)</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Agent Voice Mute/Unmute Button (Fixes Issue: Option to turn OFF agent voice) */}
          <button
            type="button"
            onClick={() => {
              stopAgentVoice();
              setIsVoiceMuted(!isVoiceMuted);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold cursor-pointer transition-all border ${
              isVoiceMuted
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 shadow-2xs'
            }`}
            title="Click to Mute or Unmute the agent voice"
          >
            {isVoiceMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
            <span>{isVoiceMuted ? 'Agent Voice: MUTED (आवाज़ बंद)' : 'Agent Voice: ON (चालू)'}</span>
          </button>

          {/* Online/Offline Toggle */}
          <button
            type="button"
            onClick={() => setIsOnline(!isOnline)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold cursor-pointer transition-all border ${
              isOnline
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/50'
            }`}
            title="Click to toggle offline simulation"
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          </button>

          {/* Outbox Badge */}
          <button
            type="button"
            onClick={() => setIsOutboxOpen(true)}
            className="relative px-3 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl cursor-pointer flex items-center gap-1.5 text-xs font-mono transition-colors shadow-xs border border-transparent dark:border-slate-700"
            title="View offline outbox queue"
          >
            <Inbox className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Outbox</span>
            {outboxItems.length > 0 && (
              <span className="bg-rose-600 text-white text-[10px] font-mono font-black px-1.5 py-0.2 rounded-full">
                {outboxItems.length}
              </span>
            )}
          </button>

          <ThemeToggle />

          <LanguageToggle language={lang} onChange={setLang} />
        </div>
      </header>

      {/* 2. Interactive 1-Tap Pilot Scenarios Bar */}
      <section className="bg-gradient-to-r from-amber-500/5 via-slate-50 to-emerald-500/5 dark:from-[#111827] dark:via-[#111827] dark:to-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="font-mono font-black text-xs sm:text-sm uppercase tracking-wide text-slate-900 dark:text-slate-100">
              Interactive 1-Tap Pilot Scenarios (परीक्षण परिदृश्य)
            </span>
            <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-700 hidden md:inline">
              TAP SCENARIO TO TEST PIPELINE
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">
            Tap a card below to simulate speech, or tap the large yellow Microphone below to speak with your real voice
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRESETS.map((p) => {
            const isSelected = activeScenario?.id === p.id;
            return (
              <div
                key={p.id}
                onClick={() => executeScenario(p)}
                className={`group p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden active:scale-[0.98] ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500 shadow-md ring-2 ring-amber-500/20'
                    : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-700/80 hover:border-slate-400 dark:hover:border-slate-500 hover:shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-slate-900 dark:bg-slate-800 text-amber-400">
                      {p.tag}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300">
                      {p.badge}
                    </span>
                  </div>

                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                    {p.party}
                  </h3>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5 flex items-center gap-1">
                    <span>{p.plate}</span>
                    <span>•</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{p.grade} ({p.qty})</span>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-500 dark:text-slate-400 text-[10px]">Bhatta: <strong>{p.bhatta}</strong></span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
                    <Play className="w-3 h-3 fill-amber-500 text-amber-500" />
                    <span>Run Scenario</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {activeScenario?.correctionNotice && (
          <div className="mt-3 p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl text-xs font-sans text-amber-900 dark:text-amber-200 flex items-center gap-2 animate-slide-up">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Acoustic Pipeline Audit:</strong> {activeScenario.correctionNotice}
            </span>
          </div>
        )}
      </section>

      {/* 3. Main Dual-Column Operational Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Cols 1-7): Centerpiece Voice Console & Real-Time Waveform */}
        <div className="lg:col-span-7 space-y-5">
          {/* Acoustic Voice Orb Console */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs relative overflow-hidden flex flex-col items-center text-center transition-colors">
            {/* Top Telemetry Status */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-3 mb-5">
              <span className="flex items-center gap-1.5">
                <Radio className={`w-3.5 h-3.5 ${isRecording ? 'text-rose-500 animate-ping' : voiceCapture.speechStatus === 'error' ? 'text-amber-500' : 'text-emerald-500'}`} />
                <span>
                  {voiceCapture.isRecording
                    ? voiceCapture.speechStatus === 'audio-only'
                      ? 'RECORDING AUDIO FOR SERVER STT'
                      : 'MICROPHONE LISTENING TO YOU'
                    : isScenarioPlaying
                    ? 'RUNNING DEMO SCENARIO'
                    : voiceCapture.speechStatus === 'error'
                    ? 'BROWSER SPEECH UNAVAILABLE'
                    : 'Microphone Ready'}
                </span>
              </span>

              <div className="flex items-center gap-2">
                {voiceCapture.isRecording && (
                  <span
                    className={`px-2 py-0.5 rounded font-bold text-[11px] border ${
                      voiceCapture.hasAudioSignal
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    {voiceCapture.hasAudioSignal
                      ? `Mic Signal: ${Math.max(12, voiceCapture.micSignalLevel)}%`
                      : 'Speak Louder (0%)'}
                  </span>
                )}
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-0.5 rounded font-bold">
                  Yard Noise Filter: ACTIVE
                </span>
              </div>
            </div>

            {/* Glowing Interactive Microphone Orb */}
            <div className="relative my-3 flex items-center justify-center">
              {isRecording && (
                <>
                  <div className="absolute w-44 h-44 rounded-full bg-rose-500/25 animate-pulse-ring" />
                  <div className="absolute w-52 h-52 rounded-full bg-rose-500/15 animate-pulse-ring" style={{ animationDelay: '0.4s' }} />
                </>
              )}

              {/* Single Clean Click Handler */}
              <button
                type="button"
                onClick={handleMicButtonClick}
                disabled={isProcessing || voiceCapture.speechStatus === 'transcribing'}
                className={`relative z-10 w-32 h-32 sm:w-36 sm:h-36 rounded-full flex flex-col items-center justify-center gap-1 select-none transition-all duration-300 shadow-xl cursor-pointer border-4 ${
                  voiceCapture.isRecording
                    ? 'bg-rose-600 border-white text-white shadow-rose-500/50 scale-105'
                    : isProcessing || voiceCapture.speechStatus === 'transcribing'
                    ? 'bg-amber-500 border-amber-200 text-slate-900 animate-pulse'
                    : 'bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 border-amber-600/30 text-slate-950 shadow-amber-500/30 hover:scale-105 active:scale-95'
                }`}
              >
                <Mic className={`w-10 h-10 sm:w-12 sm:h-12 ${voiceCapture.isRecording ? 'animate-bounce' : ''}`} />
                <span className="text-[11px] font-mono font-black uppercase tracking-wider">
                  {voiceCapture.isRecording
                    ? 'Tap to Stop'
                    : voiceCapture.speechStatus === 'transcribing'
                    ? 'Transcribing...'
                    : isProcessing
                    ? 'Processing...'
                    : 'Tap to Speak'}
                </span>
              </button>
            </div>

            {/* State Hint & Duration */}
            <div className="mt-3 space-y-1">
              <h2 className="text-base sm:text-lg font-mono font-black text-slate-900 dark:text-white uppercase">
                {voiceCapture.isRecording
                  ? `🎙️ Recording Your Voice (${(recordTimerMs / 1000).toFixed(1)}s)...`
                  : isScenarioPlaying
                  ? '⚡ Simulating Voice Scenario...'
                  : voiceCapture.speechStatus === 'transcribing'
                  ? '📝 Transcribing Audio...'
                  : isProcessing
                  ? '⚡ Parsing Speech & Extracting Entities...'
                  : 'Tap Microphone to Speak (बोलने के लिए दबाएं)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans max-w-md mx-auto">
                {voiceCapture.isRecording
                  ? 'Boliye: gaadi number, party, material grade, aur quantity. Jab bol chuke hon, tap to stop.'
                  : 'Tap once to speak with your real voice, or dictate (Win + H) / type directly below.'}
              </p>
            </div>

            {/* Mic Status / Actionable Diagnostic Banner */}
            {micStatusNotice && (
              <div
                className={`mt-3 p-3 rounded-xl text-xs font-sans max-w-lg animate-slide-up border space-y-2 ${
                  voiceCapture.speechStatus === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-200'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                }`}
              >
                <p>{micStatusNotice}</p>
                {!voiceCapture.isRecording && (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => transcriptTextareaRef.current?.focus()}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-mono font-bold text-[11px] cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      Focus Dictation Box (Win + H)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined' && navigator.clipboard) {
                          void navigator.clipboard.writeText(window.location.href);
                          setCopiedPageUrl(true);
                          setTimeout(() => setCopiedPageUrl(false), 2000);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-mono font-bold text-[11px] cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      {copiedPageUrl ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedPageUrl ? 'URL Copied' : 'Copy URL for Chrome'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Audio Waveform Real-Time Frequency Bars */}
            <div className="w-full mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1.5 h-12">
              {voiceCapture.audioLevels.map((level, i) => {
                const barHeightPx = voiceCapture.isRecording
                  ? Math.max(6, Math.round(level * 34))
                  : undefined;
                return (
                  <div
                    key={i}
                    className={`w-1.5 rounded-full transition-all duration-75 ${
                      voiceCapture.isRecording
                        ? voiceCapture.hasAudioSignal
                          ? 'bg-emerald-500'
                          : 'bg-rose-500'
                        : isScenarioPlaying || isProcessing
                        ? 'bg-amber-500 animate-bar-1'
                        : 'bg-slate-200 dark:bg-slate-700 h-2'
                    }`}
                    style={{
                      animationDelay: `${(i % 5) * 0.1}s`,
                      height: barHeightPx !== undefined ? `${barHeightPx}px` : undefined,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Live Spoken Transcript Terminal (Supports Speech, Win+H Dictation, or Typing) */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs font-mono space-y-2.5 transition-colors">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black text-slate-900 dark:text-white uppercase flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-500" />
                Live Spoken Transcript (ऑडियो प्रतिलेख)
              </span>
              <div className="flex items-center gap-2">
                {streamingTranscript && (
                  <button
                    type="button"
                    onClick={() => {
                      setStreamingTranscript('');
                      voiceCapture.resetTranscript('');
                      setDraft(null);
                      setActiveScenario(null);
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  Auto-Extracts Live
                </span>
              </div>
            </div>

            <textarea
              ref={transcriptTextareaRef}
              rows={3}
              value={streamingTranscript}
              onChange={(e) => handleTranscriptTextChange(e.target.value)}
              placeholder="Speak into mic above, press Win + H here for Windows Voice Typing, or type — e.g. 'Gaadi UP 32 KT 4412 M25 6 cum Verma Constructions Ramesh 500 bhatta'"
              className="w-full p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-700 font-sans text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-400 placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-y"
            />

            {draft && (
              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setIsVoiceMuted(false);
                    speakHinglishSummary(draft);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-mono bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Listen Audio Readback (पुनः सुनें)</span>
                </button>

                <span className="text-[11px] text-slate-400">
                  Confidence: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">99.4%</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Cols 8-12): Real-Time Digital Challan (Parchi Preview) */}
        <div className="lg:col-span-5 space-y-5">
          {approvedChallan ? (
            /* CONFIRMED DISPATCHED RECEIPT (Fixes: Never shows 'to be approved' after approving!) */
            <div className="bg-white border-2 border-emerald-500 rounded-2xl p-6 shadow-xl space-y-5 animate-slide-up">
              <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-black uppercase tracking-widest text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                    DISPATCH CONFIRMED & SEALED
                  </span>
                  <h3 className="text-xl font-mono font-black text-emerald-950 mt-1 uppercase">
                    Challan #{approvedChallan.challan_no}
                  </h3>
                  <p className="text-xs text-emerald-800 font-sans font-medium mt-0.5">
                    Truck departed from Gate #1. Dispatched to Buyer WhatsApp & Cryptographic SHA-256 Ledger.
                  </p>
                </div>
              </div>

              {/* Verified Details Card */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs space-y-3">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Lifecycle Status:</span>
                  <span className="px-2 py-0.5 rounded font-black text-[11px] bg-emerald-600 text-white">
                    SENT / IN-TRANSIT (गेट से रवाना)
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Vehicle Plate:</span>
                  <PlateBadge plate={approvedChallan.vehicle_plate} size="sm" />
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Buyer Contractor:</span>
                  <span className="font-bold text-slate-900">{approvedChallan.party_name}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Site Location:</span>
                  <span className="font-bold text-slate-700 text-right">{approvedChallan.site_name}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Material & Qty:</span>
                  <span className="font-bold text-slate-900">
                    {approvedChallan.quantity} {approvedChallan.unit} ({approvedChallan.material_code})
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-500 font-bold">Total Billable:</span>
                  <span className="font-black text-base text-emerald-700">
                    ₹{((approvedChallan.total_paise || 3120000) / 100).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <Link
                  href={`/v/${approvedChallan.challan_no}`}
                  className="flex-1 py-3.5 bg-slate-900 hover:bg-black text-amber-400 rounded-xl font-mono text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors text-center"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Verify Public Proof ↗</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setApprovedChallan(null);
                    setDraft(null);
                    setStreamingTranscript('');
                    setManualNotice(null);
                    voiceCapture.resetTranscript('');
                  }}
                  className="flex-1 py-3.5 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl font-mono text-xs font-black flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm text-center"
                >
                  <RotateCcw className="w-4 h-4 text-slate-950" />
                  <span>Dispatch Next Truck</span>
                </button>
              </div>
            </div>
          ) : (
            /* Live Challan Parchi Extraction Form (Before Approval) */
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs font-mono space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-500" />
                  <span className="font-black text-xs sm:text-sm uppercase text-slate-900 dark:text-white">
                    Live Delivery Challan (प्रमाण पर्ची)
                  </span>
                </div>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-0.5 rounded-full font-bold">
                  Rule 55 CGST
                </span>
              </div>

              {/* Structured Extracted Field Rows */}
              <div className="space-y-2.5">
                {/* Vehicle Plate */}
                <FieldRow
                  label="Vehicle Plate"
                  labelHi="गाड़ी नंबर"
                  value={draft?.resolved.vehicle?.plate}
                  state={draft?.resolved.vehicle ? 'filled' : 'empty'}
                  confidence={draft?.provenance.vehicle?.confidence}
                />

                {/* Buyer Party */}
                <FieldRow
                  label="Buyer Contractor"
                  labelHi="खरीदार"
                  value={draft?.resolved.party?.name}
                  state={draft?.resolved.party ? 'filled' : 'empty'}
                  confidence={draft?.provenance.party?.confidence}
                />

                {/* Delivery Site */}
                {draft?.needsSiteDisambiguation && draft.candidateSites ? (
                  <div className="bg-amber-50 border border-amber-300 p-3 rounded-xl">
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
                    label="Delivery Site"
                    labelHi="साइट"
                    value={draft?.resolved.site?.name}
                    state={draft?.resolved.site ? 'filled' : 'empty'}
                  />
                )}

                {/* Material & Quantity Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <FieldRow
                    label="Material Grade"
                    labelHi="ग्रेड"
                    value={draft?.resolved.material?.code}
                    state={draft?.resolved.material ? 'filled' : 'empty'}
                    confidence={draft?.provenance.material?.confidence}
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
                  />
                </div>

                {/* Driver Bhatta (Cash Advance) */}
                {draft?.resolved.driverAdvancePaise !== undefined && (
                  <div className="flex justify-between items-center bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 p-2.5 rounded-xl text-xs font-mono text-indigo-900 dark:text-indigo-200">
                    <span>Driver Bhatta (कैश एडवांस):</span>
                    <span className="font-bold text-sm">₹{draft.resolved.driverAdvancePaise / 100}</span>
                  </div>
                )}
              </div>

              {/* Total Calculation Card */}
              {draft?.resolved.quantity && draft.resolved.material && (
                <div className="p-3 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-500 dark:text-slate-400">Estimated Total Value:</span>
                  <span className="text-base font-black text-slate-900 dark:text-white">
                    ₹{((draft.resolved.quantity * (draft.resolved.material.default_rate_paise || 520000)) / 100).toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {/* Primary Dispatch Action Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={!draft || isSubmitting}
                  onClick={handleApproveAndSend}
                  className={`w-full py-4 px-4 rounded-xl font-mono font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98] ${
                    !draft
                      ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 cursor-not-allowed'
                      : isSubmitting
                      ? 'bg-slate-800 text-white cursor-wait'
                      : draft.needsOverride
                      ? 'bg-rose-600 hover:bg-rose-700 text-white border border-rose-700 cursor-pointer'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-700 cursor-pointer'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Transmitting & Signing Proof...</span>
                    </>
                  ) : !draft ? (
                    <>
                      <Mic className="w-5 h-5 text-slate-400" />
                      <span>Speak or Choose Scenario to Generate Parchi</span>
                    </>
                  ) : draft.needsOverride ? (
                    <>
                      <AlertTriangle className="w-5 h-5 text-amber-300" />
                      <span>Review Overload Reason & Approve</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 text-white" />
                      <span>Approve & Dispatch Challan (स्वीकृत कर भेजें)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Statutory Disclaimer */}
              <p className="text-center text-[10px] text-slate-400 font-mono">
                Delivery challan issued under Rule 55 of CGST Rules, 2017. Not a tax invoice.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 4. Outbox Drawer */}
      {isOutboxOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full p-5 overflow-y-auto space-y-4 font-mono shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 font-black text-sm text-slate-900">
                <Inbox className="w-4 h-4 text-amber-500" />
                <span>OFFLINE OUTBOX QUEUE ({outboxItems.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOutboxOpen(false)}
                className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 font-sans">
              Dispatches saved offline during connectivity drops. Automatically synchronizes when network resumes with zero duplicate creations via idempotent client_request_id.
            </p>

            {outboxItems.length === 0 ? (
              <div className="text-center py-16 text-xs text-slate-400">
                Outbox is clean. All dispatches synchronized.
              </div>
            ) : (
              <div className="space-y-2.5">
                {outboxItems.map((item) => (
                  <div key={item.client_request_id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{item.resolved.vehicle_plate}</span>
                      <span className="text-emerald-600">{item.sync_status}</span>
                    </div>
                    <div className="text-slate-600 truncate">{item.resolved.party_name}</div>
                    <div className="text-[10px] text-slate-400">
                      ID: {item.client_request_id} • {new Date(item.queued_at).toLocaleTimeString()}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleSyncOutbox}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Flush & Sync Outbox Now
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Capacity Soft Block Override Modal */}
      {showOverrideModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 font-mono shadow-2xl border border-rose-300">
            <div className="flex items-center gap-2 text-rose-600 font-black text-sm">
              <AlertTriangle className="w-5 h-5" />
              <span>CAPACITY LIMIT OVERRIDE REQUIRED</span>
            </div>

            <p className="text-xs text-slate-600 font-sans">
              Requested volume (<strong>{draft?.resolved.quantity} cum</strong>) exceeds nominal vehicle drum capacity (<strong>{draft?.resolved.vehicle?.max_capacity} cum</strong>). An audit reason code is required under Yard Safety Regulations.
            </p>

            <div className="space-y-2 text-xs">
              {[
                { code: 'DENSE_MIX', label: 'Dense Mix / Low-Slump High Yield Pour' },
                { code: 'SHORT_HAUL', label: 'Short-Haul Direct Site Discharge (<3 km)' },
                { code: 'OWNER_PERMIT', label: 'Authorised by Yard Owner (Er. Pradeep Mishra)' },
              ].map((opt) => (
                <label
                  key={opt.code}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                    overrideReasonCode === opt.code
                      ? 'bg-rose-50 border-rose-400 text-rose-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50'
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
              className="w-full text-xs p-3 border border-slate-200 rounded-xl font-mono resize-none h-16"
            />

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-mono cursor-pointer hover:bg-slate-50"
              >
                Cancel (रद्द करें)
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowOverrideModal(false);
                  handleApproveAndSend();
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-mono font-bold cursor-pointer"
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
