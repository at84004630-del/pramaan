// apps/dashboard/src/components/CommandPalette.tsx
import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import {
  Search,
  Download,
  Smartphone,
  Play,
  ShieldAlert,
  Languages,
  Truck,
  Building,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export interface CommandPaletteProps {
  challans: any[];
  onSelectChallan: (challan: any) => void;
  onToggleLang: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  challans,
  onSelectChallan,
  onToggleLang,
}) => {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono bg-white border border-[#111315]/20 hover:border-[#111315] rounded cursor-pointer shadow-sm text-[#48525B]"
      >
        <Search className="w-3.5 h-3.5" />
        <span>Search dispatches, actions...</span>
        <kbd className="bg-gray-100 border px-1.5 py-0.5 rounded text-[10px] text-[#111315] font-bold">
          ⌘K
        </kbd>
      </button>

      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Global Command Palette"
        className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-24 p-4 font-mono"
      >
        <div className="w-full max-w-lg bg-white border-2 border-[#111315] rounded-sm shadow-2xl overflow-hidden">
          <div className="flex items-center border-b px-3 py-2 bg-[#F9FAFB]">
            <Search className="w-4 h-4 text-[#48525B] mr-2" />
            <Command.Input
              placeholder="Search challan #, plate, party, or action..."
              className="w-full bg-transparent outline-none text-sm text-[#111315] placeholder-gray-400"
            />
          </div>

          <Command.List className="max-h-72 overflow-y-auto p-2 text-xs space-y-1">
            <Command.Empty className="p-4 text-center text-[#48525B]">
              No matching dispatches or actions found.
            </Command.Empty>

            {/* Quick Actions */}
            <Command.Group heading="QUICK ACTIONS / त्वरित कार्य">
              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  window.open('/api/export/tally', '_blank');
                }}
                className="flex items-center gap-2 p-2 rounded hover:bg-[#FBBF24]/30 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#059669]" />
                <span>Export Tally / GST Delivery Challan CSV</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  router.push('/buyer-simulator');
                }}
                className="flex items-center gap-2 p-2 rounded hover:bg-[#FBBF24]/30 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-[#2563EB]" />
                <span>Open Buyer WhatsApp Simulator</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  router.push('/replay');
                }}
                className="flex items-center gap-2 p-2 rounded hover:bg-[#FBBF24]/30 cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#D97706]" />
                <span>Open Dispatch Replay Timeline (Demo)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  router.push('/overrides');
                }}
                className="flex items-center gap-2 p-2 rounded hover:bg-[#FBBF24]/30 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
                <span>View Capacity Overrides Audit Report</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  onToggleLang();
                }}
                className="flex items-center gap-2 p-2 rounded hover:bg-[#FBBF24]/30 cursor-pointer"
              >
                <Languages className="w-4 h-4 text-[#4B5563]" />
                <span>Toggle Language (EN / हिन्दी)</span>
              </Command.Item>
            </Command.Group>

            {/* Challans */}
            <Command.Group heading="RECENT DISPATCHES / हालिया डिस्पैच">
              {challans.map((c) => (
                <Command.Item
                  key={c.id}
                  value={`${c.challan_no} ${c.vehicle_plate} ${c.party_name}`}
                  onSelect={() => {
                    setOpen(false);
                    onSelectChallan(c);
                  }}
                  className="flex items-center justify-between p-2 rounded hover:bg-gray-100 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-[#48525B]" />
                    <span className="font-bold text-[#111315]">#{c.challan_no}</span>
                    <span className="text-[#48525B] font-sans truncate max-w-[150px]">
                      {c.party_name}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] font-bold">
                    <span>{c.vehicle_plate}</span> • <span>{c.status}</span>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </div>
      </Command.Dialog>
    </>
  );
};
