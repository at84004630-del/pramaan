// packages/ui/src/components/ChallanCard.tsx
import React from 'react';
import { PlateBadge } from './PlateBadge.js';
import { StatusStamp, StampStatus } from './StatusStamp.js';

export interface ChallanCardProps {
  challanNo: string;
  status: StampStatus;
  dateStr: string;
  partyName: string;
  siteName?: string;
  vehiclePlate: string;
  driverName?: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
  ratePaise: number;
  totalPaise: number;
  driverAdvancePaise?: number;
  latestHash?: string;
  className?: string;
  children?: React.ReactNode;
}

export const ChallanCard: React.FC<ChallanCardProps> = ({
  challanNo,
  status,
  dateStr,
  partyName,
  siteName,
  vehiclePlate,
  driverName,
  materialCode,
  materialName,
  quantity,
  unit,
  ratePaise,
  totalPaise,
  driverAdvancePaise,
  latestHash,
  className = '',
  children,
}) => {
  const formatRupees = (paise: number) => {
    return '₹' + (paise / 100).toLocaleString('en-IN');
  };

  return (
    <div
      className={`relative bg-[#FDFBF7] text-[#111315] border-2 border-[#1F2428] rounded-sm p-4 sm:p-6 shadow-md font-sans overflow-hidden ${className}`}
      style={{
        backgroundImage: 'radial-gradient(#E5E7EB 1px, transparent 1px)',
        backgroundSize: '16px 16px',
      }}
    >
      {/* Top Perforation Edge */}
      <div className="absolute top-0 left-0 right-0 h-1.5 flex justify-between overflow-hidden">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="w-2 h-2 rounded-full bg-[#E5E7EB] -mt-1" />
        ))}
      </div>

      {/* Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-[0.03] rotate-[-25deg]">
        <span className="text-7xl font-black font-mono">PRAMAAN PARCHI</span>
      </div>

      {/* Parchi Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-dashed border-[#1F2428]/30 pb-3 mb-4">
        <div>
          <div className="text-xs font-mono tracking-wider uppercase text-[#48525B]">
            DELIVERY CHALLAN / डिस्पैच पर्ची
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono tracking-tight text-[#111315]">
            #{challanNo}
          </div>
          <div className="text-xs text-[#48525B] font-mono mt-0.5">{dateStr}</div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <StatusStamp status={status} size="md" />
          <PlateBadge plate={vehiclePlate} size="sm" />
        </div>
      </div>

      {/* Core Fields Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-4">
        <div className="space-y-1">
          <span className="text-xs font-mono text-[#48525B] uppercase block">
            Buyer / खरीदार
          </span>
          <div className="font-bold text-base text-[#111315]">{partyName}</div>
          <div className="text-xs text-[#1F2428] flex items-center gap-1">
            <span className="font-semibold">Site:</span> {siteName || 'Not specified (अनिर्दिष्ट)'}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono text-[#48525B] uppercase block">
            Material & Grade / माल
          </span>
          <div className="font-bold text-base text-[#111315] flex items-baseline gap-2">
            <span className="font-mono bg-[#111315] text-white px-1.5 py-0.5 rounded text-xs">
              {materialCode}
            </span>
            <span>{materialName}</span>
          </div>
          <div className="text-xs text-[#1F2428]">
            Rate: {formatRupees(ratePaise)} / {unit}
          </div>
        </div>
      </div>

      {/* Quantity & Commercial Monospace Box */}
      <div className="bg-[#EEF2FF] border border-[#C7D2FE] p-3 rounded mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono uppercase text-[#3730A3] block">
              Dispatched Quantity / मात्रा
            </span>
            <div className="text-2xl font-black font-mono text-[#1E1B4B]">
              {quantity} <span className="text-sm font-semibold">{unit}</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] font-mono uppercase text-[#3730A3] block">
              Total Amount (Challan Value)
            </span>
            <div className="text-xl font-black font-mono text-[#1E1B4B]">
              {formatRupees(totalPaise)}
            </div>
          </div>
        </div>

        {/* Bhatta / Driver advance line */}
        {driverAdvancePaise !== undefined && driverAdvancePaise > 0 && (
          <div className="mt-2 pt-2 border-t border-[#C7D2FE]/60 flex justify-between text-xs font-mono text-[#3730A3]">
            <span>Driver Bhatta (Advance Ledger):</span>
            <span className="font-bold">{formatRupees(driverAdvancePaise)} (Cash)</span>
          </div>
        )}
      </div>

      {/* Driver & Dispatcher info */}
      <div className="flex justify-between items-center text-xs text-[#48525B] border-t border-[#1F2428]/20 pt-2 mb-3">
        <div>
          <span className="font-semibold text-[#111315]">Driver:</span> {driverName || 'N/A'}
        </div>
        {latestHash && (
          <div className="font-mono text-[10px] text-right truncate max-w-[200px]" title={latestHash}>
            SHA: {latestHash.substring(0, 12)}...
          </div>
        )}
      </div>

      {children}

      {/* Mandatory Scope Guard Legal Footer */}
      <div className="mt-4 pt-2 border-t-2 border-[#111315] text-center">
        <p className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#111315]">
          Delivery challan. Not a tax invoice.
        </p>
        <p className="text-[9px] text-[#48525B] font-sans">
          Rule 55, CGST Rules 2017. Issued by Gomti ReadyMix & Aggregates Pvt. Ltd.
        </p>
      </div>

      {/* Bottom Perforation Edge */}
      <div className="absolute bottom-0 left-0 right-0 h-1.5 flex justify-between overflow-hidden">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="w-2 h-2 rounded-full bg-[#E5E7EB] -mb-1" />
        ))}
      </div>
    </div>
  );
};
