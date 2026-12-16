import {FormEvent, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Lock,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  convertCurrency,
  convertToUsd,
  CurrencyCode,
  EscrowDeal,
  formatCurrency,
  formatUsd,
  MessageSenderRole,
  PROTOCOL_FEE_RATE,
  ProtocolState,
  round2,
  suggestNextDealId,
  SUPPORTED_CURRENCIES,
} from '../protocol/escrowEngine';
import {DealMessagingPanel} from './DealMessagingPanel';
import {StatusTag} from './StatusTag';

export type ClientStep = 1 | 2 | 3;
type LedgerFilter = 'ALL' | 'LOCKED' | 'IN_VAULT' | 'DISPUTED';

interface ClientPortalTabProps {
  state: ProtocolState;
  selectedDealId: string;
  onSelectDeal: (dealId: string) => void;
  onCreateDeal: (params: {
    dealId: string;
    client: string;
    freelancer: string;
    amount: number;
    currency: CurrencyCode;
    deadlineDays: number;
  }) => boolean;
  onApproveSettle: (dealId: string, payoutCurrency: CurrencyCode) => void;
  onCancelDeal: (dealId: string) => void;
  onRaiseDispute: (dealId: string, reason: string) => void;
  onSendMessage: (params: {
    dealId: string;
    senderRole: MessageSenderRole;
    rawBody: string;
    attachPreview?: boolean;
  }) => void;
  onSendPreEscrowMessage: (params: {
    senderRole: MessageSenderRole;
    rawBody: string;
    clientName?: string;
    freelancerName?: string;
  }) => void;
  onUpdatePreEscrowParties: (client: string, freelancer: string) => void;
  onNavigateToCompliance: (dealId: string) => void;
  step?: ClientStep;
  onStepChange?: (step: ClientStep) => void;
  onPromptAddEscrow?: () => void;
  onOpenAddFunds?: () => void;
}

export function ClientPortalTab({
  state,
  selectedDealId,
  onSelectDeal,
  onCreateDeal,
  onApproveSettle,
  onCancelDeal,
  onRaiseDispute,
  onSendMessage,
  onSendPreEscrowMessage,
  onUpdatePreEscrowParties,
  onNavigateToCompliance,
  step: controlledStep,
  onStepChange,
  onPromptAddEscrow,
  onOpenAddFunds,
}: ClientPortalTabProps) {
  const [internalStep, setInternalStep] = useState<ClientStep>(1);
  const step = controlledStep ?? internalStep;
  const setStep = (next: ClientStep) => {
    setInternalStep(next);
    onStepChange?.(next);
  };
  const [chatTarget, setChatTarget] = useState<'PRE_ESCROW' | string>('PRE_ESCROW');

  const [dealIdInput, setDealIdInput] = useState('');
  const [clientName, setClientName] = useState('');
  const [freelancerName, setFreelancerName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('EUR');
  const [deadlineDaysInput, setDeadlineDaysInput] = useState('');

  const [payoutCurrency, setPayoutCurrency] = useState<CurrencyCode>('PKR');
  const [disputeReason, setDisputeReason] = useState('');
  const [copiedHash, setCopiedHash] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('ALL');

  const suggestedId = useMemo(() => suggestNextDealId(state), [state]);

  // Only show live user-created (non-sample) deals outside Admin Controls
  const userDeals = useMemo(
    () =>
      state.dealOrder
        .map((id) => state.deals[id])
        .filter((d): d is EscrowDeal => Boolean(d && !d.isSample)),
    [state.dealOrder, state.deals],
  );

  // Active (non-past) deals for Client list & selectors
  const activeUserDeals = useMemo(
    () =>
      userDeals.filter(
        (d) =>
          d.status === 'LOCKED' ||
          d.status === 'WORK_VERIFIED_IN_VAULT' ||
          d.status === 'IN_DISPUTE',
      ),
    [userDeals],
  );

  const selectedDealCandidate = selectedDealId ? state.deals[selectedDealId] : undefined;
  const activeDeal: EscrowDeal | undefined =
    selectedDealCandidate && !selectedDealCandidate.isSample
      ? selectedDealCandidate
      : activeUserDeals[0];

  const chatDealCandidate = chatTarget === 'PRE_ESCROW' ? null : state.deals[chatTarget] ?? null;
  const chatDeal: EscrowDeal | null =
    chatDealCandidate && !chatDealCandidate.isSample ? chatDealCandidate : null;

  const parsedAmount = Number(amountInput);
  const validTotalSrc = Number.isFinite(parsedAmount) && parsedAmount > 0 ? round2(parsedAmount) : 0;
  const previewDeposit20Src = round2(validTotalSrc * 0.2);
  const remaining80Src = round2(validTotalSrc - previewDeposit20Src);
  const previewDeposit20Usd =
    previewDeposit20Src > 0 ? convertToUsd(previewDeposit20Src, currency) : 0;

  const filteredDeals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activeUserDeals.filter((d) => {
      if (ledgerFilter === 'LOCKED' && d.status !== 'LOCKED') return false;
      if (ledgerFilter === 'IN_VAULT' && d.status !== 'WORK_VERIFIED_IN_VAULT') return false;
      if (ledgerFilter === 'DISPUTED' && d.status !== 'IN_DISPUTE') return false;
      if (!query) return true;
      return (
        d.dealId.toLowerCase().includes(query) ||
        d.client.toLowerCase().includes(query) ||
        d.freelancer.toLowerCase().includes(query) ||
        d.status.toLowerCase().includes(query)
      );
    });
  }, [activeUserDeals, ledgerFilter, searchQuery]);

  const handleProceedToLock = () => {
    if (state.preEscrowScope.client.trim()) {
      setClientName(state.preEscrowScope.client);
    }
    if (state.preEscrowScope.freelancer.trim()) {
      setFreelancerName(state.preEscrowScope.freelancer);
    }
    setStep(2);
    onPromptAddEscrow?.();
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const resolvedDealId = dealIdInput.trim() || suggestedId;
    const ok = onCreateDeal({
      dealId: resolvedDealId,
      client: clientName,
      freelancer: freelancerName,
      amount: Number(amountInput),
      currency,
      deadlineDays: Number(deadlineDaysInput),
    });
    if (ok) {
      setDealIdInput('');
      setClientName('');
      setFreelancerName('');
      setAmountInput('');
      setDeadlineDaysInput('');
      setDisputeReason('');
      setStep(3);
    }
  };

  const handleCopyHash = (hash: string) => {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
  };

  const settlementPreview = useMemo(() => {
    if (!activeDeal) return null;
    const feeSrc = round2(activeDeal.amount * PROTOCOL_FEE_RATE);
    const netSrc = round2(activeDeal.amount - feeSrc);
    const feeUsd = convertToUsd(feeSrc, activeDeal.currency);
    const payout = convertCurrency(netSrc, activeDeal.currency, payoutCurrency);
    const remainingSrc = Math.max(0, round2(activeDeal.amount - activeDeal.lockedFundsSrc));
    return {feeSrc, netSrc, feeUsd, payout, remainingSrc};
  }, [activeDeal, payoutCurrency]);

  const steps: {num: ClientStep; title: string; subtitle: string}[] = [
    {num: 1, title: '1. Talk First', subtitle: 'Agree on scope'},
    {num: 2, title: '2. Lock 20% Escrow', subtitle: 'Before preview'},
    {num: 3, title: '3. Check & Pay 80%', subtitle: 'Preview & release'},
  ];

  return (
    <div className="space-y-5">
      {/* Interactive 3-Step Client Stepper */}
      <nav aria-label="Client Steps" className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {steps.map((s) => {
          const isActive = step === s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                isActive
                  ? 'border-[#4AD258]/80 bg-[#070B07] kova-box-glow'
                  : 'border-[#18381B] bg-[#020502] hover:border-[#4AD258]/60'
              }`}
            >
              <div>
                <div
                  className={`text-xs font-semibold ${
                    isActive ? 'text-[#4AD258]' : 'text-[#C8ECC9]'
                  }`}
                >
                  {s.title}
                </div>
                <div className="mt-0.5 text-xs text-[#7FB884]">{s.subtitle}</div>
              </div>
              <span
                className={`font-mono text-xs font-semibold ${
                  isActive ? 'text-[#4AD258]' : 'text-[#518456]'
                }`}
              >
                0{s.num}
              </span>
            </button>
          );
        })}
      </nav>

      {/* STEP 1: TALK FIRST */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-[#18381B] bg-[#070B07] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm font-semibold text-[#4AD258]">
              Chat with your freelancer first
            </div>
            <div className="sm:w-64">
              <label htmlFor="client-chat-target" className="sr-only">
                Select Chat
              </label>
              <select
                id="client-chat-target"
                value={chatTarget}
                onChange={(e) => setChatTarget(e.target.value)}
                className="w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
              >
                <option value="PRE_ESCROW">New Scope Chat (Pre-Escrow)</option>
                {activeUserDeals.map((d) => (
                  <option key={d.dealId} value={d.dealId}>
                    {d.dealId} — {d.freelancer}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DealMessagingPanel
            deal={chatDeal}
            preEscrowScope={state.preEscrowScope}
            defaultRole="CLIENT"
            lockSenderRole={true}
            onSendMessage={onSendMessage}
            onSendPreEscrowMessage={onSendPreEscrowMessage}
            onUpdatePreEscrowParties={onUpdatePreEscrowParties}
          />

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 rounded-md border border-[#1E4722] bg-[#070B07] px-4 py-2 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258] hover:text-[#4AD258] whitespace-nowrap"
            >
              <span>View Active Deals</span>
            </button>
            <button
              type="button"
              onClick={handleProceedToLock}
              className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_18px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
            >
              <span>Next: Lock 20% Escrow</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: LOCK 20% ESCROW DEPOSIT */}
      {step === 2 && (
        <div className="mx-auto max-w-xl">
          <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#18381B] pb-3.5">
              <h2 className="text-base font-semibold text-[#4AD258]">
                Lock 20% Escrow Before Preview
              </h2>
              <div className="flex items-center gap-2.5 text-xs">
                <span className="text-[#7FB884]">
                  Balance:{' '}
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {formatUsd(state.clientWalletUsd)}
                  </span>
                </span>
                {onOpenAddFunds && (
                  <button
                    type="button"
                    onClick={onOpenAddFunds}
                    className="inline-flex items-center gap-1 rounded border border-[#4AD258]/60 bg-[#020502] px-2.5 py-1 text-[11px] font-semibold text-[#4AD258] hover:bg-[#0D160D]"
                  >
                    <PlusCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Add Funds</span>
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-deal-id" className="block text-xs font-medium text-[#9EE4A3]">
                    Deal ID (optional)
                  </label>
                  <input
                    id="new-deal-id"
                    type="text"
                    value={dealIdInput}
                    onChange={(e) => setDealIdInput(e.target.value)}
                    placeholder={`Auto: ${suggestedId}`}
                    className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-sm text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-deadline-days"
                    className="block text-xs font-medium text-[#9EE4A3]"
                  >
                    Deadline (Days)
                  </label>
                  <input
                    id="new-deadline-days"
                    type="number"
                    min={1}
                    max={365}
                    value={deadlineDaysInput}
                    onChange={(e) => setDeadlineDaysInput(e.target.value)}
                    placeholder="e.g. 10"
                    className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-sm text-[#E4F7E5] placeholder:text-[#518456] tabular-nums focus:border-[#4AD258] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-client-name"
                    className="block text-xs font-medium text-[#9EE4A3]"
                  >
                    Your Name (Client)
                  </label>
                  <input
                    id="new-client-name"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Enter client name"
                    className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 text-sm text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-freelancer-name"
                    className="block text-xs font-medium text-[#9EE4A3]"
                  >
                    Freelancer Name
                  </label>
                  <input
                    id="new-freelancer-name"
                    type="text"
                    value={freelancerName}
                    onChange={(e) => setFreelancerName(e.target.value)}
                    placeholder="Enter freelancer name"
                    className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 text-sm text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-amount" className="block text-xs font-medium text-[#9EE4A3]">
                    Total Contract Amount
                  </label>
                  <input
                    id="new-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="e.g. 2500"
                    className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-sm text-[#E4F7E5] placeholder:text-[#518456] tabular-nums focus:border-[#4AD258] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="new-currency" className="block text-xs font-medium text-[#9EE4A3]">
                    Currency
                  </label>
                  <select
                    id="new-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-sm text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
                  >
                    {SUPPORTED_CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 rounded-md border border-[#18381B] bg-[#020502] px-4 py-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#7FB884]">20% Locked Now (Before Preview)</span>
                  <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                    {formatCurrency(previewDeposit20Src, currency)} ({formatUsd(previewDeposit20Usd)})
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#112A13] pt-2">
                  <span className="text-[#7FB884]">80% Due After Preview Approval</span>
                  <span className="font-mono font-semibold text-sky-400 tabular-nums">
                    {formatCurrency(remaining80Src, currency)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-md border border-[#1E4722] bg-[#020502] px-4 py-2 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258] whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Back</span>
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-5 py-2.5 text-sm font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_20px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
                >
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Lock 20% &amp; Start Escrow</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* STEP 3: PREVIEW, PAY REMAINING 80% & ACTIVE DEALS */}
      {step === 3 && (
        <div className="space-y-5">
          <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
            <div className="flex flex-col gap-3 border-b border-[#18381B] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-[#4AD258]">Selected Deal</h2>
              {activeUserDeals.length > 0 && (
                <div className="sm:w-56">
                  <label htmlFor="inspect-deal-select" className="sr-only">
                    Select Deal
                  </label>
                  <select
                    id="inspect-deal-select"
                    value={activeDeal?.dealId ?? ''}
                    onChange={(e) => onSelectDeal(e.target.value)}
                    className="w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
                  >
                    {activeUserDeals.map((d) => (
                      <option key={d.dealId} value={d.dealId}>
                        {d.dealId} — {d.status}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {!activeDeal ? (
              <div className="mt-5 rounded-md border border-[#18381B] bg-[#020502] p-6 text-center">
                <p className="text-sm font-medium text-[#E4F7E5]">No Active Contracts Yet</p>
                <p className="mt-1 text-xs text-[#7FB884]">
                  Chat first or lock a 20% escrow deposit to start a new deal.
                </p>
                <button
                  type="button"
                  onClick={handleProceedToLock}
                  className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_16px_-4px_rgba(74,210,88,0.5)]"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Add Escrow (20% Deposit)</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#18381B] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#7FB884]">
                      <span className="font-mono text-sm font-semibold text-[#4AD258]">
                        {activeDeal.dealId}
                      </span>
                      <span aria-hidden="true">/</span>
                      <span>{activeDeal.client}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#4AD258]" aria-hidden="true" />
                      <span className="text-[#E4F7E5]">{activeDeal.freelancer}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                      <span className="font-mono text-xl font-semibold text-slate-50 tabular-nums">
                        {formatCurrency(activeDeal.amount, activeDeal.currency)}
                      </span>
                      <span className="font-mono text-xs text-emerald-400 tabular-nums">
                        ({formatCurrency(activeDeal.lockedFundsSrc, activeDeal.currency)} Locked)
                      </span>
                      <span className="font-mono text-xs text-sky-400 tabular-nums">
                        ({formatUsd(convertToUsd(activeDeal.amount, activeDeal.currency))} Total)
                      </span>
                    </div>
                  </div>
                  <StatusTag status={activeDeal.status} />
                </div>

                {activeDeal.status === 'LOCKED' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#18381B] bg-[#020502] p-4">
                    <span className="text-xs text-[#C8ECC9]">
                      20% ({formatCurrency(activeDeal.lockedFundsSrc, activeDeal.currency)}) locked. Waiting for freelancer to upload watermarked preview.
                    </span>
                    <button
                      type="button"
                      onClick={() => onCancelDeal(activeDeal.dealId)}
                      className="rounded-md border border-[#1E4722] bg-[#070B07] px-4 py-2 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258] whitespace-nowrap"
                    >
                      Cancel &amp; Refund 20% (0% Fee)
                    </button>
                  </div>
                )}

                {activeDeal.status === 'WORK_VERIFIED_IN_VAULT' && settlementPreview && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-md border border-[#18381B] bg-[#020502] p-4">
                        <div className="text-xs text-[#7FB884]">Watermarked Preview Link</div>
                        <a
                          href={activeDeal.previewUrl ?? '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex max-w-full items-center gap-1.5 font-mono text-xs text-[#4AD258] hover:underline"
                        >
                          <span className="truncate">{activeDeal.previewUrl}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                        <div className="mt-2.5 flex items-center gap-2 font-mono text-[11px] text-[#7FB884]">
                          <span className="truncate">
                            SHA-256: {activeDeal.sha256Fingerprint}
                          </span>
                          {activeDeal.sha256Fingerprint && (
                            <button
                              type="button"
                              onClick={() => handleCopyHash(activeDeal.sha256Fingerprint!)}
                              aria-label="Copy SHA-256"
                              className="shrink-0 hover:text-[#4AD258]"
                            >
                              {copiedHash ? (
                                <Check className="h-3.5 w-3.5 text-[#4AD258]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="rounded-md border border-[#4AD258]/60 bg-[#020502] p-4 kova-box-glow">
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Final File Locked Until Remaining 80% Paid</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-[#7FB884]">Remaining 80% Due</span>
                          <span className="font-mono font-semibold text-slate-50 tabular-nums">
                            {formatCurrency(settlementPreview.remainingSrc, activeDeal.currency)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-[#7FB884]">Payout Currency</span>
                          <select
                            value={payoutCurrency}
                            onChange={(e) => setPayoutCurrency(e.target.value as CurrencyCode)}
                            className="rounded border border-[#18381B] bg-[#070B07] px-2 py-1 font-mono text-xs text-[#E4F7E5]"
                          >
                            {SUPPORTED_CURRENCIES.map((code) => (
                              <option key={code} value={code}>
                                {code}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-[#7FB884]">Freelancer Receives (99%)</span>
                          <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                            {formatCurrency(settlementPreview.payout, payoutCurrency)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onApproveSettle(activeDeal.dealId, payoutCurrency)}
                        className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_18px_-4px_rgba(74,210,88,0.55)] whitespace-nowrap"
                      >
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Pay Remaining 80% &amp; Unlock Final File</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCancelDeal(activeDeal.dealId)}
                        className="inline-flex items-center gap-2 rounded-md border border-[#18381B] bg-[#020502] px-4 py-2 text-xs font-medium text-amber-200 hover:border-[#4AD258] whitespace-nowrap"
                      >
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Try Cancel</span>
                      </button>
                    </div>

                    <div className="flex flex-col gap-2 rounded-md border border-[#18381B] bg-[#020502] p-3.5 sm:flex-row">
                      <input
                        type="text"
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                        placeholder="Issue with preview? Enter reason to open dispute..."
                        className="flex-1 rounded border border-[#18381B] bg-[#070B07] px-3 py-2 text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onRaiseDispute(activeDeal.dealId, disputeReason);
                          if (disputeReason.trim()) setDisputeReason('');
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-md border border-[#18381B] bg-[#000000] px-4 py-2 text-xs font-medium text-rose-300 hover:border-rose-700 whitespace-nowrap"
                      >
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Open Dispute</span>
                      </button>
                    </div>
                  </div>
                )}

                {activeDeal.status === 'SETTLED' && (
                  <div className="rounded-md border border-[#4AD258]/70 bg-[#020502] p-4 text-xs kova-box-glow">
                    <div className="flex items-center gap-2 font-semibold text-emerald-300">
                      <Unlock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Settled &amp; Unlocked</span>
                    </div>
                    <a
                      href={activeDeal.vaultedDeliverableUrl ?? '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex max-w-full items-center gap-1.5 font-mono text-[#4AD258] hover:underline"
                    >
                      <span className="truncate">{activeDeal.vaultedDeliverableUrl}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                )}

                {activeDeal.status === 'IN_DISPUTE' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#18381B] bg-[#020502] p-4 text-xs">
                    <span className="text-rose-300">
                      Frozen in Dispute: {activeDeal.disputeReason}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateToCompliance(activeDeal.dealId)}
                      className="rounded-md border border-[#1E4722] bg-[#070B07] px-3.5 py-2 font-medium text-[#9EE4A3] hover:border-[#4AD258] whitespace-nowrap"
                    >
                      Review in Admin Controls
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Active Deals Ledger (Non-Admin: hides past & sample deals) */}
          <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
            <div className="flex flex-col gap-3 border-b border-[#18381B] pb-4 lg:flex-row lg:items-center lg:justify-between">
              <h2 className="text-base font-semibold text-[#4AD258]">Active Deals</h2>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#518456]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search active deals..."
                    className="w-full rounded-md border border-[#18381B] bg-[#020502] py-2 pr-3 pl-8 text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none sm:w-48"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#18381B] bg-[#020502] p-1">
                  {(
                    [
                      ['ALL', 'All Active'],
                      ['LOCKED', '20% Locked'],
                      ['IN_VAULT', 'In Vault'],
                      ['DISPUTED', 'Disputed'],
                    ] as [LedgerFilter, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setLedgerFilter(key)}
                      className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                        ledgerFilter === key
                          ? 'bg-[#4AD258] text-[#000000] font-semibold'
                          : 'text-[#7FB884] hover:text-[#4AD258]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#18381B] text-[#7FB884]">
                    <th className="py-2.5 pr-4 font-medium">Deal</th>
                    <th className="py-2.5 pr-4 font-medium">Client</th>
                    <th className="py-2.5 pr-4 font-medium">Freelancer</th>
                    <th className="py-2.5 pr-4 text-right font-medium">Locked (20%)</th>
                    <th className="py-2.5 pr-4 text-right font-medium">Total Contract</th>
                    <th className="py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#112A13]">
                  {filteredDeals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#7FB884]">
                        No active contracts yet. Create a new escrow in Step 2.
                      </td>
                    </tr>
                  ) : (
                    filteredDeals.map((d) => {
                      const isSelected = activeDeal?.dealId === d.dealId;
                      return (
                        <tr
                          key={d.dealId}
                          onClick={() => onSelectDeal(d.dealId)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#0C170D]' : 'hover:bg-[#0A130A]'
                          }`}
                        >
                          <td className="py-3 pr-4 font-mono font-semibold text-[#4AD258]">
                            {d.dealId}
                          </td>
                          <td className="py-3 pr-4 text-[#E4F7E5]">{d.client}</td>
                          <td className="py-3 pr-4 text-[#C8ECC9]">{d.freelancer}</td>
                          <td className="py-3 pr-4 text-right font-mono text-emerald-400 tabular-nums">
                            {formatCurrency(d.lockedFundsSrc, d.currency)}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-slate-50 tabular-nums">
                            {formatCurrency(d.amount, d.currency)}
                          </td>
                          <td className="py-3">
                            <StatusTag status={d.status} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {activeDeal && (
            <DealMessagingPanel
              deal={activeDeal}
              defaultRole="CLIENT"
              lockSenderRole={true}
              onSendMessage={onSendMessage}
            />
          )}
        </div>
      )}
    </div>
  );
}
