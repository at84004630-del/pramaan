// packages/ui/src/components/DayTape.tsx
import React from 'react';
import { PlateBadge } from './PlateBadge.js';
import { StatusStamp, StampStatus } from './StatusStamp.js';

export interface DayTapeItem {
  id: string;
  timeStr: string;
  challanNo: string;
  plate: string;
  partyName: string;
  siteName?: string;
  materialCode: string;
  quantity: number;
  unit: string;
  status: StampStatus;
  amountPaise: number;
}

export interface DayTapeProps {
  yardName: string;
  dateStr: string;
  items: DayTapeItem[];
  onSelectChallan?: (id: string) => void;
  className?: string;
}

export const DayTape: React.FC<DayTapeProps> = ({
  yardName,
  dateStr,
  items,
  onSelectChallan,
  className = '',
}) => {
  const totalPaise = items.reduce((acc, curr) => acc + curr.amountPaise, 0);
  const totalVolume = items.reduce((acc, curr) => acc + curr.quantity, 0);

  return (
    <div
      className={`bg-[#FAF7F2] text-[#111315] border-x-2 border-t-2 border-[#1F2428] rounded-t-sm p-4 font-mono shadow-md max-w-md w-full select-none ${className}`}
      style={{
        backgroundImage: 'radial-gradient(#E5E7EB 1px, transparent 1px)',
        backgroundSize: '12px 12px',
      }}
    >
      {/* Tape Header */}
      <div className="text-center border-b-2 border-dashed border-[#111315] pb-3 mb-3">
        <div className="text-[10px] uppercase tracking-widest text-[#48525B]">
          DISPATCH TAPE / दैनिक रसीद पट्टी
        </div>
        <div className="text-sm font-black uppercase text-[#111315]">{yardName}</div>
        <div className="text-xs text-[#48525B] mt-0.5">{dateStr}</div>
      </div>

      {/* Tape Items */}
      <div className="divide-y-2 divide-dashed divide-[#111315]/20 space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectChallan && onSelectChallan(item.id)}
            className="pt-2 hover:bg-black/5 p-1 rounded cursor-pointer transition-colors"
          >
            <div className="flex justify-between items-baseline text-xs mb-1">
              <span className="font-bold text-[#111315]">#{item.challanNo}</span>
              <span className="text-[11px] text-[#48525B]">{item.timeStr}</span>
            </div>

            <div className="flex items-center justify-between gap-2 mb-1.5">
              <PlateBadge plate={item.plate} size="sm" />
              <StatusStamp status={item.status} size="sm" />
            </div>

            <div className="text-xs text-[#111315] font-sans font-semibold truncate">
              {item.partyName}
            </div>
            {item.siteName && (
              <div className="text-[11px] text-[#48525B] font-sans truncate">
                Site: {item.siteName}
              </div>
            )}

            <div className="flex justify-between items-baseline text-xs font-bold text-[#111315] mt-1">
              <span>
                {item.quantity} {item.unit} ({item.materialCode})
              </span>
              <span>₹{(item.amountPaise / 100).toLocaleString('en-IN')}</span>
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <div className="py-6 text-center text-xs text-[#48525B] italic">
            No dispatches recorded today.
          </div>
        )}
      </div>

      {/* Tape Footer / Daily Summary */}
      <div className="mt-4 pt-3 border-t-2 border-double border-[#111315] text-xs space-y-1">
        <div className="flex justify-between font-bold">
          <span>Total Dispatches:</span>
          <span>{items.length} Trucks</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Total Volume:</span>
          <span>{totalVolume.toFixed(1)} Units</span>
        </div>
        <div className="flex justify-between font-black text-sm text-[#111315] pt-1 border-t border-dashed border-[#111315]/40">
          <span>Total Value:</span>
          <span>₹{(totalPaise / 100).toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Jagged Cut Bottom */}
      <div className="mt-4 -mx-4 -mb-4 h-3 bg-[#E5E7EB] flex overflow-hidden">
        {Array.from({ length: 30 }).map((_, i) => (
          <div
            key={i}
            className="w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[8px] border-t-[#FAF7F2]"
          />
        ))}
      </div>
    </div>
  );
};
