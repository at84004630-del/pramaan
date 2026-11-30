'use client';

import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ArrowLeft,
  Mic,
  Smartphone,
  Camera,
  ShieldCheck,
  CheckCircle2,
  Clock,
  MapPin,
  ChevronRight,
  ExternalLink,
  Lock,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { PlateBadge, StatusStamp, ChallanCard, Waveform } from '@pramaan/ui';

const STAGES = [
  {
    step: 1,
    id: 'gate',
    title: '1. Yard Voice Dispatch',
    titleHi: 'गेट पर आवाज से डिस्पैच',
    icon: Mic,
    color: '#FBBF24',
    badge: 'STAGE 1: GATE CLERK',
    description:
      'Clerk holds button and speaks naturally in Hinglish for 10s. Deterministic engine normalizes speech, handles self-correction (M20 ➔ M25), and populates live delivery challan.',
  },
  {
    step: 2,
    id: 'whatsapp',
    title: '2. WhatsApp Delivery',
    titleHi: 'खरीदार को व्हाट्सएप',
    icon: Smartphone,
    color: '#00A884',
    badge: 'STAGE 2: SITE ENGINEER',
    description:
      'Zero-install delivery challan sent directly to site engineer on WhatsApp with 1-tap Confirm / Dispute interactive buttons.',
  },
  {
    step: 3,
    id: 'driver',
    title: '3. Driver GPS Unload',
    titleHi: 'ड्राइवर द्वारा साइट अनलोड फोटो (जीपीएस)',
    icon: Camera,
    color: '#2563EB',
    badge: 'STAGE 3: DRIVER PROOF',
    description:
      'Driver opens mobile link, snaps unloading pour photo, and browser locks tamper-proof GPS coordinates against the buyer site.',
  },
  {
    step: 4,
    id: 'verified',
    title: '4. Cryptographic Proof',
    titleHi: 'सत्यापित डिजिटल प्रमाण',
    icon: ShieldCheck,
    color: '#059669',
    badge: 'STAGE 4: AUDIT LEDGER',
    description:
      'Buyer confirms receipt. Lifecycle is sealed in an append-only SHA-256 hash-chained ledger. Money at risk is settled.',
  },
];

export default function DispatchReplayPage() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev >= 4) {
            setIsPlaying(false);
            return 4;
          }
          return prev + 1;
        });
      }, 4000); // 4.0s per stage in auto-play
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying]);

  return (
    <div
      suppressHydrationWarning
      className="min-h-screen bg-slate-50 text-slate-900 p-3 sm:p-6 font-sans space-y-5"
    >
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Navigation & Context Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 p-3.5 rounded-2xl shadow-2xs">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-sans font-bold text-slate-700 hover:text-slate-950 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Back to Yard Command Center</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-sans bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <span>4-Stage Product Lifecycle Tour</span>
            </span>
          </div>
        </div>

        {/* Evaluator Explainer Card */}
        <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-4 text-xs font-sans text-amber-950 flex items-start gap-3 shadow-2xs">
          <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-sm text-amber-950">
              Interactive Hackathon Demo Walkthrough (प्रमाण उत्पाद पूर्वावलोकन)
            </div>
            <p className="text-amber-800 text-xs leading-relaxed">
              This interactive tour demonstrates how Pramaan closes the dispute loop in 4 stages: Gate voice input &rarr; WhatsApp confirmation &rarr; Driver GPS unload &rarr; Cryptographic SHA-256 seal. For live yard operation, use <strong>Gate Terminal</strong> or <strong>Yard Command</strong> in the top navigation bar.
            </p>
          </div>
        </div>

        {/* Presentation Header */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-sans font-extrabold text-slate-950 tracking-tight">
              Pramaan Dispatch Replay (प्रमाण रीप्ले)
            </h1>
            <div className="text-xs text-slate-500 font-sans mt-0.5">
              Automated 4-Stage Proof-of-Delivery Lifecycle &bull; Lucknow Pilot Case Study
            </div>
          </div>

          <div className="flex items-center gap-2 font-sans">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className="px-4 py-2 bg-slate-900 hover:bg-black text-amber-400 rounded-xl cursor-pointer transition-all flex items-center gap-2 text-xs font-bold shadow-xs"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause Auto-Scrubber' : 'Auto-Play Walkthrough'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep(1);
              }}
              className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer text-xs text-slate-600"
              title="Reset to Stage 1"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Stage Interactive Stepper */}
        <div className="bg-white border border-slate-200 p-3 sm:p-4 rounded-2xl shadow-xs font-sans">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {STAGES.map((s) => {
              const Icon = s.icon;
              const isActive = currentStep === s.step;
              const isCompleted = currentStep > s.step;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentStep(s.step);
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-amber-400 border-slate-900 shadow-md scale-[1.02]'
                      : isCompleted
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      {isCompleted ? '✓ Done' : isActive ? '● Active' : 'Step ' + s.step}
                    </span>
                  </div>
                  <div className="font-bold text-xs truncate">{s.title}</div>
                  <div className="text-[10px] opacity-80 truncate">{s.titleHi}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage Content Grid: Left Stage Details, Right Live Artifact Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start font-sans">
          {/* Left Column (Cols 1-6): Stage Intelligence & Breakdown */}
          <div className="lg:col-span-6 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-4">
            <div className="border-b pb-3">
              <span className="text-[10px] uppercase tracking-widest text-[#059669] font-black">
                {STAGES[currentStep - 1].badge}
              </span>
              <h2 className="text-xl font-mono font-black text-[#111315] mt-0.5">
                {STAGES[currentStep - 1].title}
              </h2>
              <p className="text-xs text-[#48525B] font-sans mt-1 leading-relaxed">
                {STAGES[currentStep - 1].description}
              </p>
            </div>

            {/* Stage 1 Breakdown */}
            {currentStep === 1 && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#0D1117] text-white rounded space-y-2">
                  <div className="text-[10px] text-[#FBBF24] uppercase font-bold">
                    Spoken Hinglish Dispatch (10.4s):
                  </div>
                  <Waveform durationMs={10400} filterActive={true} />
                  <div className="text-xs text-gray-200 font-sans p-2 bg-black/40 rounded border border-white/10">
                    "Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma
                    Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya."
                  </div>
                </div>

                <div className="p-3 bg-[#D1FAE5] border border-[#059669] text-[#065F46] rounded space-y-1">
                  <div className="font-bold">✓ Self-Correction: M20 replaced by M25 (Concrete)</div>
                  <div className="font-bold">✓ Plate Snapping: UP32 KT 4412 (Registered Transit Mixer)</div>
                  <div className="font-bold">✓ Driver Bhatta: ₹500 cash advance ledgered</div>
                </div>
              </div>
            )}

            {/* Stage 2 Breakdown */}
            {currentStep === 2 && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#E8F5E9] border border-[#2E7D32] text-[#1B5E20] rounded space-y-1">
                  <div className="font-bold">✓ WhatsApp Business API Dispatch Event</div>
                  <div>Recipient: Er. Vikas Verma (+91 98765 00001)</div>
                  <div>Delivery Status: Interactive Card with Quick Confirm Action</div>
                </div>

                <div className="p-3 bg-gray-50 border rounded text-xs font-sans text-[#4B5563]">
                  Pramaan eliminates the need for contractors to install an app. Site engineers approve directly on WhatsApp via a secure one-tap webhook.
                </div>
              </div>
            )}

            {/* Stage 3 Breakdown */}
            {currentStep === 3 && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#EEF2FF] border border-[#4338CA] text-[#312E81] rounded space-y-1">
                  <div className="font-bold">✓ GPS-Locked Geofence Capture</div>
                  <div>Latitude / Longitude: 26.8654° N, 80.9981° E</div>
                  <div>Accuracy Radius: 5 meters (Vibhuti Khand Site #2)</div>
                  <div>Timestamp: 09:42 AM IST</div>
                </div>

                <div className="p-3 bg-gray-50 border rounded text-xs font-sans text-[#4B5563]">
                  The transit mixer driver cannot submit a delivery photo without matching site geofence bounds, preventing unauthorized dump claims.
                </div>
              </div>
            )}

            {/* Stage 4 Breakdown */}
            {currentStep === 4 && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#D1FAE5] border border-[#059669] text-[#065F46] rounded space-y-1">
                  <div className="font-bold">✓ Cryptographic Ledger Sealed</div>
                  <div>Event Sequence: DISPATCH ➔ SENT ➔ DRIVER_PHOTO ➔ BUYER_TAP</div>
                  <div>Hash Intact: e3b0c44... ➔ 8f4343... ➔ a7c51d... ➔ 3a4921...</div>
                  <div>Money at Risk: ₹0 (Settled on Owner Dashboard)</div>
                </div>

                <div className="p-3 bg-gray-50 border rounded text-xs font-sans text-[#4B5563]">
                  DB trigger completely blocks modifications. The delivery is now legally fortified under Rule 55 of CGST Rules, 2017.
                </div>
              </div>
            )}
          </div>

          {/* Right Column (Cols 7-12): Dynamic Live Visual Artifact */}
          <div className="lg:col-span-6 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-3 font-sans">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
              <span className="font-bold text-xs uppercase text-slate-900 tracking-wider">
                Stage {currentStep} Artifact Output
              </span>
              <span className="text-[11px] text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded-full">Rule 55 CGST</span>
            </div>

            {currentStep === 1 && (
              <ChallanCard
                challanNo="CH-2026-0001"
                status="DRAFT"
                dateStr="30 Nov 2026"
                partyName="Verma Constructions"
                siteName="Vibhuti Khand Site #2"
                vehiclePlate="UP32 KT 4412"
                driverName="Ramesh Kumar"
                materialCode="M25"
                materialName="Ready-Mix Concrete"
                quantity={6.0}
                unit="cum"
                ratePaise={520000}
                totalPaise={3120000}
                driverAdvancePaise={50000}
              />
            )}

            {currentStep === 2 && (
              <div className="bg-[#EFEAE2] p-3 rounded-lg border shadow-inner space-y-2 font-sans text-xs">
                <div className="bg-white p-3 rounded-lg shadow-sm space-y-2 border">
                  <div className="flex justify-between font-bold text-sm text-[#008069]">
                    <span>Pramaan Delivery Challan</span>
                    <span className="font-mono text-xs">#CH-2026-0001</span>
                  </div>
                  <div className="space-y-1 text-gray-800">
                    <div>Buyer: <strong>Verma Constructions</strong></div>
                    <div>Site: Vibhuti Khand Site #2</div>
                    <div>Item: 6 cum Ready-Mix Concrete (M25)</div>
                    <div>Total: ₹31,200</div>
                  </div>
                  <div className="pt-2 flex gap-2">
                    <button className="flex-1 py-1.5 bg-[#008069] text-white rounded font-bold text-xs">
                      Confirm Delivery
                    </button>
                    <button className="flex-1 py-1.5 bg-white border border-red-500 text-red-600 rounded font-bold text-xs">
                      Dispute
                    </button>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-3 text-xs">
                <div className="h-56 bg-gray-900 rounded-sm relative flex flex-col items-center justify-center p-4 text-white overflow-hidden border">
                  <Camera className="w-10 h-10 text-gray-400 mb-2" />
                  <div className="font-mono font-bold text-center">
                    [SITE UNLOAD PHOTO CAPTURED]
                  </div>
                  <div className="text-[11px] text-gray-400 font-mono mt-1">
                    Transit Mixer UP32 KT 4412 at Vibhuti Khand
                  </div>
                  <div className="absolute bottom-2 left-2 bg-black/80 px-2 py-1 rounded text-[10px] text-[#FBBF24] font-mono flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>26.8654° N, 80.9981° E • 5m accuracy</span>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="p-4 bg-[#F8F9FA] border-2 border-[#059669] rounded-sm space-y-3 text-xs">
                <div className="flex items-center gap-2 text-[#059669] font-bold">
                  <ShieldCheck className="w-6 h-6" />
                  <span className="text-sm">CRYPTOGRAPHIC PROOF CERTIFICATE</span>
                </div>
                <div className="space-y-1 text-gray-800">
                  <div>Challan Serial: <strong>#CH-2026-0001</strong></div>
                  <div>Final Status: <strong className="text-[#059669]">CONFIRMED (सत्यापित)</strong></div>
                  <div>Proof Chain: 4 Events Verified (0 Broken Links)</div>
                  <div>Tally Export: Ready for accounting synchronization</div>
                </div>
                <Link
                  href="/v/CH-2026-0001"
                  className="inline-flex items-center gap-1.5 text-xs text-[#059669] font-bold hover:underline"
                >
                  <span>Open Public Verification Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
