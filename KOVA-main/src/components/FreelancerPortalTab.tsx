import {FormEvent, useEffect, useMemo, useState} from 'react';
import {ArrowLeft, ArrowRight, CheckCircle2, Clock, ShieldCheck, Upload} from 'lucide-react';
import {
  convertCurrency,
  convertToUsd,
  EscrowDeal,
  formatCurrency,
  formatUsd,
  MessageSenderRole,
  PROTOCOL_FEE_RATE,
  ProtocolState,
  round2,
} from '../protocol/escrowEngine';
import {sha256Hex} from '../protocol/sha256';
import {DealMessagingPanel} from './DealMessagingPanel';
import {StatusTag} from './StatusTag';

export type FreelancerStep = 1 | 2 | 3;

interface FreelancerPortalTabProps {
  state: ProtocolState;
  selectedDealId: string;
  onSelectDeal: (dealId: string) => void;
  onAcceptEscrow: (dealId: string) => void;
  onSubmitDeliverable: (params: {
    dealId: string;
    previewUrl: string;
    finalDeliverableUrl: string;
    currentDayOffset: number;
  }) => void;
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
  step?: FreelancerStep;
  onStepChange?: (step: FreelancerStep) => void;
}

export function FreelancerPortalTab({
  state,
  selectedDealId,
  onSelectDeal,
  onAcceptEscrow,
  onSubmitDeliverable,
  onSendMessage,
  onSendPreEscrowMessage,
  onUpdatePreEscrowParties,
  step: controlledStep,
  onStepChange,
}: FreelancerPortalTabProps) {
  const [internalStep, setInternalStep] = useState<FreelancerStep>(1);
  const step = controlledStep ?? internalStep;
  const setStep = (next: FreelancerStep) => {
    setInternalStep(next);
    onStepChange?.(next);
  };

  const [chatTarget, setChatTarget] = useState<'PRE_ESCROW' | string>('PRE_ESCROW');

  // Exclude all sample/fake deals outside Admin Controls
  const activeUserDeals = useMemo(
    () =>
      state.dealOrder
        .map((id) => state.deals[id])
        .filter(
          (d): d is EscrowDeal =>
            Boolean(
              d &&
                !d.isSample &&
                (d.status === 'LOCKED' ||
                  d.status === 'WORK_VERIFIED_IN_VAULT' ||
                  d.status === 'IN_DISPUTE'),
            ),
        ),
    [state.dealOrder, state.deals],
  );

  const lockedDeals = useMemo(
    () => activeUserDeals.filter((d) => d.status === 'LOCKED'),
    [activeUserDeals],
  );

  const [selectedLockedDealId, setSelectedLockedDealId] = useState<string>(
    lockedDeals[0]?.dealId ?? '',
  );
  const [previewUrl, setPreviewUrl] = useState('');
  const [finalDeliverableUrl, setFinalDeliverableUrl] = useState('');
  const [dayOffset, setDayOffset] = useState<number>(4);

  useEffect(() => {
    if (selectedDealId && lockedDeals.some((d) => d.dealId === selectedDealId)) {
      if (selectedLockedDealId !== selectedDealId) {
        setSelectedLockedDealId(selectedDealId);
      }
      return;
    }
    if (!lockedDeals.some((d) => d.dealId === selectedLockedDealId)) {
      const next = lockedDeals[0]?.dealId ?? '';
      setSelectedLockedDealId(next);
    }
  }, [lockedDeals, selectedDealId, selectedLockedDealId]);

  useEffect(() => {
    if (selectedDealId && activeUserDeals.some((d) => d.dealId === selectedDealId) && chatTarget !== 'PRE_ESCROW') {
      setChatTarget(selectedDealId);
    }
  }, [activeUserDeals, chatTarget, selectedDealId]);

  const activeDeal =
    lockedDeals.find((d) => d.dealId === selectedLockedDealId) ?? lockedDeals[0];
  const chatDealCandidate = chatTarget === 'PRE_ESCROW' ? null : state.deals[chatTarget] ?? null;
  const chatDeal: EscrowDeal | null =
    chatDealCandidate && !chatDealCandidate.isSample ? chatDealCandidate : null;

  const liveSha256 = useMemo(() => {
    if (!finalDeliverableUrl.trim()) return '';
    return sha256Hex(finalDeliverableUrl.trim());
  }, [finalDeliverableUrl]);

  const isOverdue = activeDeal ? dayOffset > activeDeal.deadlineDays : false;

  const handleDealChange = (dealId: string) => {
    setSelectedLockedDealId(dealId);
    onSelectDeal(dealId);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeDeal) return;
    onSubmitDeliverable({
      dealId: activeDeal.dealId,
      previewUrl,
      finalDeliverableUrl,
      currentDayOffset: dayOffset,
    });
    setPreviewUrl('');
    setFinalDeliverableUrl('');
    setStep(3);
  };

  // Only show active (non-past, non-sample) contracts in Freelancer Step 3
  const freelancerActiveVaultDeals = useMemo(
    () => activeUserDeals.filter((d) => d.status !== 'LOCKED'),
    [activeUserDeals],
  );

  const steps: {num: FreelancerStep; title: string; subtitle: string}[] = [
    {num: 1, title: '1. Talk First', subtitle: 'IP-protected chat'},
    {num: 2, title: '2. Accept & Vault', subtitle: 'Accept 20% lock & upload'},
    {num: 3, title: '3. Active Vault', subtitle: 'Awaiting 80% release'},
  ];

  return (
    <div className="space-y-5">
      {/* Interactive 3-Step Freelancer Stepper */}
      <nav aria-label="Freelancer Steps" className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
              Chat with the client safely
            </div>
            <div className="sm:w-64">
              <label htmlFor="freelancer-chat-target" className="sr-only">
                Select Chat
              </label>
              <select
                id="freelancer-chat-target"
                value={chatTarget}
                onChange={(e) => setChatTarget(e.target.value)}
                className="w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
              >
                <option value="PRE_ESCROW">New Scope Chat (Pre-Escrow)</option>
                {activeUserDeals.map((d) => (
                  <option key={d.dealId} value={d.dealId}>
                    {d.dealId} — {d.client}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DealMessagingPanel
            deal={chatDeal}
            preEscrowScope={state.preEscrowScope}
            defaultRole="FREELANCER"
            lockSenderRole={true}
            onSendMessage={onSendMessage}
            onSendPreEscrowMessage={onSendPreEscrowMessage}
            onUpdatePreEscrowParties={onUpdatePreEscrowParties}
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_18px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
            >
              <span>Next: Accept Escrow &amp; Vault Work</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: ACCEPT ESCROW & VAULT WORK */}
      {step === 2 && (
        <div className="mx-auto max-w-2xl">
          <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
            <div className="border-b border-[#18381B] pb-3.5">
              <h2 className="text-base font-semibold text-[#4AD258]">
                Accept Escrow &amp; Submit Deliverable
              </h2>
            </div>

            {lockedDeals.length === 0 ? (
              <div className="mt-5 rounded-md border border-[#18381B] bg-[#020502] p-6 text-center">
                <p className="text-sm font-medium text-[#E4F7E5]">No Locked Deals Waiting</p>
                <p className="mt-1 text-xs text-[#7FB884]">
                  Switch to Client Side below to lock a 20% escrow deposit, or view active vaults.
                </p>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_16px_-4px_rgba(74,210,88,0.5)]"
                >
                  <span>View Active Vaults</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="vault-deal-select"
                    className="block text-xs font-medium text-[#9EE4A3]"
                  >
                    Locked Contract
                  </label>
                  <select
                    id="vault-deal-select"
                    value={activeDeal?.dealId ?? ''}
                    onChange={(e) => handleDealChange(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] focus:border-[#4AD258] focus:outline-none"
                  >
                    {lockedDeals.map((d) => (
                      <option key={d.dealId} value={d.dealId}>
                        {d.dealId} | {d.client} | {formatCurrency(d.amount, d.currency)} ({d.deadlineDays}d)
                        {d.acceptedByFreelancer ? ' — Accepted' : ' — Needs Accept'}
                      </option>
                    ))}
                  </select>
                </div>

                {activeDeal && (
                  <div className="grid grid-cols-1 gap-4 rounded-md border border-[#18381B] bg-[#020502] p-3.5 text-xs sm:grid-cols-3">
                    <div>
                      <div className="text-[#7FB884]">20% Locked Now</div>
                      <div className="mt-1 font-mono text-sm font-semibold text-sky-400 tabular-nums">
                        {formatCurrency(activeDeal.lockedFundsSrc, activeDeal.currency)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#7FB884]">Full Contract Value</div>
                      <div className="mt-1 font-mono text-sm font-semibold text-slate-50 tabular-nums">
                        {formatCurrency(activeDeal.amount, activeDeal.currency)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#7FB884]">Your Est. Payout (99%)</div>
                      <div className="mt-1 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                        {formatCurrency(
                          convertCurrency(
                            round2(activeDeal.amount * (1 - PROTOCOL_FEE_RATE)),
                            activeDeal.currency,
                            'PKR',
                          ),
                          'PKR',
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeDeal && !activeDeal.acceptedByFreelancer ? (
                  <div className="rounded-md border border-[#4AD258]/70 bg-[#020502] p-5 text-center kova-box-glow">
                    <ShieldCheck className="mx-auto h-7 w-7 text-[#4AD258]" aria-hidden="true" />
                    <h3 className="mt-2.5 text-sm font-semibold text-[#4AD258]">
                      Accept Escrow Before Uploading ({activeDeal.dealId})
                    </h3>
                    <p className="mt-1 text-xs text-[#C8ECC9]">
                      {activeDeal.client} locked 20% ({formatCurrency(activeDeal.lockedFundsSrc, activeDeal.currency)}) upfront before your watermarked preview. Accept to unlock the Vault form.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-2 rounded-md border border-[#1E4722] bg-[#070B07] px-4 py-2 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258] whitespace-nowrap"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Back to Chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAcceptEscrow(activeDeal.dealId)}
                        className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-5 py-2.5 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_20px_-4px_rgba(74,210,88,0.55)] whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Accept Escrow Now</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="flex items-center gap-2 rounded-md border border-[#18381B] bg-[#020502] px-3.5 py-2.5 text-xs text-[#4AD258]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>20% Preview Deposit Secured — upload your watermarked preview &amp; final deliverable.</span>
                    </div>

                    <div className="rounded-md border border-[#18381B] bg-[#020502] p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label
                          htmlFor="submission-day-offset"
                          className="flex items-center gap-1.5 font-medium text-[#E4F7E5]"
                        >
                          <Clock className="h-3.5 w-3.5 text-[#4AD258]" aria-hidden="true" />
                          <span>Submission Day</span>
                        </label>
                        <span className="font-mono text-slate-100 tabular-nums">
                          Day {dayOffset} / {activeDeal?.deadlineDays ?? 0}
                        </span>
                      </div>
                      <input
                        id="submission-day-offset"
                        type="range"
                        min={0}
                        max={30}
                        value={dayOffset}
                        onChange={(e) => setDayOffset(Number(e.target.value))}
                        className="mt-2.5 w-full accent-[#4AD258]"
                      />
                      <div className={`mt-1 text-xs ${isOverdue ? 'text-rose-300' : 'text-emerald-300'}`}>
                        {isOverdue ? 'Past deadline — will auto-refund client' : 'On time'}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="preview-url-input"
                        className="block text-xs font-medium text-[#9EE4A3]"
                      >
                        Watermarked Preview URL
                      </label>
                      <input
                        id="preview-url-input"
                        type="text"
                        value={previewUrl}
                        onChange={(e) => setPreviewUrl(e.target.value)}
                        placeholder="https://vault.example.com/preview-demo"
                        className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="final-url-input"
                        className="block text-xs font-medium text-[#9EE4A3]"
                      >
                        Final Deliverable URL (Hidden Until Paid)
                      </label>
                      <input
                        id="final-url-input"
                        type="text"
                        value={finalDeliverableUrl}
                        onChange={(e) => setFinalDeliverableUrl(e.target.value)}
                        placeholder="https://vault.example.com/final-release.zip"
                        className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
                        required
                      />
                    </div>

                    <div className="rounded-md border border-[#18381B] bg-[#020502] p-3 text-xs">
                      <div className="text-[#7FB884]">SHA-256 Lock Hash</div>
                      <div className="mt-1 truncate font-mono text-[#4AD258]">
                        {liveSha256 || 'Generated automatically when you enter the Final Deliverable URL'}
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
                        <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Seal in Vault</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* STEP 3: ACTIVE VAULT DEALS (Hides past & sample deals outside Admin) */}
      {step === 3 && (
        <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#18381B] pb-4">
            <h2 className="text-base font-semibold text-[#4AD258]">Active Vault Submissions</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-md border border-[#1E4722] bg-[#020502] px-3 py-1.5 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258]"
              >
                Open Chat
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-md bg-[#4AD258] px-3.5 py-1.5 text-xs font-semibold text-[#000000] hover:bg-[#5CE068]"
              >
                Vault Work
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#18381B] text-[#7FB884]">
                  <th className="py-2.5 pr-4 font-medium">Deal</th>
                  <th className="py-2.5 pr-4 font-medium">Client</th>
                  <th className="py-2.5 pr-4 text-right font-medium">20% Locked</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Full Value (USD)</th>
                  <th className="py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#112A13]">
                {freelancerActiveVaultDeals.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#7FB884]">
                      No active vault submissions yet.
                    </td>
                  </tr>
                ) : (
                  freelancerActiveVaultDeals.map((d) => (
                    <tr key={d.dealId} className="hover:bg-[#0A130A]">
                      <td className="py-3 pr-4 font-mono font-semibold text-[#4AD258]">
                        {d.dealId}
                      </td>
                      <td className="py-3 pr-4 text-[#E4F7E5]">{d.client}</td>
                      <td className="py-3 pr-4 text-right font-mono text-emerald-400 tabular-nums">
                        {formatCurrency(d.lockedFundsSrc, d.currency)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-sky-400 tabular-nums">
                        {formatUsd(convertToUsd(d.amount, d.currency))}
                      </td>
                      <td className="py-3">
                        <StatusTag status={d.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
