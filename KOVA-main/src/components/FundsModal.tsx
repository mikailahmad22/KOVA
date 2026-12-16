import {useEffect, useMemo} from 'react';
import {PlusCircle, Wallet, X} from 'lucide-react';
import {
  convertCurrency,
  convertToUsd,
  EscrowDeal,
  formatCurrency,
  formatUsd,
  PROTOCOL_FEE_RATE,
  ProtocolState,
  round2,
} from '../protocol/escrowEngine';
import {StatusTag} from './StatusTag';

interface FundsModalProps {
  open: boolean;
  role: 'CLIENT' | 'FREELANCER';
  state: ProtocolState;
  onAddFunds?: () => void;
  onClose: () => void;
}

export function FundsModal({open, role, state, onAddFunds, onClose}: FundsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const summary = useMemo(() => {
    let lockedUsd = 0;
    let settledUsd = 0;
    let settledNetUsd = 0;
    let disputedUsd = 0;
    const activeDeals: EscrowDeal[] = [];

    // Exclude sample/fake deals outside Admin Controls
    for (const id of state.dealOrder) {
      const d = state.deals[id];
      if (!d || d.isSample) continue;

      if (d.status === 'LOCKED' || d.status === 'WORK_VERIFIED_IN_VAULT') {
        lockedUsd += convertToUsd(d.lockedFundsSrc, d.currency);
        activeDeals.push(d);
      } else if (d.status === 'IN_DISPUTE') {
        disputedUsd += convertToUsd(d.lockedFundsSrc, d.currency);
        activeDeals.push(d);
      } else if (d.status === 'SETTLED') {
        const usd = convertToUsd(d.amount, d.currency);
        settledUsd += usd;
        settledNetUsd += round2(usd * (1 - PROTOCOL_FEE_RATE));
      }
    }

    const pendingFullUsd = activeDeals.reduce(
      (acc, d) =>
        d.status === 'LOCKED' || d.status === 'WORK_VERIFIED_IN_VAULT'
          ? acc + convertToUsd(d.amount, d.currency)
          : acc,
      0,
    );
    const pendingNetUsd = round2(pendingFullUsd * (1 - PROTOCOL_FEE_RATE));
    const pendingNetPkr = convertCurrency(pendingNetUsd, 'USD', 'PKR');
    const settledNetPkr = convertCurrency(settledNetUsd, 'USD', 'PKR');

    return {
      lockedUsd: round2(lockedUsd),
      settledUsd: round2(settledUsd),
      settledNetUsd: round2(settledNetUsd),
      disputedUsd: round2(disputedUsd),
      pendingNetUsd,
      pendingNetPkr,
      settledNetPkr,
      activeDeals,
    };
  }, [state.dealOrder, state.deals]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/85 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="funds-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-[#4AD258]/70 bg-[#070B07] p-6 shadow-[0_0_32px_-6px_rgba(74,210,88,0.4)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#18381B] pb-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-5 w-5 text-[#4AD258] shrink-0" aria-hidden="true" />
            <h3 id="funds-modal-title" className="text-base font-semibold text-[#4AD258]">
              {role === 'CLIENT' ? 'Client Funds Overview' : 'Freelancer Earnings & Active Escrows'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close funds overview"
            className="rounded p-1 text-[#7FB884] hover:text-[#4AD258]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Summary Balances */}
        {role === 'CLIENT' ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-[#4AD258]/60 bg-[#020502] p-4 kova-box-glow">
              <div className="text-xs text-[#7FB884]">Available Account</div>
              <div className="mt-1 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                {formatUsd(state.clientWalletUsd)}
              </div>
            </div>
            <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
              <div className="text-xs text-[#7FB884]">Locked in Escrow (20%)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-50 tabular-nums">
                {formatUsd(summary.lockedUsd)}
              </div>
            </div>
            <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
              <div className="text-xs text-[#7FB884]">Settled This Session</div>
              <div className="mt-1 font-mono text-lg font-semibold text-sky-400 tabular-nums">
                {formatUsd(summary.settledUsd)}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
              <div className="text-xs text-[#7FB884]">Cleared This Session (99%)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                {formatUsd(summary.settledNetUsd)}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#7FB884] tabular-nums">
                {formatCurrency(summary.settledNetPkr, 'PKR')}
              </div>
            </div>
            <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
              <div className="text-xs text-[#7FB884]">Active Contracts (Est. 99%)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-50 tabular-nums">
                {formatUsd(summary.pendingNetUsd)}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#7FB884] tabular-nums">
                {formatCurrency(summary.pendingNetPkr, 'PKR')}
              </div>
            </div>
            <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
              <div className="text-xs text-[#7FB884]">Frozen in Dispute</div>
              <div className="mt-1 font-mono text-lg font-semibold text-rose-400 tabular-nums">
                {formatUsd(summary.disputedUsd)}
              </div>
            </div>
          </div>
        )}

        {/* Active Deals Breakdown (Only live non-sample active deals) */}
        <div className="mt-5 max-h-64 overflow-y-auto rounded-md border border-[#18381B] bg-[#020502]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#18381B] text-[#7FB884]">
                <th className="px-3 py-2.5 font-medium">Deal</th>
                <th className="px-3 py-2.5 font-medium">
                  {role === 'CLIENT' ? 'Freelancer' : 'Client'}
                </th>
                <th className="px-3 py-2.5 text-right font-medium">Locked (20%)</th>
                <th className="px-3 py-2.5 text-right font-medium">Total Contract</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#112A13]">
              {summary.activeDeals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-[#7FB884]">
                    No active contracts yet.
                  </td>
                </tr>
              ) : (
                summary.activeDeals.map((d) => (
                  <tr key={d.dealId}>
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#4AD258]">{d.dealId}</td>
                    <td className="px-3 py-2.5 text-[#E4F7E5]">
                      {role === 'CLIENT' ? d.freelancer : d.client}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-emerald-400 tabular-nums">
                      {formatCurrency(d.lockedFundsSrc, d.currency)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-50 tabular-nums">
                      {formatCurrency(d.amount, d.currency)}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusTag status={d.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          {role === 'CLIENT' && onAddFunds && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddFunds();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#4AD258]/70 bg-[#020502] px-4 py-2 text-xs font-semibold text-[#4AD258] hover:bg-[#0D160D]"
            >
              <PlusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Add Funds</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_16px_-4px_rgba(74,210,88,0.5)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
