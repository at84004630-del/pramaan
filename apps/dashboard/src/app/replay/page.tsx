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
} from 'lucide-react';
import Link from 'next/link';
import { PlateBadge, StatusStamp, ChallanCard, Waveform } from '@pramaan/ui';

const STAGES = [
  {
    step: 1,
    id: 'gate',
    title: '1. Yard Gate Voice Dispatch',
    titleHi: 'गेट पर आवाज से डिस्पैच',
    icon: Mic,
    color: '#FBBF24',
    description: 'Clerk speaks Hinglish for 10s. Voice normalized, entities extracted, live parchi preview populated.',
  },
  {
    step: 2,
    id: 'whatsapp',
    title: '2. WhatsApp to Buyer',
    titleHi: 'खरीदार को व्हाट्सएप',
    icon: Smartphone,
    color: '#00A884',
    description: 'Interactive delivery challan card delivered to site engineer without any app install.',
  },
  {
    step: 3,
    id: 'driver',
    title: '3. Driver Site Unload Photo (GPS)',
    titleHi: 'ड्राइवर द्वारा साइट अनलोड फोटो (जीपीएस)',
    icon: Camera,
    color: '#2563EB',
    description: 'Driver opens link, captures pouring photo, browser locks tamper-proof GPS coordinates.',
  },
  {
    step: 4,
    id: 'verified',
    title: '4. Cryptographic Proof & Settlement',
    titleHi: 'सत्यापित डिजिटल प्रमाण',
    icon: ShieldCheck,
    color: '#059669',
    description: 'Buyer confirms delivery with 1 tap. SHA-256 hash chain sealed. Money-at-risk cleared.',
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
      }, 3500); // 3.5s per stage in auto-play
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying]);

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-[#111315] p-3 sm:p-6 font-sans">
      {/* Top Header */}
      <div className="max-w-4xl mx-auto flex items-center justify-between border-b-2 border-[#111315] pb-3 mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Dashboard</span>
        </Link>
        <div className="text-center">
          <h1 className="text-lg sm:text-xl font-mono font-black uppercase">
            PRAMAAN DISPATCH REPLAY (प्रमाण रीप्ले)
          </h1>
          <div className="text-xs text-[#48525B] font-mono">
            Scrubbable 4-Stage Proof-of-Delivery Lifecycle
          </div>
        </div>
        <span className="text-xs font-mono bg-[#111315] text-[#FBBF24] px-2.5 py-1 rounded font-bold">
          STAGE {currentStep}/4
        </span>
      </div>

      {/* Scrubbable Timeline Controls */}
      <div className="max-w-4xl mx-auto bg-white border-2 border-[#111315] p-4 rounded-sm shadow-md mb-6 font-mono">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2 bg-[#111315] text-[#FBBF24] rounded cursor-pointer hover:bg-black transition-all flex items-center gap-1.5 text-xs font-bold"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause' : 'Auto Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep(1);
              }}
              className="p-2 border border-gray-300 rounded hover:bg-gray-100 cursor-pointer text-xs"
              title="Reset to Stage 1"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs font-bold text-[#48525B]">
            Drag or click stage markers to scrub timeline
          </div>
        </div>

        {/* 4 Interactive Stage Markers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                className={`p-3 rounded border-2 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#111315] text-white border-[#111315] shadow-lg scale-[1.02]'
                    : isCompleted
                    ? 'bg-[#059669]/10 text-[#065F46] border-[#059669]'
                    : 'bg-gray-50 text-[#48525B] border-gray-200 hover:border-gray-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-bold">
                    {isCompleted ? '✓ DONE' : isActive ? '● ACTIVE' : 'PENDING'}
                  </span>
                </div>
                <div className="font-bold text-xs truncate">{s.title.split('.')[1]}</div>
                <div className="text-[10px] opacity-75 truncate">{s.titleHi}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Stage Stage View */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Left: Active Stage Details & Explanation */}
        <div className="bg-white border-2 border-[#111315] rounded-sm p-5 shadow space-y-4">
          <div className="border-b pb-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#D97706] font-bold">
              CURRENT STAGE
            </span>
            <h2 className="text-xl font-mono font-black text-[#111315] mt-0.5">
              {STAGES[currentStep - 1].title}
            </h2>
            <p className="text-xs text-[#48525B] font-sans mt-1">
              {STAGES[currentStep - 1].description}
            </p>
          </div>

          {/* Dynamic Stage Details */}
          {currentStep === 1 && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-[#111315] text-white rounded">
                <span className="text-[10px] text-[#FBBF24] uppercase block mb-1">
                  Audio Dispatch Capture (16kHz Opus):
                </span>
                <Waveform durationMs={10400} filterActive={true} />
                <div className="mt-2 text-xs text-gray-200 font-sans">
                  "Haan, gaadi UP 32 KT 4412, M20... nahi sorry M25 concrete, 6 cubic meter, Verma
                  Constructions ki Vibhuti Khand site bhej rahe hain, driver Ramesh ko 500 bhatta diya."
                </div>
              </div>

              <div className="p-3 bg-gray-50 border rounded space-y-1">
                <div className="text-[#059669] font-bold">✓ Self-Correction: M20 replaced by M25</div>
                <div className="text-[#059669] font-bold">✓ Plate Snapped: UP32 KT 4412</div>
                <div className="text-[#059669] font-bold">✓ Bhatta Advance: ₹500 recorded</div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-[#005C4B] text-white rounded space-y-2">
                <div className="flex justify-between items-center text-[10px] text-gray-300">
                  <span>WhatsApp Business API</span>
                  <span>10:42 AM</span>
                </div>
                <div className="font-bold">Delivery Challan #CH-2026-0001</div>
                <div className="text-xs text-gray-200">
                  Buyer: Verma Constructions <br />
                  Vehicle: UP32 KT 4412 <br />
                  Material: 6 cum M25 Grade <br />
                  Total: ₹31,200
                </div>
                <div className="bg-[#00A884] p-1.5 rounded text-center font-bold text-xs">
                  ✅ 1-Tap Confirmation Button Active
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-white border-2 rounded space-y-2">
                <div className="flex justify-between items-center font-bold text-[#4338CA]">
                  <span>DRIVER PHOTO CAPTURED</span>
                  <span className="text-xs">GPS LOCKED</span>
                </div>
                <div className="h-44 bg-gray-800 text-gray-300 rounded flex flex-col items-center justify-center gap-2">
                  <Camera className="w-8 h-8 text-white" />
                  <span className="text-xs">Unloading Pouring Photo #00452</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#059669] font-bold">
                  <MapPin className="w-4 h-4" />
                  <span>Geofence: 26.8654°N, 80.9981°E (Tower B, Cyber Heights, Vibhuti Khand)</span>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-4 bg-[#059669]/10 border-2 border-[#059669] text-[#065F46] rounded space-y-2">
                <div className="flex items-center gap-2 text-base font-black">
                  <CheckCircle2 className="w-5 h-5 text-[#059669]" />
                  <span>TAMPER-PROOF VERIFIED</span>
                </div>
                <p className="text-xs font-sans text-[#1F2428]">
                  Buyer confirmed via WhatsApp. Driver unloading photo and GPS locked into append-only
                  SHA-256 chain. Money-at-risk cleared into verified receivables.
                </p>
                <div className="text-[10px] text-gray-500 truncate pt-1 border-t">
                  Root Hash: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                </div>
              </div>
            </div>
          )}

          {/* Step Navigators */}
          <div className="flex justify-between pt-2 border-t font-mono text-xs">
            <button
              type="button"
              disabled={currentStep === 1}
              onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
              className={`px-3 py-1.5 rounded border ${
                currentStep === 1 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'
              }`}
            >
              ← Previous Stage
            </button>

            <button
              type="button"
              disabled={currentStep === 4}
              onClick={() => setCurrentStep((prev) => Math.min(4, prev + 1))}
              className={`px-3 py-1.5 rounded font-bold ${
                currentStep === 4
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-[#111315] text-[#FBBF24] hover:bg-black cursor-pointer'
              }`}
            >
              Next Stage →
            </button>
          </div>
        </div>

        {/* Right: Live Challan Parchi Card Projection */}
        <div>
          <ChallanCard
            challanNo="CH-2026-0001"
            status={
              currentStep === 1
                ? 'DRAFT'
                : currentStep === 2 || currentStep === 3
                ? 'SENT'
                : 'CONFIRMED'
            }
            dateStr={new Date().toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
            partyName="Verma Constructions"
            siteName="Vibhuti Khand"
            vehiclePlate="UP32 KT 4412"
            driverName="Ramesh Kumar"
            materialCode="M25"
            materialName="Ready-Mix Concrete M25 Grade"
            quantity={6}
            unit="cum"
            ratePaise={520000}
            totalPaise={3120000}
            driverAdvancePaise={50000}
            latestHash="e3b0c44298fc1c149afbf4c8996fb924"
          />
        </div>
      </div>
    </div>
  );
}
