import {useEffect, useMemo, useState} from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Gavel,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  AuditEventType,
  convertToUsd,
  CurrencyCode,
  EscrowDeal,
  formatCurrency,
  formatUsd,
  FX_RATES_TO_PKR,
  generateAuditCsv,
  ProtocolState,
  SUPPORTED_CURRENCIES,
} from '../protocol/escrowEngine';
import {StatusTag} from './StatusTag';

interface ComplianceAuditTabProps {
  state: ProtocolState;
  focusedDisputeId?: string;
  onSweepDeadlines: (dayOffset: number) => void;
  onArbitrateDispute: (
    dealId: string,
    ruling: 'FREELANCER_WINS' | 'CLIENT_WINS',
    payoutCurrency: CurrencyCode,
  ) => void;
}

export function ComplianceAuditTab({
  state,
  focusedDisputeId,
  onSweepDeadlines,
  onArbitrateDispute,
}: ComplianceAuditTabProps) {
  const [simulatedDayOffset, setSimulatedDayOffset] = useState<number>(12);
  const [payoutCurrency, setPayoutCurrency] = useState<CurrencyCode>('PKR');
  const [auditSearch, setAuditSearch] = useState('');
  const [eventFilter, setEventFilter] = useState<'ALL' | AuditEventType>('ALL');
  const [dealFilter, setDealFilter] = useState<string>('ALL');

  const lockedDeals = useMemo(
    () =>
      state.dealOrder
        .map((id) => state.deals[id])
        .filter((d): d is EscrowDeal => Boolean(d && d.status === 'LOCKED')),
    [state.dealOrder, state.deals],
  );

  const disputedDeals = useMemo(
    () =>
      state.dealOrder
        .map((id) => state.deals[id])
        .filter((d): d is EscrowDeal => Boolean(d && d.status === 'IN_DISPUTE')),
    [state.dealOrder, state.deals],
  );

  const [selectedDisputeId, setSelectedDisputeId] = useState<string>(
    focusedDisputeId && state.deals[focusedDisputeId]?.status === 'IN_DISPUTE'
      ? focusedDisputeId
      : disputedDeals[0]?.dealId ?? '',
  );

  useEffect(() => {
    if (focusedDisputeId && state.deals[focusedDisputeId]?.status === 'IN_DISPUTE') {
      setSelectedDisputeId(focusedDisputeId);
      return;
    }
    if (!disputedDeals.some((d) => d.dealId === selectedDisputeId)) {
      setSelectedDisputeId(disputedDeals[0]?.dealId ?? '');
    }
  }, [disputedDeals, focusedDisputeId, selectedDisputeId, state.deals]);

  const activeDispute =
    disputedDeals.find((d) => d.dealId === selectedDisputeId) ?? disputedDeals[0];

  const breachedLockedCount = lockedDeals.filter(
    (d) => simulatedDayOffset > d.deadlineDays,
  ).length;

  const uniqueEventTypes = useMemo(() => {
    const set = new Set<AuditEventType>();
    for (const entry of state.auditLog) {
      set.add(entry.eventType);
    }
    return Array.from(set).sort();
  }, [state.auditLog]);

  const filteredAuditLog = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return state.auditLog.filter((entry) => {
      if (eventFilter !== 'ALL' && entry.eventType !== eventFilter) return false;
      if (dealFilter !== 'ALL' && entry.dealId !== dealFilter) return false;
      if (!q) return true;
      return (
        entry.dealId.toLowerCase().includes(q) ||
        entry.eventType.toLowerCase().includes(q) ||
        entry.message.toLowerCase().includes(q) ||
        entry.timestamp.toLowerCase().includes(q)
      );
    });
  }, [auditSearch, dealFilter, eventFilter, state.auditLog]);

  const handleDownloadCsv = () => {
    const csv = generateAuditCsv(filteredAuditLog);
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kova_compliance_audit_trail.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Automated Deadline Enforcement Module */}
        <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6 lg:col-span-5">
          <div className="border-b border-[#18381B] pb-4">
            <h2 className="text-base font-semibold text-[#4AD258]">
              Automated Deadline Enforcement
            </h2>
            <p className="mt-1 text-xs text-[#7FB884]">
              Simulate elapsed contract days. Any LOCKED deal past its deadline triggers an automatic 0.00% fee refund.
            </p>
          </div>

          <div className="mt-5 space-y-4">
            <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="compliance-day-offset"
                  className="flex items-center gap-2 text-xs font-medium text-[#E4F7E5]"
                >
                  <Clock className="h-3.5 w-3.5 text-[#4AD258]" aria-hidden="true" />
                  <span>Simulated Current Day Offset</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={simulatedDayOffset}
                  onChange={(e) =>
                    setSimulatedDayOffset(Math.max(0, Math.min(30, Number(e.target.value) || 0)))
                  }
                  aria-label="Simulated current day offset numeric input"
                  className="w-16 rounded border border-[#18381B] bg-[#070B07] px-2 py-1 text-right font-mono text-xs text-slate-50 tabular-nums focus:border-[#4AD258] focus:outline-none"
                />
              </div>
              <input
                id="compliance-day-offset"
                type="range"
                min={0}
                max={30}
                value={simulatedDayOffset}
                onChange={(e) => setSimulatedDayOffset(Number(e.target.value))}
                className="mt-3 w-full accent-[#4AD258]"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-[#7FB884]">
                <span>Day 0 (Creation)</span>
                <span className="font-mono text-slate-100 tabular-nums">
                  {breachedLockedCount} LOCKED deal{breachedLockedCount === 1 ? '' : 's'} breached at Day {simulatedDayOffset}
                </span>
              </div>
            </div>

            {lockedDeals.length === 0 ? (
              <div className="rounded-md border border-[#18381B] bg-[#020502] p-4 text-xs text-[#7FB884]">
                No deals are currently in LOCKED status.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border border-[#18381B] bg-[#020502]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#18381B] text-[#7FB884]">
                      <th className="px-3 py-2 font-medium">Deal</th>
                      <th className="px-3 py-2 text-right font-medium">Mandate</th>
                      <th className="px-3 py-2 font-medium">Deadline Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#112A13]">
                    {lockedDeals.map((d) => {
                      const breached = simulatedDayOffset > d.deadlineDays;
                      return (
                        <tr key={d.dealId}>
                          <td className="px-3 py-2.5 font-mono font-semibold text-[#4AD258]">
                            {d.dealId}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                            {d.deadlineDays}d
                          </td>
                          <td className="px-3 py-2.5">
                            {breached ? (
                              <span className="font-mono text-[11px] font-medium text-rose-300">
                                BREACHED (Day {simulatedDayOffset} &gt; {d.deadlineDays}d)
                              </span>
                            ) : (
                              <span className="font-mono text-[11px] text-emerald-300">
                                NOMINAL ({d.deadlineDays - simulatedDayOffset}d left)
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <button
              type="button"
              onClick={() => onSweepDeadlines(simulatedDayOffset)}
              disabled={lockedDeals.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#4AD258] px-4 py-2.5 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_18px_-4px_rgba(74,210,88,0.5)] disabled:cursor-not-allowed disabled:bg-[#020502] disabled:text-[#518456] disabled:shadow-none whitespace-nowrap"
            >
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Run Deadline Expiry Sweep (Day {simulatedDayOffset})</span>
            </button>
          </div>
        </section>

        {/* Compliance Officer Dispute Arbitration Panel */}
        <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6 lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-[#18381B] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#4AD258]">
                Bank Compliance Arbitration Panel
              </h2>
              <p className="mt-1 text-xs text-[#7FB884]">
                Adjudicate frozen IN_DISPUTE contracts by releasing settlement or refunding client and purging vault URLs.
              </p>
            </div>
            {disputedDeals.length > 0 && (
              <div className="sm:w-52">
                <label htmlFor="arbitrate-select" className="sr-only">
                  Select Disputed Deal
                </label>
                <select
                  id="arbitrate-select"
                  value={activeDispute?.dealId ?? ''}
                  onChange={(e) => setSelectedDisputeId(e.target.value)}
                  className="w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
                >
                  {disputedDeals.map((d) => (
                    <option key={d.dealId} value={d.dealId}>
                      {d.dealId} — {formatCurrency(d.amount, d.currency)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!activeDispute ? (
            <div className="mt-6 rounded-md border border-[#18381B] bg-[#020502] p-8 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-[#4AD258]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[#E4F7E5]">
                Dispute Arbitration Queue Clear
              </p>
              <p className="mt-1 text-xs text-[#7FB884]">
                There are currently no contracts in IN_DISPUTE status requiring officer adjudication.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-[#18381B] bg-[#020502] p-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-sm font-semibold text-[#4AD258]">
                    <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                    <span>{activeDispute.dealId}</span>
                  </div>
                  <div className="mt-1 text-xs text-[#9EE4A3]">
                    Client: <span className="font-medium text-[#E4F7E5]">{activeDispute.client}</span>{' '}
                    <span className="text-[#4AD258]" aria-hidden="true">
                      /
                    </span>{' '}
                    Freelancer:{' '}
                    <span className="font-medium text-[#E4F7E5]">{activeDispute.freelancer}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-base font-semibold text-slate-50 tabular-nums">
                    {formatCurrency(activeDispute.amount, activeDispute.currency)}
                  </div>
                  <div className="font-mono text-xs text-sky-400 tabular-nums">
                    {formatUsd(convertToUsd(activeDispute.amount, activeDispute.currency))} USD
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-md border border-[#18381B] bg-[#020502] p-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs font-medium text-[#7FB884]">Filed Dispute Reason</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#E4F7E5]">
                    {activeDispute.disputeReason}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#7FB884]">Evidence &amp; Vault Hash</div>
                  <a
                    href={activeDispute.previewUrl ?? '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex max-w-full items-center gap-1 font-mono text-xs text-[#4AD258] hover:underline"
                  >
                    <span className="truncate">{activeDispute.previewUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                  <div className="mt-1.5 truncate font-mono text-[11px] text-[#7FB884]">
                    SHA-256: {activeDispute.sha256Fingerprint}
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <label
                      htmlFor="arbitration-payout-currency"
                      className="block text-xs font-medium text-[#9EE4A3]"
                    >
                      Settlement Currency (If Ruling: FREELANCER_WINS)
                    </label>
                    <select
                      id="arbitration-payout-currency"
                      value={payoutCurrency}
                      onChange={(e) => setPayoutCurrency(e.target.value as CurrencyCode)}
                      className="mt-1.5 rounded-md border border-[#18381B] bg-[#070B07] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
                    >
                      {SUPPORTED_CURRENCIES.map((code) => (
                        <option key={code} value={code}>
                          {code} (FX {FX_RATES_TO_PKR[code].toFixed(2)} PKR)
                        </option>
                      ))}
                    </select>
                  </div>
                  <StatusTag status={activeDispute.status} />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#18381B] pt-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      onArbitrateDispute(activeDispute.dealId, 'FREELANCER_WINS', payoutCurrency)
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#4AD258] px-4 py-2.5 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_18px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
                  >
                    <Gavel className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Rule: FREELANCER_WINS (Settle)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onArbitrateDispute(activeDispute.dealId, 'CLIENT_WINS', payoutCurrency)
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-[#18381B] bg-[#000000] px-4 py-2.5 text-xs font-medium text-rose-300 transition-colors hover:border-rose-700 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Rule: CLIENT_WINS (Refund &amp; Purge)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Compliance Audit Trail Table */}
      <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
        <div className="flex flex-col gap-4 border-b border-[#18381B] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#4AD258]">
              Immutable Compliance Audit Trail
            </h2>
            <p className="mt-1 text-xs text-[#7FB884]">
              Complete timestamped ledger of escrow locks, SHA-256 vault events, IP-Shield redactions, and rulings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#518456]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter audit log..."
                className="rounded-md border border-[#18381B] bg-[#020502] py-2 pr-3 pl-8 text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
              />
            </div>

            <select
              value={dealFilter}
              onChange={(e) => setDealFilter(e.target.value)}
              aria-label="Filter by Transaction ID"
              className="rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
            >
              <option value="ALL">All Deals</option>
              {state.dealOrder.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>

            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value as 'ALL' | AuditEventType)}
              aria-label="Filter by Event Type"
              className="rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
            >
              <option value="ALL">All Event Types</option>
              {uniqueEventTypes.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 rounded-md border border-[#1E4722] bg-[#020502] px-3.5 py-2 text-xs font-medium text-[#9EE4A3] transition-colors hover:border-[#4AD258] hover:text-[#4AD258] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[#4AD258] shrink-0" aria-hidden="true" />
              <span>Download Audit Trail CSV</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#18381B] text-[#7FB884]">
                <th className="py-2.5 pr-4 font-medium">Timestamp</th>
                <th className="py-2.5 pr-4 font-medium">Transaction ID</th>
                <th className="py-2.5 pr-4 font-medium">Event Type</th>
                <th className="py-2.5 font-medium">Compliance Log Entry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#112A13]">
              {filteredAuditLog.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[#7FB884]">
                    No audit entries match the current filters.
                  </td>
                </tr>
              ) : (
                filteredAuditLog.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#0A130A]">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-[#7FB884] whitespace-nowrap tabular-nums">
                      {entry.timestamp}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-[#4AD258] whitespace-nowrap">
                      {entry.dealId}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] font-medium text-[#E4F7E5] whitespace-nowrap">
                      {entry.eventType}
                    </td>
                    <td className="py-2.5 text-[#C8ECC9]">{entry.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
