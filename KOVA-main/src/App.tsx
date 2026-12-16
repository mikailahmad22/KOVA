import {useMemo, useState} from 'react';
import {ArrowLeftRight, HelpCircle, PlusCircle, RotateCcw, Wallet} from 'lucide-react';
import {ActionPopupData, ActionPopupModal} from './components/ActionPopupModal';
import {AddFundsModal} from './components/AddFundsModal';
import {AdminControlsTab} from './components/AdminControlsTab';
import {ClientPortalTab, ClientStep} from './components/ClientPortalTab';
import {FreelancerPortalTab, FreelancerStep} from './components/FreelancerPortalTab';
import {FundsModal} from './components/FundsModal';
import {KovaLogo} from './components/KovaLogo';
import {StartupScreen} from './components/StartupScreen';
import {
  acceptEscrowByFreelancer,
  ActionOutcome,
  approveAndSettle,
  arbitrateDispute,
  cancelDeal,
  computeKpiMetrics,
  createAndLockDeal,
  createInitialProtocolState,
  CurrencyCode,
  depositClientFunds,
  formatCurrency,
  formatUsd,
  MessageSenderRole,
  ProtocolState,
  raiseDispute,
  sendPreEscrowMessage,
  sendProtectedMessage,
  submitDeliverable,
  sweepDeadlines,
  updatePreEscrowParties,
} from './protocol/escrowEngine';

type ActiveView = 'STARTUP' | 'CLIENT' | 'FREELANCER' | 'ADMIN';

export default function App() {
  const [protocolState, setProtocolState] = useState<ProtocolState>(() =>
    createInitialProtocolState(),
  );
  const [activeView, setActiveView] = useState<ActiveView>('STARTUP');
  const [clientStep, setClientStep] = useState<ClientStep>(1);
  const [freelancerStep, setFreelancerStep] = useState<FreelancerStep>(1);
  const [selectedDealId, setSelectedDealId] = useState<string>('');
  const [focusedDisputeId, setFocusedDisputeId] = useState<string>('TX-1003');
  const [popup, setPopup] = useState<ActionPopupData | null>(null);
  const [fundsOpen, setFundsOpen] = useState(false);
  const [addFundsOpen, setAddFundsOpen] = useState(false);

  const metrics = useMemo(() => computeKpiMetrics(protocolState), [protocolState]);

  const showOutcomePopup = (
    outcome: ActionOutcome,
    extra?: Partial<ActionPopupData>,
  ): boolean => {
    setProtocolState(outcome.nextState);
    setPopup({
      severity: outcome.severity,
      title: outcome.title,
      message: outcome.detail,
      ...extra,
    });
    return outcome.ok;
  };

  const openClientWithTalkPrompt = () => {
    setActiveView('CLIENT');
    setClientStep(1);
    setPopup({
      severity: 'info',
      title: 'Step 1: Talk First',
      message:
        'Discuss project details with your freelancer in the chat below before locking funds. After sending a message, you will be prompted to add the escrow.',
      actions: [
        {
          label: 'Start Chatting',
          primary: true,
          onClick: () => {},
        },
        {
          label: 'Skip to Add Escrow',
          onClick: () => {
            setClientStep(2);
            setPopup({
              severity: 'info',
              title: 'Step 2: Add the Escrow',
              message:
                'Enter the deal amount, currency, and deadline below, then click Lock Funds Now.',
              actions: [{label: 'Got It', primary: true, onClick: () => {}}],
            });
          },
        },
      ],
    });
  };

  const openFreelancerWithPrompt = (targetDealId?: string) => {
    setActiveView('FREELANCER');
    const deal =
      (targetDealId && !protocolState.deals[targetDealId]?.isSample
        ? protocolState.deals[targetDealId]
        : undefined) ??
      protocolState.dealOrder
        .map((id) => protocolState.deals[id])
        .find((d) => d && !d.isSample && d.status === 'LOCKED');

    if (deal && deal.status === 'LOCKED' && !deal.acceptedByFreelancer) {
      setSelectedDealId(deal.dealId);
      setFreelancerStep(2);
      setPopup({
        severity: 'info',
        title: `Step 3: Accept Escrow (${deal.dealId})`,
        message: `${deal.client} locked 20% (${formatCurrency(
          deal.lockedFundsSrc,
          deal.currency,
        )} of ${formatCurrency(
          deal.amount,
          deal.currency,
        )}) upfront. Accept the escrow first, then add your watermarked preview and final vault deliverables.`,
        actions: [
          {
            label: 'Accept Escrow Now',
            primary: true,
            onClick: () => handleAcceptEscrow(deal.dealId),
          },
        ],
      });
    } else if (deal && deal.status === 'LOCKED') {
      setSelectedDealId(deal.dealId);
      setFreelancerStep(2);
      setPopup({
        severity: 'info',
        title: `Step 4: Add Vault Deliverables (${deal.dealId})`,
        message:
          '20% preview lock is secured. Enter your Watermarked Preview URL and Final Deliverable URL below, then click Seal in Vault.',
        actions: [{label: 'Add Deliverables', primary: true, onClick: () => {}}],
      });
    } else {
      setFreelancerStep(1);
      setPopup({
        severity: 'info',
        title: 'Freelancer Step 1: Talk First',
        message:
          'Discuss scope safely in the IP-protected chat below, or move to Step 2 once a client locks a 20% escrow deposit.',
        actions: [{label: 'Start Chatting', primary: true, onClick: () => {}}],
      });
    }
  };

  const handleNavigatePortal = (view: Exclude<ActiveView, 'STARTUP'>) => {
    if (view === 'CLIENT') {
      openClientWithTalkPrompt();
      return;
    }
    if (view === 'FREELANCER') {
      openFreelancerWithPrompt();
      return;
    }
    setActiveView('ADMIN');
  };

  const handleCreateDeal = (params: {
    dealId: string;
    client: string;
    freelancer: string;
    amount: number;
    currency: CurrencyCode;
    deadlineDays: number;
  }): boolean => {
    const outcome = createAndLockDeal(protocolState, params);
    const dealId = params.dealId.trim().toUpperCase();
    if (!outcome.ok) {
      if (outcome.severity === 'warning') {
        return showOutcomePopup(outcome, {
          actions: [
            {
              label: 'Add Funds Now',
              primary: true,
              onClick: () => setAddFundsOpen(true),
            },
          ],
        });
      }
      return showOutcomePopup(outcome);
    }

    setProtocolState(outcome.nextState);
    setSelectedDealId(dealId);
    setClientStep(3);

    const newDeal = outcome.nextState.deals[dealId];
    setPopup({
      severity: 'success',
      title: `20% Escrow Locked (${dealId}) — Move to Freelancer`,
      message: `20% (${formatCurrency(newDeal.lockedFundsSrc, newDeal.currency)}) is locked before the watermarked preview. Next, move to the Freelancer side to accept and upload deliverables.`,
      actions: [
        {
          label: 'Move to Freelancer & Accept Escrow',
          primary: true,
          onClick: () => {
            setActiveView('FREELANCER');
            setSelectedDealId(dealId);
            setFreelancerStep(2);
            setPopup({
              severity: 'info',
              title: `Accept Escrow (${dealId})`,
              message: `${newDeal.client} locked 20% (${formatCurrency(
                newDeal.lockedFundsSrc,
                newDeal.currency,
              )}) upfront. Click Accept Escrow Now, then add your watermarked preview and final file.`,
              actions: [
                {
                  label: 'Accept Escrow Now',
                  primary: true,
                  onClick: () => {
                    const acceptOutcome = acceptEscrowByFreelancer(outcome.nextState, dealId);
                    setProtocolState(acceptOutcome.nextState);
                    setPopup({
                      severity: 'success',
                      title: `Escrow Accepted (${dealId}) — Add Vault Deliverables`,
                      message:
                        'You accepted the 20% preview lock. Now enter your Watermarked Preview URL and Final Deliverable URL below and click Seal in Vault.',
                      actions: [
                        {
                          label: 'Add Vault Deliverables',
                          primary: true,
                          onClick: () => {},
                        },
                      ],
                    });
                  },
                },
              ],
            });
          },
        },
      ],
    });
    return true;
  };

  const handleAcceptEscrow = (dealId: string) => {
    const outcome = acceptEscrowByFreelancer(protocolState, dealId);
    setProtocolState(outcome.nextState);
    setSelectedDealId(dealId);
    setFreelancerStep(2);
    setPopup({
      severity: outcome.severity,
      title: outcome.title,
      message: outcome.detail,
      actions: outcome.ok
        ? [
            {
              label: 'Add Vault Deliverables',
              primary: true,
              onClick: () => {},
            },
          ]
        : undefined,
    });
  };

  const handleSubmitDeliverable = (params: {
    dealId: string;
    previewUrl: string;
    finalDeliverableUrl: string;
    currentDayOffset: number;
  }) => {
    const outcome = submitDeliverable(protocolState, params);
    setSelectedDealId(params.dealId);

    if (!outcome.ok || outcome.severity !== 'success') {
      showOutcomePopup(outcome);
      return;
    }

    setProtocolState(outcome.nextState);
    setPopup({
      severity: 'success',
      title: `Deliverables Vaulted (${params.dealId}) — Move to Client`,
      message:
        'Your preview and final deliverable are sealed in the SHA-256 vault. Now move to the Client side to check the vault preview and accept payment.',
      actions: [
        {
          label: 'Move to Client to Check Vault & Accept',
          primary: true,
          onClick: () => {
            setActiveView('CLIENT');
            setSelectedDealId(params.dealId);
            setClientStep(3);
            setPopup({
              severity: 'info',
              title: `Check Vault & Pay Remaining 80% (${params.dealId})`,
              message:
                'Open the Watermarked Preview Link below to verify the work, then click Pay Remaining 80% & Unlock Final File to complete settlement.',
              actions: [
                {
                  label: 'Check Vault Now',
                  primary: true,
                  onClick: () => {},
                },
              ],
            });
          },
        },
      ],
    });
  };

  const handleApproveSettle = (dealId: string, payoutCurrency: CurrencyCode) => {
    const outcome = approveAndSettle(protocolState, dealId, payoutCurrency);
    if (!outcome.ok && outcome.severity === 'warning') {
      showOutcomePopup(outcome, {
        actions: [
          {
            label: 'Add Funds Now',
            primary: true,
            onClick: () => setAddFundsOpen(true),
          },
        ],
      });
      return;
    }
    const settledDeal = outcome.nextState.deals[dealId];
    showOutcomePopup(outcome, {
      unlockedUrl: outcome.ok ? settledDeal?.vaultedDeliverableUrl : null,
    });
  };

  const handleCancelDeal = (dealId: string) => {
    const outcome = cancelDeal(protocolState, dealId);
    showOutcomePopup(outcome);
  };

  const handleRaiseDispute = (dealId: string, reason: string) => {
    const outcome = raiseDispute(protocolState, dealId, reason);
    showOutcomePopup(outcome, {
      actions: outcome.ok
        ? [
            {
              label: 'Open Admin Controls',
              primary: true,
              onClick: () => {
                setFocusedDisputeId(dealId);
                setActiveView('ADMIN');
              },
            },
          ]
        : undefined,
    });
    if (outcome.ok) {
      setFocusedDisputeId(dealId);
    }
  };

  const handleSweepDeadlines = (dayOffset: number) => {
    const outcome = sweepDeadlines(protocolState, dayOffset);
    showOutcomePopup(outcome);
  };

  const handleArbitrateDispute = (
    dealId: string,
    ruling: 'FREELANCER_WINS' | 'CLIENT_WINS',
    payoutCurrency: CurrencyCode,
  ) => {
    const outcome = arbitrateDispute(protocolState, dealId, ruling, payoutCurrency);
    const updated = outcome.nextState.deals[dealId];
    showOutcomePopup(outcome, {
      unlockedUrl:
        outcome.ok && ruling === 'FREELANCER_WINS' ? updated?.vaultedDeliverableUrl : null,
    });
    setSelectedDealId(dealId);
  };

  const handleSendMessage = (params: {
    dealId: string;
    senderRole: MessageSenderRole;
    rawBody: string;
    attachPreview?: boolean;
  }) => {
    const outcome = sendProtectedMessage(protocolState, params);
    setProtocolState(outcome.nextState);
    if (!outcome.ok || outcome.severity === 'warning') {
      setPopup({
        severity: outcome.severity,
        title: outcome.title,
        message: outcome.detail,
      });
      return;
    }

    if (activeView === 'CLIENT' && clientStep === 1) {
      setPopup({
        severity: 'success',
        title: 'Message Sent — Step 2: Add the Escrow',
        message: 'Ready to start the contract? Add and lock your escrow funds next.',
        actions: [
          {
            label: 'Go to Add Escrow',
            primary: true,
            onClick: () => {
              setClientStep(2);
              setPopup({
                severity: 'info',
                title: 'Add the Escrow',
                message:
                  'Review the deal amount, currency, and deadline below, then click Lock Funds Now.',
                actions: [{label: 'Fill Escrow Details', primary: true, onClick: () => {}}],
              });
            },
          },
        ],
      });
    }
  };

  const handleSendPreEscrowMessage = (params: {
    senderRole: MessageSenderRole;
    rawBody: string;
    clientName?: string;
    freelancerName?: string;
  }) => {
    const outcome = sendPreEscrowMessage(protocolState, params);
    setProtocolState(outcome.nextState);
    if (!outcome.ok || outcome.severity === 'warning') {
      setPopup({
        severity: outcome.severity,
        title: outcome.title,
        message: outcome.detail,
      });
      return;
    }

    if (activeView === 'CLIENT' && clientStep === 1) {
      setPopup({
        severity: 'success',
        title: 'Message Sent — Step 2: Add the Escrow',
        message: 'You talked with the freelancer. Now add and lock the escrow so work can begin.',
        actions: [
          {
            label: 'Go to Add Escrow',
            primary: true,
            onClick: () => {
              setClientStep(2);
              setPopup({
                severity: 'info',
                title: 'Add the Escrow',
                message:
                  'Enter the amount, currency, and deadline below, then click Lock Funds Now.',
                actions: [{label: 'Fill Escrow Details', primary: true, onClick: () => {}}],
              });
            },
          },
        ],
      });
    } else if (activeView === 'FREELANCER' && freelancerStep === 1) {
      setPopup({
        severity: 'success',
        title: 'Message Sent — Next: Accept Escrow & Vault Work',
        message: 'Ready to check waiting escrows or upload deliverables?',
        actions: [
          {
            label: 'Go to Accept Escrow',
            primary: true,
            onClick: () => setFreelancerStep(2),
          },
        ],
      });
    }
  };

  const handleUpdatePreEscrowParties = (client: string, freelancer: string) => {
    setProtocolState((prev) => updatePreEscrowParties(prev, client, freelancer));
  };

  const handleAddFunds = (amount: number, currency: CurrencyCode) => {
    const outcome = depositClientFunds(protocolState, amount, currency);
    showOutcomePopup(outcome);
  };

  const handleResetDemo = () => {
    setProtocolState(createInitialProtocolState());
    setSelectedDealId('');
    setFocusedDisputeId('TX-1003');
    setClientStep(1);
    setFreelancerStep(1);
  };

  const handleOpenHelpPopup = () => {
    if (activeView === 'CLIENT') {
      setPopup({
        severity: 'info',
        title: 'Client Guide (3 Steps)',
        message:
          'Step 1: Talk with the freelancer first. Step 2: Add and lock escrow funds. Step 3: Check the vault preview, then pay to unlock the final file.',
      });
    } else if (activeView === 'FREELANCER') {
      setPopup({
        severity: 'info',
        title: 'Freelancer Guide (3 Steps)',
        message:
          'Step 1: Talk safely with IP-Shield. Step 2: Accept the escrow, then upload your preview and final vault deliverables. Step 3: Receive 99% payout when the client accepts.',
      });
    }
  };

  const navItems: {id: Exclude<ActiveView, 'STARTUP'>; label: string}[] = [
    {id: 'CLIENT', label: 'Client Portal'},
    {id: 'FREELANCER', label: 'Freelancer Portal'},
    {id: 'ADMIN', label: 'Admin Controls'},
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#000000] text-[#E4F7E5]">
      {/* Three-Zone Single-Row Header */}
      <header className="border-b border-[#18381B] bg-[#000000]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('STARTUP');
            }}
            aria-label="KOVA Role Selection Home"
            className="flex items-center py-1 whitespace-nowrap shrink-0"
          >
            <KovaLogo className="h-7 w-auto" />
          </a>

          <nav aria-label="Primary Portals" className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigatePortal(item.id)}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#4AD258] text-[#4AD258] kova-text-glow'
                      : 'border-transparent text-[#7FB884] hover:text-[#4AD258]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-2 rounded-md border border-[#18381B] bg-[#070B07] px-3.5 py-2 text-xs font-medium text-[#9EE4A3] transition-colors hover:border-[#4AD258] hover:text-[#4AD258] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#4AD258] shrink-0" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {/* Mobile Tab Strip */}
        <div className="flex overflow-x-auto border-t border-[#18381B] px-4 py-2 md:hidden">
          <div className="flex items-center gap-2">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigatePortal(item.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#4AD258] text-[#000000] font-semibold shadow-[0_0_16px_-4px_rgba(74,210,88,0.6)]'
                      : 'text-[#7FB884] hover:text-[#4AD258]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main
        id="top"
        className="mx-auto w-full max-w-[1360px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8"
      >
        {activeView === 'STARTUP' && (
          <StartupScreen
            onSelectRole={(role) => handleNavigatePortal(role)}
            onOpenAdmin={() => setActiveView('ADMIN')}
          />
        )}

        {/* Clean Portal Header with Check My Funds & Quick Guide Popup */}
        {activeView !== 'STARTUP' && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#18381B] pb-4">
            <h1 className="text-xl font-semibold tracking-tight text-[#4AD258] sm:text-2xl kova-text-glow">
              {activeView === 'CLIENT'
                ? 'Client Portal'
                : activeView === 'FREELANCER'
                  ? 'Freelancer Portal'
                  : 'Admin Controls'}
            </h1>

            {(activeView === 'CLIENT' || activeView === 'FREELANCER') && (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenHelpPopup}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#18381B] bg-[#070B07] px-3.5 py-2 text-xs font-medium text-[#9EE4A3] hover:border-[#4AD258] hover:text-[#4AD258] whitespace-nowrap"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[#4AD258] shrink-0" aria-hidden="true" />
                  <span>What Do I Do?</span>
                </button>

                {activeView === 'CLIENT' && (
                  <button
                    type="button"
                    onClick={() => setAddFundsOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#4AD258] px-3.5 py-2 text-xs font-semibold text-[#000000] hover:bg-[#5CE068] shadow-[0_0_16px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
                  >
                    <PlusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Add Funds</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setFundsOpen(true)}
                  className="inline-flex items-center gap-2 rounded-md border border-[#4AD258]/70 bg-[#070B07] px-4 py-2 text-xs font-semibold text-[#4AD258] transition-colors hover:bg-[#0D160D] kova-box-glow whitespace-nowrap"
                >
                  <Wallet className="h-3.5 w-3.5 text-[#4AD258] shrink-0" aria-hidden="true" />
                  <span>Check My Funds</span>
                  <span className="font-mono text-emerald-400 tabular-nums">
                    (
                    {formatUsd(
                      activeView === 'CLIENT'
                        ? protocolState.clientWalletUsd
                        : metrics.totalLockedLiquidityUsd,
                    )}
                    )
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {activeView === 'CLIENT' && (
          <ClientPortalTab
            state={protocolState}
            selectedDealId={selectedDealId}
            step={clientStep}
            onStepChange={setClientStep}
            onPromptAddEscrow={() =>
              setPopup({
                severity: 'info',
                title: 'Step 2: Add the Escrow',
                message:
                  'Enter the amount, currency, and deadline below, then click Lock Funds Now.',
                actions: [{label: 'Fill Escrow Details', primary: true, onClick: () => {}}],
              })
            }
            onOpenAddFunds={() => setAddFundsOpen(true)}
            onSelectDeal={setSelectedDealId}
            onCreateDeal={handleCreateDeal}
            onApproveSettle={handleApproveSettle}
            onCancelDeal={handleCancelDeal}
            onRaiseDispute={handleRaiseDispute}
            onSendMessage={handleSendMessage}
            onSendPreEscrowMessage={handleSendPreEscrowMessage}
            onUpdatePreEscrowParties={handleUpdatePreEscrowParties}
            onNavigateToCompliance={(dealId) => {
              setFocusedDisputeId(dealId);
              setActiveView('ADMIN');
            }}
          />
        )}

        {activeView === 'FREELANCER' && (
          <FreelancerPortalTab
            state={protocolState}
            selectedDealId={selectedDealId}
            step={freelancerStep}
            onStepChange={setFreelancerStep}
            onSelectDeal={setSelectedDealId}
            onAcceptEscrow={handleAcceptEscrow}
            onSubmitDeliverable={handleSubmitDeliverable}
            onSendMessage={handleSendMessage}
            onSendPreEscrowMessage={handleSendPreEscrowMessage}
            onUpdatePreEscrowParties={handleUpdatePreEscrowParties}
          />
        )}

        {activeView === 'ADMIN' && (
          <AdminControlsTab
            state={protocolState}
            metrics={metrics}
            focusedDisputeId={focusedDisputeId}
            onSweepDeadlines={handleSweepDeadlines}
            onArbitrateDispute={handleArbitrateDispute}
          />
        )}

        {/* Bottom Side-Switcher Bar */}
        {(activeView === 'CLIENT' || activeView === 'FREELANCER') && (
          <div className="flex flex-col items-center justify-between gap-4 rounded-lg border border-[#18381B] bg-[#070B07] px-6 py-4 sm:flex-row">
            <div className="text-xs text-[#7FB884]">
              Active side:{' '}
              <span className="font-semibold text-[#4AD258]">
                {activeView === 'CLIENT' ? 'Client' : 'Freelancer'}
              </span>
              <span className="mx-2 text-[#1D4722]" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => setActiveView('STARTUP')}
                className="text-[#4AD258] hover:underline"
              >
                Role Screen
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                handleNavigatePortal(activeView === 'CLIENT' ? 'FREELANCER' : 'CLIENT')
              }
              className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-5 py-2.5 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_20px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {activeView === 'CLIENT'
                  ? 'Switch to Freelancer Side'
                  : 'Switch to Client Side'}
              </span>
            </button>
          </div>
        )}
      </main>

      {/* Guided Action Popup, Add Funds & Funds Modal */}
      <ActionPopupModal popup={popup} onClose={() => setPopup(null)} />
      <AddFundsModal
        open={addFundsOpen}
        currentBalanceUsd={protocolState.clientWalletUsd}
        onAddFunds={handleAddFunds}
        onClose={() => setAddFundsOpen(false)}
      />
      {(activeView === 'CLIENT' || activeView === 'FREELANCER') && (
        <FundsModal
          open={fundsOpen}
          role={activeView}
          state={protocolState}
          onAddFunds={activeView === 'CLIENT' ? () => setAddFundsOpen(true) : undefined}
          onClose={() => setFundsOpen(false)}
        />
      )}
    </div>
  );
}
