// packages/ui/src/components/StatusStamp.tsx
import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Clock, ShieldCheck } from 'lucide-react';

export type StampStatus =
  | 'DRAFT'
  | 'SENT'
  | 'CONFIRMED'
  | 'AUTO_CONFIRMED'
  | 'DISPUTED'
  | 'RESOLVED'
  | 'VOID';

export interface StatusStampProps {
  status: StampStatus;
  animate?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  triggerHaptic?: boolean;
}

export const StatusStamp: React.FC<StatusStampProps> = ({
  status,
  animate = false,
  size = 'md',
  className = '',
  triggerHaptic = false,
}) => {
  useEffect(() => {
    if (triggerHaptic && typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        if (status === 'CONFIRMED' || status === 'AUTO_CONFIRMED') {
          navigator.vibrate([40, 20, 60]);
        } else if (status === 'DISPUTED') {
          navigator.vibrate([100, 50, 100]);
        }
      } catch (e) {
        // Haptic not allowed without prior user interaction or in iframe
      }
    }
  }, [status, triggerHaptic]);

  const configs: Record<
    StampStatus,
    {
      label: string;
      labelHi: string;
      borderColor: string;
      textColor: string;
      bgColor: string;
      Icon: React.ComponentType<{ className?: string }>;
      rotation: string;
      shape: string;
    }
  > = {
    CONFIRMED: {
      label: 'VERIFIED',
      labelHi: 'सत्यापित',
      borderColor: 'border-[#059669]',
      textColor: 'text-[#059669]',
      bgColor: 'bg-[#059669]/10',
      Icon: CheckCircle2,
      rotation: '-rotate-3',
      shape: 'rounded-md border-4 border-double',
    },
    AUTO_CONFIRMED: {
      label: 'AUTO-CONFIRMED',
      labelHi: 'स्वतः सत्यापित',
      borderColor: 'border-[#0D9488]',
      textColor: 'text-[#0D9488]',
      bgColor: 'bg-[#0D9488]/10',
      Icon: ShieldCheck,
      rotation: '-rotate-2',
      shape: 'rounded border-2 border-dashed',
    },
    DISPUTED: {
      label: 'DISPUTED',
      labelHi: 'विवादित',
      borderColor: 'border-[#DC2626]',
      textColor: 'text-[#DC2626]',
      bgColor: 'bg-[#DC2626]/10',
      Icon: AlertTriangle,
      rotation: 'rotate-3',
      shape: 'border-4 border-solid',
    },
    RESOLVED: {
      label: 'RESOLVED',
      labelHi: 'निस्तारित',
      borderColor: 'border-[#2563EB]',
      textColor: 'text-[#2563EB]',
      bgColor: 'bg-[#2563EB]/10',
      Icon: CheckCircle2,
      rotation: 'rotate-1',
      shape: 'rounded-sm border-2',
    },
    VOID: {
      label: 'VOID / CANCELLED',
      labelHi: 'रद्द',
      borderColor: 'border-[#4B5563]',
      textColor: 'text-[#4B5563]',
      bgColor: 'bg-[#4B5563]/10',
      Icon: XCircle,
      rotation: '-rotate-6',
      shape: 'line-through border-2 border-black',
    },
    SENT: {
      label: 'DISPATCHED',
      labelHi: 'भेजा गया',
      borderColor: 'border-[#D97706]',
      textColor: 'text-[#D97706]',
      bgColor: 'bg-[#D97706]/10',
      Icon: Clock,
      rotation: 'rotate-0',
      shape: 'rounded border-2',
    },
    DRAFT: {
      label: 'GATE DRAFT',
      labelHi: 'ड्राफ्ट',
      borderColor: 'border-[#6B7280]',
      textColor: 'text-[#6B7280]',
      bgColor: 'bg-[#6B7280]/10',
      Icon: Clock,
      rotation: 'rotate-0',
      shape: 'border border-dashed',
    },
  };

  const cfg = configs[status] || configs.DRAFT;
  const Icon = cfg.Icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-3 py-1 gap-1.5',
    lg: 'text-base sm:text-lg px-4 py-2 gap-2 tracking-wider',
  }[size];

  const animationClass = animate ? 'animate-stamp-slam' : '';

  return (
    <div
      className={`inline-flex items-center font-mono font-black uppercase tracking-widest select-none ${cfg.borderColor} ${cfg.textColor} ${cfg.bgColor} ${cfg.shape} ${cfg.rotation} ${sizeClasses} ${animationClass} ${className}`}
      style={{
        textShadow: '0 0 1px rgba(0,0,0,0.1)',
      }}
    >
      <Icon className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
      <span>{cfg.label}</span>
      <span className="text-[10px] opacity-75 font-sans font-normal ml-0.5">({cfg.labelHi})</span>
    </div>
  );
};
