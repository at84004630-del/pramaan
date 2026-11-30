'use client';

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
  FileSpreadsheet,
  Mic,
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
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-sans font-medium bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-xl cursor-pointer shadow-2xs text-slate-600 dark:text-slate-300 transition-colors"
      >
        <Search className="w-4 h-4 text-slate-400" />
        <span className="hidden sm:inline">Search dispatches, actions...</span>
        <span className="sm:hidden">Search...</span>
        <kbd className="bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-1.5 py-0.5 rounded-md text-[10px] text-slate-700 dark:text-slate-300 font-mono font-bold">
          ⌘K
        </kbd>
      </button>

      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Global Command Palette"
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-start justify-center pt-20 p-4 font-sans animate-fade-in"
      >
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden transition-colors">
          <div className="flex items-center border-b border-slate-100 dark:border-slate-800 px-4 py-3 bg-slate-50/50 dark:bg-slate-950/40">
            <Search className="w-4 h-4 text-slate-400 mr-2.5" />
            <Command.Input
              placeholder="Search challan #, vehicle plate, buyer, or action..."
              className="w-full bg-transparent outline-none text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-sans"
            />
            <kbd className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded font-mono font-bold">ESC</kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 text-xs space-y-1">
            <Command.Empty className="p-6 text-center text-slate-400 text-xs">
              No matching dispatches or actions found.
            </Command.Empty>

            {/* Quick Actions */}
            <Command.Group heading="QUICK ACTIONS / त्वरित कार्य" className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  router.push('/gate');
                }}
                className="flex items-center gap-2 p-2 rounded-xl hover:bg-amber-500/10 hover:text-slate-950 cursor-pointer text-slate-700 transition-colors"
              >
                <Mic className="w-4 h-4 text-amber-500" />
                <span className="font-semibold">Open Gate Voice Terminal (गेट टर्मिनल)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  router.push('/buyer-simulator');
                }}
                className="flex items-center gap-2 p-2 rounded-xl hover:bg-emerald-500/10 hover:text-slate-950 cursor-pointer text-slate-700 transition-colors"
              >
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold">Simulate WhatsApp Delivery (व्हाट्सएप पुष्टि)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  router.push('/replay');
                }}
                className="flex items-center gap-2 p-2 rounded-xl hover:bg-blue-500/10 hover:text-slate-950 cursor-pointer text-slate-700 transition-colors"
              >
                <Play className="w-4 h-4 text-blue-600" />
                <span className="font-semibold">Open Dispatch Replay (डेमो रीप्ले)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('open-export-modal'));
                  }
                }}
                className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-100 hover:text-slate-950 cursor-pointer text-slate-700 transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4 text-amber-500" />
                <span className="font-semibold">Export Excel & Tally Challan Register (एक्सेल व टैली एक्सपोर्ट)</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  setOpen(false);
                  onToggleLang();
                }}
                className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-100 hover:text-slate-950 cursor-pointer text-slate-700 transition-colors"
              >
                <Languages className="w-4 h-4 text-slate-600" />
                <span className="font-semibold">Toggle Hindi / English (भाषा बदलें)</span>
              </Command.Item>
            </Command.Group>

            {/* Dispatches List */}
            {challans.length > 0 && (
              <Command.Group heading="LIVE YARD DISPATCHES" className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400 px-2 py-1 mt-2">
                {challans.map((c) => (
                  <Command.Item
                    key={c.id || c.challan_no}
                    onSelect={() => {
                      setOpen(false);
                      onSelectChallan(c);
                    }}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-amber-50 cursor-pointer text-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-slate-400" />
                      <div>
                        <div className="font-mono font-bold text-slate-950">
                          #{c.challan_no} • {c.vehicle_plate}
                        </div>
                        <div className="text-[11px] text-slate-500 font-sans">
                          {c.party_name} ({c.lines?.[0]?.material_code || 'M25'} • {c.lines?.[0]?.qty || 6} cum)
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-xs text-slate-900">
                        ₹{((c.total_paise || 3120000) / 100).toLocaleString('en-IN')}
                      </div>
                      <span className="text-[10px] font-sans font-bold uppercase text-slate-500">
                        {c.status}
                      </span>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </div>
      </Command.Dialog>
    </>
  );
};
