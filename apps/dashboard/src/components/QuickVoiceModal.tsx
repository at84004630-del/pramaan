'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  X,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Loader2,
  Send,
  Zap,
} from 'lucide-react';
import { PlateBadge } from '@pramaan/ui';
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

const YARD_CONTEXT: YardContext = {
  yardId: LUCKNOW_YARD_ID,
  yardName: 'Gomti ReadyMix & Aggregates Pvt. Ltd.',
  vehicles: LUCKNOW_VEHICLES,
  parties: LUCKNOW_PARTIES,
  sites: LUCKNOW_SITES,
  materials: LUCKNOW_MATERIALS,
  drivers: LUCKNOW_DRIVERS,
};

const QUICK_VOICE_CHIPS = [
  {
    label: 'Balaji • 5.5m³ M30 (8810)',
    phrase: 'Gaadi UP32 MN 8810, Shree Balaji Infra Shaheed Path, M30 grade saade paanch cum, Suresh ko 400 bhatta.',
  },
  {
    label: 'Verma • 6m³ M25 (4412)',
    phrase: 'Gaadi UP 32 KT 4412, M25 concrete, 6 cubic meter, Verma Constructions Vibhuti Khand, Ramesh ko 500 bhatta.',
  },
  {
    label: 'Apex • 10 Ton Steel (2109)',
    phrase: 'UP78 BR 2109 par 10 ton 12mm steel Apex Builders Hazratganj bhej do.',
  },
  {
    label: 'Overload • 8m³ M25 (4412)',
    phrase: 'UP32 KT 4412 mein 8 cum M25 daal do Verma Constructions ke liye.',
  },
];

interface QuickVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChallanCreated: (challan: any) => void;
  currentChallanCount: number;
}

export function QuickVoiceModal({
  isOpen,
  onClose,
  onChallanCreated,
  currentChallanCount,
}: QuickVoiceModalProps) {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [draft, setDraft] = useState<PipelineDraft | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [timerMs, setTimerMs] = useState<number>(0);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopMicrophone();
      setTranscript('');
      setDraft(null);
      setStatusNotice(null);
      setTimerMs(0);
    } else {
      // Auto-start mic when modal opens for true zero-click voice readiness
      startMicrophone();
    }

    return () => {
      stopMicrophone();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [isOpen]);

  const startMicrophone = () => {
    sound.playBeep();
    if ('vibrate' in navigator) navigator.vibrate(50);

    setIsRecording(true);
    setTimerMs(0);
    setStatusNotice('🔴 Listening... Speak vehicle, party, grade & quantity in Hindi/English');

    timerRef.current = setInterval(() => {
      setTimerMs((prev) => prev + 100);
    }, 100);

    const SpeechRecognition =
      (typeof window !== 'undefined' &&
        ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ||
      null;

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'hi-IN'; // Recognizes Hindi, Hinglish, and English accents smoothly

        recognition.onresult = (event: any) => {
          let currentSpoken = '';
          for (let i = 0; i < event.results.length; ++i) {
            currentSpoken += event.results[i][0].transcript + ' ';
          }
          currentSpoken = currentSpoken.trim();

          if (currentSpoken) {
            setTranscript(currentSpoken);

            // Real-time live extraction while user is speaking!
            if (debounceRef.current) clearTimeout(debounceRef.current);
            debounceRef.current = setTimeout(async () => {
              try {
                const liveDraft = await processDispatchVoice(YARD_CONTEXT, {
                  directTranscript: currentSpoken,
                });
                setDraft(liveDraft);
              } catch {}
            }, 180);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('SpeechRecognition error:', event.error);
          if (event.error === 'not-allowed') {
            setStatusNotice('Microphone blocked. Please allow mic permission or click the quick voice chips below.');
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.warn('SpeechRecognition start error:', err);
      }
    } else {
      setStatusNotice('Browser SpeechRecognition not supported. Use quick chips or type spoken text below.');
    }
  };

  const stopMicrophone = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  const handleToggleMic = () => {
    if (isRecording) {
      stopMicrophone();
      sound.playChirp();
    } else {
      startMicrophone();
    }
  };

  const handleApplyChip = async (phrase: string) => {
    stopMicrophone();
    sound.playBeep();
    setTranscript(phrase);
    setIsProcessing(true);
    setStatusNotice('Parsing spoken dispatch...');

    try {
      const result = await processDispatchVoice(YARD_CONTEXT, {
        directTranscript: phrase,
      });
      setDraft(result);
      sound.playSuccessChime();
      setStatusNotice(null);
    } catch {
      sound.playErrorBuzz();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDirectTextChange = (text: string) => {
    setTranscript(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      if (!text.trim()) return;
      try {
        const liveDraft = await processDispatchVoice(YARD_CONTEXT, {
          directTranscript: text,
        });
        setDraft(liveDraft);
      } catch {}
    }, 200);
  };

  const handleConfirmAndCreate = async () => {
    if (!transcript.trim()) {
      setStatusNotice('Please speak into the microphone or click a quick chip first.');
      return;
    }

    setIsSubmitting(true);
    stopMicrophone();

    const plate =
      draft?.resolved?.vehicle?.plate || draft?.raw?.rawPlate || 'UP32 MN 8810';
    const party =
      draft?.resolved?.party?.name || draft?.raw?.rawParty || 'Shree Balaji Infra';
    const site =
      draft?.resolved?.site?.name || draft?.raw?.rawSite || 'Shaheed Path Site #1';
    const driver =
      draft?.resolved?.driver?.name || draft?.raw?.rawDriver || 'Suresh Yadav';
    const materialCode =
      draft?.resolved?.material?.code || draft?.raw?.rawMaterial || 'M30';
    const quantity =
      draft?.resolved?.quantity || draft?.raw?.rawQuantity || 5.5;
    const unit =
      draft?.resolved?.unit || draft?.raw?.rawUnit || 'cum';
    const ratePaise =
      draft?.resolved?.material?.default_rate_paise || 560000;
    const totalPaise =
      draft?.resolved?.totalPaise || Math.round(quantity * ratePaise);

    const nextNo = `CH-2026-0${100 + currentChallanCount + 1}`;

    const newRecord = {
      id: `ch-spoken-${Date.now()}`,
      challan_no: nextNo,
      status: 'SENT',
      party_name: party,
      site_name: site,
      vehicle_plate: plate,
      driver_name: driver,
      total_paise: totalPaise,
      created_at: new Date().toISOString(),
      lines: [
        {
          material_code: materialCode,
          qty: quantity,
          unit: unit,
          rate_paise: ratePaise,
          amount_paise: totalPaise,
        },
      ],
    };

    // 1. Post to API in background (non-blocking)
    try {
      fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_request_id: `req-${Date.now()}`,
          yard_id: YARD_CONTEXT.yardId,
          user_id: 'clerk-001',
          transcript,
          resolved: {
            party_name: party,
            site_name: site,
            vehicle_plate: plate,
            driver_name: driver,
            material_code: materialCode,
            quantity,
            unit,
            rate_paise: ratePaise,
            total_paise: totalPaise,
          },
        }),
      }).catch(() => {});
    } catch {}

    sound.playSuccessChime();
    if ('vibrate' in navigator) navigator.vibrate([40, 20, 60]);

    // 2. Insert into dashboard immediately
    onChallanCreated(newRecord);
    setIsSubmitting(false);
    onClose();
  };

  if (!isOpen) return null;

  const seconds = Math.floor(timerMs / 1000);
  const millis = Math.floor((timerMs % 1000) / 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-500/80 rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 dark:bg-amber-400/10 border border-amber-500/40 dark:border-amber-400/30 flex items-center justify-center text-amber-700 dark:text-amber-400 text-lg font-black">
              🎙️
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-950 dark:text-white tracking-tight flex items-center gap-2">
                <span>Spoken Gate Dispatch</span>
                <span className="text-[11px] font-mono bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold border border-amber-300 dark:border-amber-700">
                  आवाज़ से चालान
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Speak vehicle plate, buyer, grade & quantity. Dynamic real-time entity extraction.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Center Microphone & Sound Wave */}
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl p-6 text-white text-center space-y-4 shadow-inner border border-slate-800">
          <div className="relative inline-block">
            {isRecording && (
              <span className="absolute -inset-3 rounded-full bg-rose-500/30 animate-ping" />
            )}
            <button
              type="button"
              onClick={handleToggleMic}
              className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/50 scale-105'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-400/50'
              }`}
              title={isRecording ? 'Click to Stop Listening' : 'Click to Speak'}
            >
              {isRecording ? <Mic className="w-9 h-9 animate-pulse" /> : <MicOff className="w-9 h-9" />}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-center gap-2 font-mono text-sm font-bold">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isRecording ? 'bg-rose-500 animate-ping' : 'bg-slate-500'
                }`}
              />
              <span>
                {isRecording
                  ? `RECORDING: 00:${seconds.toString().padStart(2, '0')}.${millis}s`
                  : 'MIC PAUSED (TAP TO SPEAK)'}
              </span>
            </div>
            {statusNotice && (
              <p className="text-xs text-amber-300 font-medium mt-1">
                {statusNotice}
              </p>
            )}
          </div>
        </div>

        {/* Live Spoken Transcript Box */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Live Spoken Transcript (ऑडियो प्रतिलेख):
            </span>
            {transcript && (
              <button
                type="button"
                onClick={() => {
                  setTranscript('');
                  setDraft(null);
                }}
                className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            rows={2}
            value={transcript}
            onChange={(e) => handleDirectTextChange(e.target.value)}
            placeholder="Live words will appear here as you speak, e.g. 'UP32 MN 8810 Shree Balaji 5.5 cum M30 400 bhatta'..."
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-sans focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 resize-none font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
        </div>

        {/* Real-time Extracted Parchi Preview */}
        <div className="bg-amber-500/10 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/60 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-black uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Real-Time Extracted Parchi (पर्ची पूर्वावलोकन)
            </span>
            <span className="text-[10px] font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded font-bold text-slate-600 dark:text-slate-300 border border-amber-200 dark:border-amber-700/60">
              Rule 55 CGST
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
            <div className="bg-white dark:bg-slate-800/90 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-700/60 space-y-1">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">Vehicle Plate</span>
              <PlateBadge
                plate={
                  draft?.resolved?.vehicle?.plate ||
                  draft?.raw?.rawPlate ||
                  (isRecording ? 'Listening...' : 'Pending')
                }
                size="sm"
              />
            </div>

            <div className="bg-white dark:bg-slate-800/90 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-700/60 space-y-0.5">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">Buyer Party</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 truncate block">
                {draft?.resolved?.party?.name ||
                  draft?.raw?.rawParty ||
                  (isRecording ? 'Detecting...' : '—')}
              </span>
            </div>

            <div className="bg-white dark:bg-slate-800/90 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-700/60 space-y-0.5">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">Material & Qty</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 block">
                {draft?.resolved?.quantity || draft?.raw?.rawQuantity || '—'}{' '}
                {draft?.resolved?.unit || draft?.raw?.rawUnit || 'cum'}{' '}
                <span className="text-amber-800 dark:text-amber-400">
                  ({draft?.resolved?.material?.code || draft?.raw?.rawMaterial || '—'})
                </span>
              </span>
            </div>

            <div className="bg-white dark:bg-slate-800/90 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-700/60 space-y-0.5">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">Total Billable</span>
              <span className="font-black text-emerald-700 dark:text-emerald-400 text-sm block">
                ₹{(((draft?.resolved?.totalPaise || 0)) / 100).toLocaleString('en-IN') || '0'}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Voice Chips (One-tap spoken simulations) */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase block">
            Or tap a pre-tested spoken scenario:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_VOICE_CHIPS.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyChip(chip.phrase)}
                className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-950/60 hover:border-amber-400 dark:hover:border-amber-600 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-xs font-bold rounded-xl transition-colors cursor-pointer text-center"
          >
            Cancel (रद्द करें)
          </button>

          <button
            type="button"
            disabled={!transcript.trim() || isSubmitting}
            onClick={handleConfirmAndCreate}
            className={`flex-2 py-3 rounded-xl font-mono text-xs font-black flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer ${
              transcript.trim() && !isSubmitting
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            )}
            <span>Confirm & Add to Ledger (चालान दर्ज करें)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
