import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {DealStatus} from '../protocol/escrowEngine';

interface StatusTagProps {
  status: DealStatus;
}

const STATUS_STYLES: Record<
  DealStatus,
  {label: string; textClass: string; borderClass: string; bgClass: string}
> = {
  LOCKED: {
    label: 'LOCKED',
    textClass: 'text-[#4AD258]',
    borderClass: 'border-[#25602B]',
    bgClass: 'bg-[#020502]',
  },
  WORK_VERIFIED_IN_VAULT: {
    label: 'WORK_VERIFIED_IN_VAULT',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-800/80',
    bgClass: 'bg-[#020502]',
  },
  SETTLED: {
    label: 'SETTLED',
    textClass: 'text-emerald-300',
    borderClass: 'border-[#4AD258]/70',
    bgClass: 'bg-[#020502]',
  },
  CANCELLED_REFUNDED: {
    label: 'CANCELLED_REFUNDED',
    textClass: 'text-[#9EE4A3]',
    borderClass: 'border-[#18381B]',
    bgClass: 'bg-[#020502]',
  },
  EXPIRED_REFUNDED: {
    label: 'EXPIRED_REFUNDED',
    textClass: 'text-amber-200',
    borderClass: 'border-amber-900/80',
    bgClass: 'bg-[#020502]',
  },
  IN_DISPUTE: {
    label: 'IN_DISPUTE',
    textClass: 'text-rose-300',
    borderClass: 'border-rose-800/80',
    bgClass: 'bg-[#020502]',
  },
  DISPUTE_REFUNDED: {
    label: 'DISPUTE_REFUNDED',
    textClass: 'text-rose-200',
    borderClass: 'border-rose-900/80',
    bgClass: 'bg-[#020502]',
  },
};

function renderStatusIcon(status: DealStatus) {
  switch (status) {
    case 'LOCKED':
      return <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'WORK_VERIFIED_IN_VAULT':
      return <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'SETTLED':
      return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'CANCELLED_REFUNDED':
      return <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'EXPIRED_REFUNDED':
      return <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'IN_DISPUTE':
      return <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'DISPUTE_REFUNDED':
      return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function StatusTag({status}: StatusTagProps) {
  const cfg = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[11px] font-medium tracking-tight whitespace-nowrap ${cfg.bgClass} ${cfg.borderClass} ${cfg.textClass}`}
    >
      {renderStatusIcon(status)}
      <span>{cfg.label}</span>
    </span>
  );
}
