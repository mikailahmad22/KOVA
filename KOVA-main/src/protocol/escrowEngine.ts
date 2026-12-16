import {sha256Hex} from './sha256';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'PKR';

export type DealStatus =
  | 'LOCKED'
  | 'WORK_VERIFIED_IN_VAULT'
  | 'SETTLED'
  | 'CANCELLED_REFUNDED'
  | 'EXPIRED_REFUNDED'
  | 'IN_DISPUTE'
  | 'DISPUTE_REFUNDED';

export type AuditEventType =
  | 'FUNDS_DEPOSITED'
  | 'FUNDS_LOCKED'
  | 'ESCROW_ACCEPTED'
  | 'VAULT_LOCKED'
  | 'ATOMIC_SETTLEMENT'
  | 'KEY_RELEASED'
  | 'SECURITY_BLOCK'
  | 'REFUND_ISSUED'
  | 'DISPUTE_FROZEN'
  | 'ARBITRATION_RULING'
  | 'DEADLINE_EXPIRED'
  | 'AUTO_REFUND'
  | 'IP_SHIELD_REDACTED'
  | 'REJECTED'
  | 'ERROR';

export type MessageSenderRole = 'CLIENT' | 'FREELANCER';

export interface DealMessage {
  id: string;
  dealId: string;
  senderRole: MessageSenderRole;
  senderName: string;
  timestamp: string;
  body: string;
  redactedItems: string[];
  attachedPreviewUrl?: string | null;
}

export interface EscrowDeal {
  dealId: string;
  client: string;
  freelancer: string;
  amount: number;
  currency: CurrencyCode;
  status: DealStatus;
  createdAtIso: string;
  deadlineDays: number;
  deadlineIso: string;
  submittedDayOffset: number | null;
  previewUrl: string | null;
  vaultedDeliverableUrl: string | null;
  sha256Fingerprint: string | null;
  disputeReason: string | null;
  payoutCurrency: CurrencyCode | null;
  payoutAmount: number | null;
  feeAmountSrc: number | null;
  feeAmountUsd: number | null;
  settledAtIso: string | null;
  deliverablePurged: boolean;
  acceptedByFreelancer: boolean;
  isSample: boolean;
  previewDepositPct: number;
  previewDepositSrc: number;
  remainingSettlementSrc: number;
  lockedFundsSrc: number;
  messages: DealMessage[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  dealId: string;
  eventType: AuditEventType;
  message: string;
}

export interface PreEscrowScope {
  client: string;
  freelancer: string;
  messages: DealMessage[];
}

export interface ProtocolState {
  bankName: string;
  deals: Record<string, EscrowDeal>;
  dealOrder: string[];
  auditLog: AuditLogEntry[];
  bankFeeVaultUsd: number;
  clientWalletUsd: number;
  preEscrowScope: PreEscrowScope;
}

export interface ActionOutcome {
  ok: boolean;
  severity: 'success' | 'warning' | 'error' | 'info';
  title: string;
  detail: string;
  nextState: ProtocolState;
}

export const FX_RATES_TO_PKR: Record<CurrencyCode, number> = {
  USD: 278.5,
  EUR: 302.1,
  GBP: 354.0,
  PKR: 1.0,
};

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['EUR', 'USD', 'GBP', 'PKR'];
export const PROTOCOL_FEE_RATE = 0.01; // 1.00% bank protocol fee on completed settlements

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function convertToUsd(amount: number, currency: CurrencyCode): number {
  const usd = (amount * FX_RATES_TO_PKR[currency]) / FX_RATES_TO_PKR.USD;
  return round2(usd);
}

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  const pkrValue = amount * FX_RATES_TO_PKR[from];
  return round2(pkrValue / FX_RATES_TO_PKR[to]);
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${currency}`;
}

export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function appendAudit(
  state: ProtocolState,
  dealId: string,
  eventType: AuditEventType,
  message: string,
  customDate?: Date,
): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    timestamp: formatTimestamp(customDate ?? new Date()),
    dealId,
    eventType,
    message,
  };
  return [entry, ...state.auditLog];
}

export function suggestNextDealId(state: ProtocolState): string {
  let maxNum = 1000;
  for (const id of state.dealOrder) {
    const match = /^TX-(\d+)$/i.exec(id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `TX-${maxNum + 1}`;
}

export function createInitialProtocolState(): ProtocolState {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400_000);
  const daysAheadFrom = (base: Date, d: number) => new Date(base.getTime() + d * 86400_000);

  const tx1001Created = daysAgo(2);
  const tx1001Deadline = daysAheadFrom(tx1001Created, 10);

  const tx1002Created = daysAgo(5);
  const tx1002Deadline = daysAheadFrom(tx1002Created, 7);
  const tx1002FinalUrl = 'https://vault.kova.bank/release/tx-1002-clearing-ledger-v2.tar.gz';
  const tx1002Hash = sha256Hex(tx1002FinalUrl);

  const tx1003Created = daysAgo(6);
  const tx1003Deadline = daysAheadFrom(tx1003Created, 7);
  const tx1003FinalUrl = 'https://vault.kova.bank/release/tx-1003-iso20022-adapter.zip';
  const tx1003Hash = sha256Hex(tx1003FinalUrl);

  const deals: Record<string, EscrowDeal> = {
    'TX-1001': {
      dealId: 'TX-1001',
      client: 'Berlin FinTech GmbH',
      freelancer: 'Lahore Systems Ltd',
      amount: 2500.0,
      currency: 'EUR',
      status: 'LOCKED',
      createdAtIso: tx1001Created.toISOString(),
      deadlineDays: 10,
      deadlineIso: tx1001Deadline.toISOString(),
      submittedDayOffset: null,
      previewUrl: null,
      vaultedDeliverableUrl: null,
      sha256Fingerprint: null,
      disputeReason: null,
      payoutCurrency: null,
      payoutAmount: null,
      feeAmountSrc: null,
      feeAmountUsd: null,
      settledAtIso: null,
      deliverablePurged: false,
      acceptedByFreelancer: false,
      isSample: true,
      previewDepositPct: 20,
      previewDepositSrc: 500.0,
      remainingSettlementSrc: 2000.0,
      lockedFundsSrc: 500.0,
      messages: [
        {
          id: 'MSG-1001-1',
          dealId: 'TX-1001',
          senderRole: 'CLIENT',
          senderName: 'Berlin FinTech GmbH',
          timestamp: formatTimestamp(daysAgo(2)),
          body: 'Escrow mandate funded for 2,500.00 EUR. Please prioritize SEPA batch reconciliation validation before packaging.',
          redactedItems: [],
        },
        {
          id: 'MSG-1001-2',
          dealId: 'TX-1001',
          senderRole: 'FREELANCER',
          senderName: 'Lahore Systems Ltd',
          timestamp: formatTimestamp(daysAgo(1)),
          body: 'Confirmed. Unit tests on SEPA pain.001 parsers are passing. We will upload a watermarked walkthrough to the KOVA vault ahead of Day 10.',
          redactedItems: [],
        },
      ],
    },
    'TX-1002': {
      dealId: 'TX-1002',
      client: 'Amsterdam Pay BV',
      freelancer: 'Karachi Cloud Studio',
      amount: 3400.0,
      currency: 'USD',
      status: 'WORK_VERIFIED_IN_VAULT',
      createdAtIso: tx1002Created.toISOString(),
      deadlineDays: 7,
      deadlineIso: tx1002Deadline.toISOString(),
      submittedDayOffset: 4,
      previewUrl: 'https://vault.kova.bank/preview/tx-1002-watermarked-demo',
      vaultedDeliverableUrl: tx1002FinalUrl,
      sha256Fingerprint: tx1002Hash,
      disputeReason: null,
      payoutCurrency: null,
      payoutAmount: null,
      feeAmountSrc: null,
      feeAmountUsd: null,
      settledAtIso: null,
      deliverablePurged: false,
      acceptedByFreelancer: true,
      isSample: true,
      previewDepositPct: 20,
      previewDepositSrc: 680.0,
      remainingSettlementSrc: 2720.0,
      lockedFundsSrc: 680.0,
      messages: [
        {
          id: 'MSG-1002-1',
          dealId: 'TX-1002',
          senderRole: 'FREELANCER',
          senderName: 'Karachi Cloud Studio',
          timestamp: formatTimestamp(daysAgo(1)),
          body: 'Clearing ledger build is sealed in the KOVA vault. You can verify throughput metrics in the watermarked preview while final source stays protected until settlement.',
          redactedItems: [],
          attachedPreviewUrl: 'https://vault.kova.bank/preview/tx-1002-watermarked-demo',
        },
      ],
    },
    'TX-1003': {
      dealId: 'TX-1003',
      client: 'London Capital Partners',
      freelancer: 'Islamabad UI Lab',
      amount: 1500.0,
      currency: 'GBP',
      status: 'IN_DISPUTE',
      createdAtIso: tx1003Created.toISOString(),
      deadlineDays: 7,
      deadlineIso: tx1003Deadline.toISOString(),
      submittedDayOffset: 4,
      previewUrl: 'https://vault.kova.bank/preview/tx-1003-watermarked-spec',
      vaultedDeliverableUrl: tx1003FinalUrl,
      sha256Fingerprint: tx1003Hash,
      disputeReason: 'Submitted API adapter fails agreed ISO-20022 webhook schema validation.',
      payoutCurrency: null,
      payoutAmount: null,
      feeAmountSrc: null,
      feeAmountUsd: null,
      settledAtIso: null,
      deliverablePurged: false,
      acceptedByFreelancer: true,
      isSample: true,
      previewDepositPct: 20,
      previewDepositSrc: 300.0,
      remainingSettlementSrc: 1200.0,
      lockedFundsSrc: 300.0,
      messages: [
        {
          id: 'MSG-1003-1',
          dealId: 'TX-1003',
          senderRole: 'CLIENT',
          senderName: 'London Capital Partners',
          timestamp: formatTimestamp(daysAgo(1)),
          body: 'Webhook payload timestamp field uses local offset instead of UTC Z suffix in the preview trace.',
          redactedItems: [],
        },
        {
          id: 'MSG-1003-2',
          dealId: 'TX-1003',
          senderRole: 'FREELANCER',
          senderName: 'Islamabad UI Lab',
          timestamp: formatTimestamp(daysAgo(1)),
          body: 'Patched schema serializer is ready in our staging environment; awaiting Compliance Officer directive to submit revised build or resolve dispute.',
          redactedItems: [],
        },
      ],
    },
  };

  const auditLog: AuditLogEntry[] = [
    {
      id: 'AUD-INIT-6',
      timestamp: formatTimestamp(daysAgo(1)),
      dealId: 'TX-1003',
      eventType: 'DISPUTE_FROZEN',
      message:
        'Funds and vault file frozen for arbitration. Reason: Submitted API adapter fails agreed ISO-20022 webhook schema validation.',
    },
    {
      id: 'AUD-INIT-5',
      timestamp: formatTimestamp(daysAgo(2)),
      dealId: 'TX-1003',
      eventType: 'VAULT_LOCKED',
      message: `Deliverable hashed (SHA-256: ${tx1003Hash.slice(0, 16)}...). Watermarked preview available at: https://vault.kova.bank/preview/tx-1003-watermarked-spec`,
    },
    {
      id: 'AUD-INIT-4',
      timestamp: formatTimestamp(daysAgo(1)),
      dealId: 'TX-1002',
      eventType: 'VAULT_LOCKED',
      message: `Deliverable hashed (SHA-256: ${tx1002Hash.slice(0, 16)}...). Watermarked preview available at: https://vault.kova.bank/preview/tx-1002-watermarked-demo`,
    },
    {
      id: 'AUD-INIT-3',
      timestamp: formatTimestamp(tx1001Created),
      dealId: 'TX-1001',
      eventType: 'FUNDS_LOCKED',
      message: `Berlin FinTech GmbH locked 2,500.00 EUR for Lahore Systems Ltd. Deadline: ${tx1001Deadline
        .toISOString()
        .slice(0, 10)}.`,
    },
    {
      id: 'AUD-INIT-2',
      timestamp: formatTimestamp(tx1002Created),
      dealId: 'TX-1002',
      eventType: 'FUNDS_LOCKED',
      message: `Amsterdam Pay BV locked 3,400.00 USD for Karachi Cloud Studio. Deadline: ${tx1002Deadline
        .toISOString()
        .slice(0, 10)}.`,
    },
    {
      id: 'AUD-INIT-1',
      timestamp: formatTimestamp(tx1003Created),
      dealId: 'TX-1003',
      eventType: 'FUNDS_LOCKED',
      message: `London Capital Partners locked 1,500.00 GBP for Islamabad UI Lab. Deadline: ${tx1003Deadline
        .toISOString()
        .slice(0, 10)}.`,
    },
  ];

  return {
    bankName: 'KOVA Cross-Border Clearing Vault',
    deals,
    dealOrder: ['TX-1001', 'TX-1002', 'TX-1003'],
    auditLog,
    bankFeeVaultUsd: 0.0,
    clientWalletUsd: 5000.0,
    preEscrowScope: {
      client: '',
      freelancer: '',
      messages: [],
    },
  };
}

export function depositClientFunds(
  state: ProtocolState,
  amount: number,
  currency: CurrencyCode,
): ActionOutcome {
  const numAmount = Number(amount);
  if (!FX_RATES_TO_PKR[currency] || !Number.isFinite(numAmount) || numAmount <= 0) {
    return {
      ok: false,
      severity: 'error',
      title: 'Invalid Deposit Amount',
      detail: 'Enter a deposit amount greater than 0.',
      nextState: state,
    };
  }

  const usdAdded = convertToUsd(numAmount, currency);
  const nextWalletUsd = round2(state.clientWalletUsd + usdAdded);

  const nextState: ProtocolState = {
    ...state,
    clientWalletUsd: nextWalletUsd,
    auditLog: appendAudit(
      state,
      'CLIENT-WALLET',
      'FUNDS_DEPOSITED',
      `Added ${formatCurrency(numAmount, currency)} (${formatUsd(usdAdded)}) to Client Account. Available balance: ${formatUsd(nextWalletUsd)}.`,
    ),
  };

  return {
    ok: true,
    severity: 'success',
    title: 'Funds Added to Client Account',
    detail: `Added ${formatCurrency(numAmount, currency)} (${formatUsd(usdAdded)}). Available Client balance is now ${formatUsd(nextWalletUsd)}.`,
    nextState,
  };
}

export function createAndLockDeal(
  state: ProtocolState,
  params: {
    dealId: string;
    client: string;
    freelancer: string;
    amount: number;
    currency: CurrencyCode;
    deadlineDays: number;
  },
): ActionOutcome {
  const dealId = params.dealId.trim().toUpperCase();
  const client = params.client.trim();
  const freelancer = params.freelancer.trim();
  const amount = Number(params.amount);
  const deadlineDays = Math.floor(Number(params.deadlineDays));

  if (!dealId || !client || !freelancer) {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(state, dealId || 'UNSPECIFIED', 'ERROR', 'Deal ID, Client Name, and Freelancer Name are required.'),
    };
    return {
      ok: false,
      severity: 'error',
      title: 'Incomplete Escrow Mandate',
      detail: 'Deal ID, Client Name, and Freelancer Name must all be provided.',
      nextState,
    };
  }

  if (state.deals[dealId]) {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(state, dealId, 'ERROR', 'Duplicate Deal ID rejected.'),
    };
    return {
      ok: false,
      severity: 'error',
      title: 'Duplicate Transaction ID',
      detail: `Transaction ${dealId} already exists in the protocol ledger.`,
      nextState,
    };
  }

  if (!FX_RATES_TO_PKR[params.currency] || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(deadlineDays) || deadlineDays < 1) {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(state, dealId, 'ERROR', 'Invalid currency, deposit amount, or deadline.'),
    };
    return {
      ok: false,
      severity: 'error',
      title: 'Invalid Parameters',
      detail: 'Deposit amount must exceed 0 and deadline must be at least 1 day.',
      nextState,
    };
  }

  const totalAmount = round2(amount);
  const previewDepositSrc = round2(totalAmount * 0.2);
  const remainingSettlementSrc = round2(totalAmount - previewDepositSrc);
  const usdDepositRequired = convertToUsd(previewDepositSrc, params.currency);

  if (usdDepositRequired > state.clientWalletUsd) {
    return {
      ok: false,
      severity: 'warning',
      title: 'Insufficient Client Account Funds for 20% Lock',
      detail: `Locking the 20% pre-preview deposit requires ${formatCurrency(
        previewDepositSrc,
        params.currency,
      )} (${formatUsd(usdDepositRequired)}), but your Client Account only has ${formatUsd(
        state.clientWalletUsd,
      )} available. Add funds to continue.`,
      nextState: state,
    };
  }

  const createdAt = new Date();
  const deadline = new Date(createdAt.getTime() + deadlineDays * 86400_000);

  const newDeal: EscrowDeal = {
    dealId,
    client,
    freelancer,
    amount: totalAmount,
    currency: params.currency,
    status: 'LOCKED',
    createdAtIso: createdAt.toISOString(),
    deadlineDays,
    deadlineIso: deadline.toISOString(),
    submittedDayOffset: null,
    previewUrl: null,
    vaultedDeliverableUrl: null,
    sha256Fingerprint: null,
    disputeReason: null,
    payoutCurrency: null,
    payoutAmount: null,
    feeAmountSrc: null,
    feeAmountUsd: null,
    settledAtIso: null,
    deliverablePurged: false,
    acceptedByFreelancer: false,
    isSample: false,
    previewDepositPct: 20,
    previewDepositSrc,
    remainingSettlementSrc,
    lockedFundsSrc: previewDepositSrc,
    messages: [],
  };

  const nextState: ProtocolState = {
    ...state,
    clientWalletUsd: round2(state.clientWalletUsd - usdDepositRequired),
    deals: {
      ...state.deals,
      [dealId]: newDeal,
    },
    dealOrder: [dealId, ...state.dealOrder],
    auditLog: appendAudit(
      state,
      dealId,
      'FUNDS_LOCKED',
      `${client} locked 20% pre-preview deposit (${formatCurrency(
        previewDepositSrc,
        newDeal.currency,
      )} of ${formatCurrency(newDeal.amount, newDeal.currency)}) for ${freelancer}. Deadline: ${deadline
        .toISOString()
        .slice(0, 10)}.`,
    ),
  };

  return {
    ok: true,
    severity: 'success',
    title: `20% Escrow Deposit Locked (${dealId})`,
    detail: `Locked 20% (${formatCurrency(previewDepositSrc, newDeal.currency)} / ${formatUsd(
      usdDepositRequired,
    )}) upfront before watermarked preview. Remaining 80% (${formatCurrency(
      remainingSettlementSrc,
      newDeal.currency,
    )}) is due only after you inspect the preview.`,
    nextState,
  };
}

export function processDeadlineExpiry(
  state: ProtocolState,
  dealId: string,
  currentDayOffset: number,
): ActionOutcome {
  const deal = state.deals[dealId];
  if (!deal) {
    return {
      ok: false,
      severity: 'error',
      title: 'Transaction Not Found',
      detail: `Deal ${dealId} could not be located.`,
      nextState: state,
    };
  }
  if (deal.status !== 'LOCKED') {
    return {
      ok: false,
      severity: 'info',
      title: 'Deadline Check Skipped',
      detail: `${dealId} is currently ${deal.status}; automated expiry applies only to LOCKED deals.`,
      nextState: state,
    };
  }
  if (currentDayOffset <= deal.deadlineDays) {
    return {
      ok: true,
      severity: 'info',
      title: 'Within Contract Deadline',
      detail: `${dealId} is on Day ${currentDayOffset} of ${deal.deadlineDays}. No breach detected.`,
      nextState: state,
    };
  }

  const updatedDeal: EscrowDeal = {
    ...deal,
    status: 'EXPIRED_REFUNDED',
  };

  const refundedSrc = deal.lockedFundsSrc;
  const refundedUsd = convertToUsd(refundedSrc, deal.currency);
  const nextState: ProtocolState = {
    ...state,
    clientWalletUsd: round2(state.clientWalletUsd + refundedUsd),
    deals: {
      ...state.deals,
      [dealId]: updatedDeal,
    },
    auditLog: appendAudit(
      state,
      dealId,
      'AUTO_REFUND',
      `Deadline breached without delivery (Day ${currentDayOffset} > ${deal.deadlineDays}). Locked 20% deposit (${formatCurrency(
        refundedSrc,
        deal.currency,
      )}) returned to ${deal.client} (0.00% fee).`,
    ),
  };

  return {
    ok: true,
    severity: 'warning',
    title: `Deadline Breached — Auto-Refund Executed (${dealId})`,
    detail: `Day ${currentDayOffset} exceeds the ${deal.deadlineDays}-day mandate. Locked ${formatCurrency(
      refundedSrc,
      deal.currency,
    )} returned to ${deal.client} at 0.00% fee.`,
    nextState,
  };
}

export function acceptEscrowByFreelancer(state: ProtocolState, dealId: string): ActionOutcome {
  const deal = state.deals[dealId];
  if (!deal) {
    return {
      ok: false,
      severity: 'error',
      title: 'Deal Not Found',
      detail: `Transaction ${dealId} could not be located.`,
      nextState: state,
    };
  }
  if (deal.status !== 'LOCKED') {
    return {
      ok: false,
      severity: 'error',
      title: 'Cannot Accept Escrow',
      detail: `${dealId} is ${deal.status} and cannot be accepted.`,
      nextState: state,
    };
  }
  if (deal.acceptedByFreelancer) {
    return {
      ok: true,
      severity: 'info',
      title: `Escrow Already Accepted (${dealId})`,
      detail: 'Add your preview and final deliverable URLs below and click Seal in Vault.',
      nextState: state,
    };
  }

  const updatedDeal: EscrowDeal = {
    ...deal,
    acceptedByFreelancer: true,
  };

  const nextState: ProtocolState = {
    ...state,
    deals: {
      ...state.deals,
      [dealId]: updatedDeal,
    },
    auditLog: appendAudit(
      state,
      dealId,
      'ESCROW_ACCEPTED',
      `${deal.freelancer} accepted escrow mandate for ${formatCurrency(deal.amount, deal.currency)}.`,
    ),
  };

  return {
    ok: true,
    severity: 'success',
    title: `Escrow Accepted (${dealId}) — Add Vault Deliverables`,
    detail: `You accepted ${formatCurrency(deal.amount, deal.currency)} from ${deal.client}. Now enter your preview and final file links below and click Seal in Vault.`,
    nextState,
  };
}

export function submitDeliverable(
  state: ProtocolState,
  params: {
    dealId: string;
    previewUrl: string;
    finalDeliverableUrl: string;
    currentDayOffset: number;
  },
): ActionOutcome {
  const deal = state.deals[params.dealId];
  if (!deal) {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(state, params.dealId, 'ERROR', 'Deal ID not found.'),
    };
    return {
      ok: false,
      severity: 'error',
      title: 'Deal Not Found',
      detail: `Transaction ${params.dealId} does not exist.`,
      nextState,
    };
  }

  if (deal.status !== 'LOCKED') {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(
        state,
        deal.dealId,
        'REJECTED',
        `Cannot submit work while status is ${deal.status}.`,
      ),
    };
    return {
      ok: false,
      severity: 'error',
      title: 'Submission Rejected',
      detail: `Work can only be vaulted when status is LOCKED (current status: ${deal.status}).`,
      nextState,
    };
  }

  const previewUrl = params.previewUrl.trim();
  const finalDeliverableUrl = params.finalDeliverableUrl.trim();
  if (!previewUrl || !finalDeliverableUrl) {
    return {
      ok: false,
      severity: 'error',
      title: 'Missing Deliverable URLs',
      detail: 'Both Watermarked Preview URL and Final Deliverable URL are required.',
      nextState: state,
    };
  }

  const dayOffset = Math.max(0, Math.floor(Number(params.currentDayOffset)));
  if (dayOffset > deal.deadlineDays) {
    const expiredLogState: ProtocolState = {
      ...state,
      auditLog: appendAudit(
        state,
        deal.dealId,
        'DEADLINE_EXPIRED',
        `Submission rejected at Day ${dayOffset}: contract deadline (${deal.deadlineDays} days) exceeded.`,
      ),
    };
    return processDeadlineExpiry(expiredLogState, deal.dealId, dayOffset);
  }

  const fileHash = sha256Hex(finalDeliverableUrl);
  const updatedDeal: EscrowDeal = {
    ...deal,
    previewUrl,
    vaultedDeliverableUrl: finalDeliverableUrl,
    sha256Fingerprint: fileHash,
    submittedDayOffset: dayOffset,
    acceptedByFreelancer: true,
    status: 'WORK_VERIFIED_IN_VAULT',
  };

  const nextState: ProtocolState = {
    ...state,
    deals: {
      ...state.deals,
      [deal.dealId]: updatedDeal,
    },
    auditLog: appendAudit(
      state,
      deal.dealId,
      'VAULT_LOCKED',
      `Deliverable hashed (SHA-256: ${fileHash.slice(0, 16)}...). Watermarked preview available at: ${previewUrl}`,
    ),
  };

  return {
    ok: true,
    severity: 'success',
    title: `Deliverable Sealed in Atomic Vault (${deal.dealId})`,
    detail: `SHA-256 fingerprint ${fileHash.slice(
      0,
      16,
    )}... generated on Day ${dayOffset}. Final deliverable URL is withheld until client settlement.`,
    nextState,
  };
}

export function approveAndSettle(
  state: ProtocolState,
  dealId: string,
  payoutCurrency: CurrencyCode = 'PKR',
): ActionOutcome {
  const deal = state.deals[dealId];
  if (!deal || deal.status !== 'WORK_VERIFIED_IN_VAULT') {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(state, dealId, 'REJECTED', 'Settlement requires verified deliverable in vault.'),
    };
    return {
      ok: false,
      severity: 'error',
      title: 'Settlement Precondition Failed',
      detail: 'Atomic settlement requires status WORK_VERIFIED_IN_VAULT.',
      nextState,
    };
  }

  const grossAmount = deal.amount;
  const srcCurrency = deal.currency;
  const remainingSrc = Math.max(0, round2(grossAmount - deal.lockedFundsSrc));
  const remainingUsd = convertToUsd(remainingSrc, srcCurrency);

  if (!deal.isSample && remainingUsd > state.clientWalletUsd) {
    return {
      ok: false,
      severity: 'warning',
      title: 'Insufficient Client Funds for Final 80% Payment',
      detail: `Final settlement needs the remaining 80% (${formatCurrency(
        remainingSrc,
        srcCurrency,
      )} / ${formatUsd(remainingUsd)}), but your Client Account only has ${formatUsd(
        state.clientWalletUsd,
      )} available. Add funds to unlock the final file.`,
      nextState: state,
    };
  }

  const feeSrc = round2(grossAmount * PROTOCOL_FEE_RATE);
  const netSrc = round2(grossAmount - feeSrc);
  const finalPayout = convertCurrency(netSrc, srcCurrency, payoutCurrency);
  const feeUsd = convertToUsd(feeSrc, srcCurrency);

  const settledDeal: EscrowDeal = {
    ...deal,
    status: 'SETTLED',
    lockedFundsSrc: grossAmount,
    payoutCurrency,
    payoutAmount: finalPayout,
    feeAmountSrc: feeSrc,
    feeAmountUsd: feeUsd,
    settledAtIso: new Date().toISOString(),
  };

  let auditLog = appendAudit(
    state,
    dealId,
    'ATOMIC_SETTLEMENT',
    `Collected remaining 80% (${formatCurrency(
      remainingSrc,
      srcCurrency,
    )}) and released ${formatCurrency(finalPayout, payoutCurrency)} to ${
      deal.freelancer
    } (Bank Fee: ${formatCurrency(feeSrc, srcCurrency)}).`,
  );

  const intermediateState: ProtocolState = {
    ...state,
    auditLog,
  };

  auditLog = appendAudit(
    intermediateState,
    dealId,
    'KEY_RELEASED',
    `Final deliverable unlocked for ${deal.client}: ${deal.vaultedDeliverableUrl} [SHA-256: ${deal.sha256Fingerprint?.slice(
      0,
      16,
    )}...]`,
  );

  const nextState: ProtocolState = {
    ...state,
    clientWalletUsd: deal.isSample
      ? state.clientWalletUsd
      : round2(state.clientWalletUsd - remainingUsd),
    deals: {
      ...state.deals,
      [dealId]: settledDeal,
    },
    bankFeeVaultUsd: round2(state.bankFeeVaultUsd + feeUsd),
    auditLog,
  };

  return {
    ok: true,
    severity: 'success',
    title: `Atomic Settlement Executed (${dealId})`,
    detail: `Released ${formatCurrency(finalPayout, payoutCurrency)} to ${
      deal.freelancer
    }, routed ${formatUsd(feeUsd)} (1.00% fee) to Bank Revenue Vault, and unlocked final deliverable for ${
      deal.client
    }.`,
    nextState,
  };
}

export function cancelDeal(state: ProtocolState, dealId: string): ActionOutcome {
  const deal = state.deals[dealId];
  if (!deal) {
    return {
      ok: false,
      severity: 'error',
      title: 'Deal Not Found',
      detail: `Transaction ${dealId} could not be located.`,
      nextState: state,
    };
  }

  if (deal.status === 'WORK_VERIFIED_IN_VAULT') {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(
        state,
        dealId,
        'SECURITY_BLOCK',
        'Unilateral cancellation blocked. Deliverable is already verified in vault; file a formal dispute if defective.',
      ),
    };
    return {
      ok: false,
      severity: 'warning',
      title: 'Security Block: Unilateral Cancellation Prohibited',
      detail:
        'Anti-scam protocol blocked cancellation because verified work is already sealed in the SHA-256 vault. Approve settlement or open a formal dispute.',
      nextState,
    };
  }

  if (deal.status !== 'LOCKED') {
    return {
      ok: false,
      severity: 'error',
      title: 'Cancellation Unavailable',
      detail: `Deals with status ${deal.status} cannot be unilaterally cancelled.`,
      nextState: state,
    };
  }

  const cancelledDeal: EscrowDeal = {
    ...deal,
    status: 'CANCELLED_REFUNDED',
  };

  const refundedSrc = deal.lockedFundsSrc;
  const refundedUsd = convertToUsd(refundedSrc, deal.currency);
  const nextState: ProtocolState = {
    ...state,
    clientWalletUsd: round2(state.clientWalletUsd + refundedUsd),
    deals: {
      ...state.deals,
      [dealId]: cancelledDeal,
    },
    auditLog: appendAudit(
      state,
      dealId,
      'REFUND_ISSUED',
      `Deal cancelled prior to delivery. Locked 20% deposit (${formatCurrency(
        refundedSrc,
        deal.currency,
      )}) returned to ${deal.client} (0.00% fee).`,
    ),
  };

  return {
    ok: true,
    severity: 'info',
    title: `Deal Cancelled & Refunded (${dealId})`,
    detail: `Locked ${formatCurrency(refundedSrc, deal.currency)} returned to ${deal.client} with 0.00% protocol fee.`,
    nextState,
  };
}

export function raiseDispute(state: ProtocolState, dealId: string, reason: string): ActionOutcome {
  const deal = state.deals[dealId];
  const trimmedReason = reason.trim();

  if (!deal || deal.status !== 'WORK_VERIFIED_IN_VAULT') {
    const nextState: ProtocolState = {
      ...state,
      auditLog: appendAudit(state, dealId, 'REJECTED', 'Disputes can only be opened after deliverable submission.'),
    };
    return {
      ok: false,
      severity: 'error',
      title: 'Dispute Rejected',
      detail: 'Formal disputes can only be raised when deliverable status is WORK_VERIFIED_IN_VAULT.',
      nextState,
    };
  }

  if (!trimmedReason) {
    return {
      ok: false,
      severity: 'error',
      title: 'Written Reason Required',
      detail: 'Provide a factual compliance reason to freeze funds and open arbitration.',
      nextState: state,
    };
  }

  const disputedDeal: EscrowDeal = {
    ...deal,
    status: 'IN_DISPUTE',
    disputeReason: trimmedReason,
  };

  const nextState: ProtocolState = {
    ...state,
    deals: {
      ...state.deals,
      [dealId]: disputedDeal,
    },
    auditLog: appendAudit(
      state,
      dealId,
      'DISPUTE_FROZEN',
      `Funds and vault file frozen for arbitration. Reason: ${trimmedReason}`,
    ),
  };

  return {
    ok: true,
    severity: 'warning',
    title: `Dispute Opened & Funds Frozen (${dealId})`,
    detail: `Escrow and vaulted deliverable frozen pending Bank Compliance Officer ruling.`,
    nextState,
  };
}

export function arbitrateDispute(
  state: ProtocolState,
  dealId: string,
  ruling: 'FREELANCER_WINS' | 'CLIENT_WINS',
  payoutCurrency: CurrencyCode = 'PKR',
): ActionOutcome {
  const deal = state.deals[dealId];
  if (!deal || deal.status !== 'IN_DISPUTE') {
    return {
      ok: false,
      severity: 'error',
      title: 'Arbitration Unavailable',
      detail: 'Only deals in IN_DISPUTE status can be arbitrated.',
      nextState: state,
    };
  }

  if (ruling === 'FREELANCER_WINS') {
    const preSettleState: ProtocolState = {
      ...state,
      deals: {
        ...state.deals,
        [dealId]: {
          ...deal,
          status: 'WORK_VERIFIED_IN_VAULT',
        },
      },
      auditLog: appendAudit(
        state,
        dealId,
        'ARBITRATION_RULING',
        'Bank compliance ruled in favor of Freelancer. Executing settlement.',
      ),
    };
    return approveAndSettle(preSettleState, dealId, payoutCurrency);
  }

  const purgedDeal: EscrowDeal = {
    ...deal,
    status: 'DISPUTE_REFUNDED',
    vaultedDeliverableUrl: null,
    deliverablePurged: true,
  };

  const refundedSrc = deal.lockedFundsSrc;
  const refundedUsd = convertToUsd(refundedSrc, deal.currency);
  const nextState: ProtocolState = {
    ...state,
    clientWalletUsd: deal.isSample
      ? state.clientWalletUsd
      : round2(state.clientWalletUsd + refundedUsd),
    deals: {
      ...state.deals,
      [dealId]: purgedDeal,
    },
    auditLog: appendAudit(
      state,
      dealId,
      'ARBITRATION_RULING',
      `Bank compliance ruled in favor of Client. Locked ${formatCurrency(
        refundedSrc,
        deal.currency,
      )} refunded; deliverable purged.`,
    ),
  };

  return {
    ok: true,
    severity: 'info',
    title: `Arbitration Executed: CLIENT_WINS (${dealId})`,
    detail: `${formatCurrency(refundedSrc, deal.currency)} refunded to ${
      deal.client
    } and vaulted deliverable URL permanently purged.`,
    nextState,
  };
}

export function sanitizeMessageForIpProtection(
  deal: Pick<EscrowDeal, 'status' | 'vaultedDeliverableUrl'> | null,
  rawBody: string,
): {sanitizedBody: string; redactedItems: string[]} {
  if (deal && deal.status === 'SETTLED') {
    return {sanitizedBody: rawBody.trim(), redactedItems: []};
  }

  let text = rawBody.trim();
  const redactedItems: string[] = [];

  // 1. Protect the exact vaulted final deliverable URL
  if (deal?.vaultedDeliverableUrl && text.includes(deal.vaultedDeliverableUrl)) {
    text = text.split(deal.vaultedDeliverableUrl).join(
      '[REDACTED BY KOVA IP-SHIELD: FINAL DELIVERABLE WITHHELD UNTIL SETTLEMENT]',
    );
    redactedItems.push('Vaulted Final Deliverable URL');
  }

  // 2. Protect vault /release/ paths
  const releasePathRegex = /https?:\/\/[^\s]*\/release\/[^\s]*/gi;
  if (releasePathRegex.test(text)) {
    text = text.replace(
      releasePathRegex,
      '[REDACTED BY KOVA IP-SHIELD: RELEASE LINK WITHHELD]',
    );
    if (!redactedItems.includes('Vault Release URL')) {
      redactedItems.push('Vault Release URL');
    }
  }

  // 3. Protect unapproved external source/file-sharing bypass links (allows watermarked vault preview links)
  const externalIpRegex =
    /https?:\/\/(?:[\w-]+\.)?(?:github\.com|gitlab\.com|bitbucket\.org|drive\.google\.com|dropbox\.com|mega\.nz|wetransfer\.com|s3\.amazonaws\.com)\/[^\s]*/gi;
  if (externalIpRegex.test(text)) {
    text = text.replace(
      externalIpRegex,
      '[REDACTED BY KOVA IP-SHIELD: EXTERNAL REPO/FILE LINK BLOCKED BEFORE SETTLEMENT]',
    );
    redactedItems.push('External Repository / File-Share URL');
  }

  // 4. Protect raw source code blocks and private keys / API tokens
  const codeBlockRegex = /```[\s\S]*?```/g;
  if (codeBlockRegex.test(text)) {
    text = text.replace(
      codeBlockRegex,
      '[REDACTED BY KOVA IP-SHIELD: RAW SOURCE CODE BLOCK PROTECTED]',
    );
    redactedItems.push('Raw Source Code Block');
  }

  const secretRegex =
    /(?:-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----|sk_(?:live|test)_[A-Za-z0-9]{10,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})/g;
  if (secretRegex.test(text)) {
    text = text.replace(
      secretRegex,
      '[REDACTED BY KOVA IP-SHIELD: CREDENTIAL / PRIVATE KEY PROTECTED]',
    );
    redactedItems.push('API Secret / Private Key');
  }

  return {sanitizedBody: text, redactedItems};
}

export function sendProtectedMessage(
  state: ProtocolState,
  params: {
    dealId: string;
    senderRole: MessageSenderRole;
    rawBody: string;
    attachPreview?: boolean;
  },
): ActionOutcome {
  const deal = state.deals[params.dealId];
  if (!deal) {
    return {
      ok: false,
      severity: 'error',
      title: 'Deal Not Found',
      detail: `Transaction ${params.dealId} could not be located.`,
      nextState: state,
    };
  }

  const trimmed = params.rawBody.trim();
  if (!trimmed && !params.attachPreview) {
    return {
      ok: false,
      severity: 'error',
      title: 'Message Empty',
      detail: 'Enter a message or attach the watermarked preview link before sending.',
      nextState: state,
    };
  }

  const senderName = params.senderRole === 'CLIENT' ? deal.client : deal.freelancer;
  const {sanitizedBody, redactedItems} = sanitizeMessageForIpProtection(
    deal,
    trimmed || 'Shared watermarked preview reference for review.',
  );

  const newMessage: DealMessage = {
    id: `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    dealId: deal.dealId,
    senderRole: params.senderRole,
    senderName,
    timestamp: formatTimestamp(new Date()),
    body: sanitizedBody,
    redactedItems,
    attachedPreviewUrl: params.attachPreview && deal.previewUrl ? deal.previewUrl : null,
  };

  let auditLog = state.auditLog;
  if (redactedItems.length > 0) {
    auditLog = appendAudit(
      state,
      deal.dealId,
      'IP_SHIELD_REDACTED',
      `KOVA IP-Shield intercepted and masked (${redactedItems.join(', ')}) in ${params.senderRole} message prior to settlement.`,
    );
  }

  const nextState: ProtocolState = {
    ...state,
    deals: {
      ...state.deals,
      [deal.dealId]: {
        ...deal,
        messages: [...deal.messages, newMessage],
      },
    },
    auditLog,
  };

  if (redactedItems.length > 0) {
    return {
      ok: true,
      severity: 'warning',
      title: `Message Delivered with KOVA IP-Shield Protection (${deal.dealId})`,
      detail: `Sensitive content redacted (${redactedItems.join(', ')}) to protect uncompensated intellectual property prior to settlement.`,
      nextState,
    };
  }

  return {
    ok: true,
    severity: 'success',
    title: `Protected Message Sent (${deal.dealId})`,
    detail: `Delivered between ${deal.freelancer} and ${deal.client} under KOVA escrow communication logging.`,
    nextState,
  };
}

export function updatePreEscrowParties(
  state: ProtocolState,
  client: string,
  freelancer: string,
): ProtocolState {
  return {
    ...state,
    preEscrowScope: {
      ...state.preEscrowScope,
      client,
      freelancer,
    },
  };
}

export function sendPreEscrowMessage(
  state: ProtocolState,
  params: {
    senderRole: MessageSenderRole;
    rawBody: string;
    clientName?: string;
    freelancerName?: string;
  },
): ActionOutcome {
  const client = (params.clientName ?? state.preEscrowScope.client).trim() || 'Client';
  const freelancer =
    (params.freelancerName ?? state.preEscrowScope.freelancer).trim() || 'Freelancer';
  const trimmed = params.rawBody.trim();

  if (!trimmed) {
    return {
      ok: false,
      severity: 'error',
      title: 'Message Empty',
      detail: 'Enter a message to discuss scope before sending.',
      nextState: state,
    };
  }

  const senderName = params.senderRole === 'CLIENT' ? client : freelancer;
  const {sanitizedBody, redactedItems} = sanitizeMessageForIpProtection(null, trimmed);

  const newMessage: DealMessage = {
    id: `MSG-PRE-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    dealId: 'PRE-ESCROW',
    senderRole: params.senderRole,
    senderName,
    timestamp: formatTimestamp(new Date()),
    body: sanitizedBody,
    redactedItems,
    attachedPreviewUrl: null,
  };

  let auditLog = state.auditLog;
  if (redactedItems.length > 0) {
    auditLog = appendAudit(
      state,
      'PRE-ESCROW',
      'IP_SHIELD_REDACTED',
      `KOVA IP-Shield intercepted and masked (${redactedItems.join(', ')}) during pre-escrow negotiation.`,
    );
  }

  const nextState: ProtocolState = {
    ...state,
    preEscrowScope: {
      client,
      freelancer,
      messages: [...state.preEscrowScope.messages, newMessage],
    },
    auditLog,
  };

  if (redactedItems.length > 0) {
    return {
      ok: true,
      severity: 'warning',
      title: 'Pre-Escrow Message Delivered with IP-Shield Protection',
      detail: `Masked sensitive content (${redactedItems.join(', ')}) while scoping before funds are locked.`,
      nextState,
    };
  }

  return {
    ok: true,
    severity: 'success',
    title: 'Scope Message Sent (Pre-Escrow)',
    detail: `Delivered between ${client} and ${freelancer}. Proceed to Step 2 when ready to lock funds.`,
    nextState,
  };
}

export function sweepDeadlines(state: ProtocolState, currentDayOffset: number): ActionOutcome {
  let working = state;
  const expiredIds: string[] = [];

  for (const dealId of working.dealOrder) {
    const deal = working.deals[dealId];
    if (deal && deal.status === 'LOCKED' && currentDayOffset > deal.deadlineDays) {
      const res = processDeadlineExpiry(working, dealId, currentDayOffset);
      working = res.nextState;
      expiredIds.push(dealId);
    }
  }

  if (expiredIds.length === 0) {
    return {
      ok: true,
      severity: 'info',
      title: 'Deadline Sweep Completed',
      detail: `No LOCKED deals exceeded their mandate at Day Offset ${currentDayOffset}.`,
      nextState: working,
    };
  }

  return {
    ok: true,
    severity: 'warning',
    title: `Expired ${expiredIds.length} Overdue Escrow Contract${expiredIds.length > 1 ? 's' : ''}`,
    detail: `Automatically refunded 0.00% fee for: ${expiredIds.join(', ')}.`,
    nextState: working,
  };
}

export interface KpiMetrics {
  totalLockedLiquidityUsd: number;
  totalSettledVolumeUsd: number;
  bankProtocolRevenueUsd: number;
  activeCount: number;
  disputedCount: number;
}

export function computeKpiMetrics(state: ProtocolState): KpiMetrics {
  let totalLockedLiquidityUsd = 0;
  let totalSettledVolumeUsd = 0;
  let activeCount = 0;
  let disputedCount = 0;

  for (const dealId of state.dealOrder) {
    const d = state.deals[dealId];
    if (!d) continue;

    if (d.status === 'LOCKED' || d.status === 'WORK_VERIFIED_IN_VAULT') {
      totalLockedLiquidityUsd += convertToUsd(d.lockedFundsSrc, d.currency);
      activeCount += 1;
    } else if (d.status === 'IN_DISPUTE') {
      totalLockedLiquidityUsd += convertToUsd(d.lockedFundsSrc, d.currency);
      disputedCount += 1;
    } else if (d.status === 'SETTLED') {
      totalSettledVolumeUsd += convertToUsd(d.amount, d.currency);
    }
  }

  return {
    totalLockedLiquidityUsd: round2(totalLockedLiquidityUsd),
    totalSettledVolumeUsd: round2(totalSettledVolumeUsd),
    bankProtocolRevenueUsd: round2(state.bankFeeVaultUsd),
    activeCount,
    disputedCount,
  };
}

export function generateAuditCsv(auditLog: AuditLogEntry[]): string {
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['Audit_ID', 'Timestamp', 'Transaction_ID', 'Event_Type', 'Message'].join(',');
  const rows = auditLog.map((entry) =>
    [
      escapeCsv(entry.id),
      escapeCsv(entry.timestamp),
      escapeCsv(entry.dealId),
      escapeCsv(entry.eventType),
      escapeCsv(entry.message),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

export interface SimulationConfig {
  numDeals: number;
  avgDealValueUsd: number;
  scamRatePct: number;
  disputeRatePct: number;
  marketplaceFeePct: number;
  previewLockPct: number;
  seed: number;
}

export interface ModelBenchmarkResult {
  key: 'DIRECT_WIRE' | 'TRADITIONAL_MARKETPLACE' | 'AEGISCLEAR';
  label: string;
  feeRatePct: number;
  grossVolumeUsd: number;
  scamLossUsd: number;
  scamLossPreventedUsd: number;
  platformFeesPaidUsd: number;
  netFreelancerEarningsUsd: number;
  effectiveTakeHomePct: number;
  upfrontCapitalLockedUsd: number;
}

export interface MonteCarloSummary {
  config: SimulationConfig;
  grossVolumeUsd: number;
  scamAttemptsCount: number;
  disputesCount: number;
  clientLiquidityFreedUsd: number;
  models: ModelBenchmarkResult[];
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function runMonteCarloBenchmark(config: SimulationConfig): MonteCarloSummary {
  const rand = mulberry32(config.seed);
  const numDeals = Math.max(100, Math.min(50000, Math.floor(config.numDeals)));
  const scamProb = Math.max(0, Math.min(0.6, config.scamRatePct / 100));
  const disputeProb = Math.max(0, Math.min(0.4, config.disputeRatePct / 100));
  const marketplaceFeeRate = Math.max(0, Math.min(0.4, config.marketplaceFeePct / 100));
  const previewLockRate = Math.max(0.05, Math.min(1, (config.previewLockPct ?? 20) / 100));
  const aegisFeeRate = PROTOCOL_FEE_RATE;

  let grossVolumeUsd = 0;
  let scamAttemptsCount = 0;
  let disputesCount = 0;

  let wireScamLoss = 0;
  let wireNetFreelancer = 0;

  let marketScamLoss = 0;
  let marketFees = 0;
  let marketNetFreelancer = 0;

  let aegisScamLoss = 0;
  let aegisFees = 0;
  let aegisNetFreelancer = 0;

  for (let i = 0; i < numDeals; i++) {
    // Log-normal-like spread around avgDealValueUsd (0.4x to 2.2x)
    const spread = 0.4 + (rand() + rand()) * 0.9;
    const dealValue = config.avgDealValueUsd * spread;
    grossVolumeUsd += dealValue;

    const isScamAttempt = rand() < scamProb;
    const isDispute = !isScamAttempt && rand() < disputeProb;

    if (isScamAttempt) {
      scamAttemptsCount += 1;
      // Model A: Direct wire suffers full counterparty loss (non-delivery or chargeback/non-payment)
      wireScamLoss += dealValue;

      // Model B: Traditional marketplace prevents ~70% of outright scams via escrow, ~30% leakage via off-platform / chargeback gaps
      const marketLeakage = dealValue * 0.3;
      marketScamLoss += marketLeakage;
      const recovered = dealValue - marketLeakage;
      const fee = recovered * marketplaceFeeRate * 0.5;
      marketFees += fee;
      marketNetFreelancer += (recovered - fee) * 0.5;

      // Model C: KOVA 20% pre-preview lock + SHA-256 atomic vault blocks 100% of unilateral scams
      // Client locks 20% before receiving watermarked preview; if client abandons after preview, 20% locked deposit compensates freelancer (net of 1% fee)
      const clientSideScam = rand() < 0.5;
      if (clientSideScam) {
        const previewBond = dealValue * previewLockRate;
        const feeC = previewBond * aegisFeeRate;
        aegisFees += feeC;
        aegisNetFreelancer += previewBond - feeC;
      }
      // If freelancer-side non-delivery: 0.00% fee auto-refund of the 20% preview lock to client, 0 scam loss
    } else if (isDispute) {
      disputesCount += 1;
      // Model A: No arbitration; 60% unpaid dispute friction loss
      const wireFriction = dealValue * 0.6;
      wireScamLoss += wireFriction;
      wireNetFreelancer += dealValue - wireFriction;

      // Model B: Marketplace charges full 15% fee on resolved amount + 20% dispute leakage
      const feeB = dealValue * marketplaceFeeRate;
      marketFees += feeB;
      marketScamLoss += dealValue * 0.15;
      marketNetFreelancer += (dealValue - feeB) * 0.7;

      // Model C: Bank compliance arbitration executes fair split (55% freelancer wins -> 1% fee; 45% client wins -> 0% fee refund of 20% lock)
      const freelancerWins = rand() < 0.55;
      if (freelancerWins) {
        const feeC = dealValue * aegisFeeRate;
        aegisFees += feeC;
        aegisNetFreelancer += dealValue - feeC;
      }
    } else {
      // Clean contract completion (20% pre-preview lock + 80% atomic release on vault approval)
      wireNetFreelancer += dealValue;

      const feeB = dealValue * marketplaceFeeRate;
      marketFees += feeB;
      marketNetFreelancer += dealValue - feeB;

      const feeC = dealValue * aegisFeeRate;
      aegisFees += feeC;
      aegisNetFreelancer += dealValue - feeC;
    }
  }

  const kovaUpfrontLockedUsd = round2(grossVolumeUsd * previewLockRate);
  const clientLiquidityFreedUsd = round2(grossVolumeUsd - kovaUpfrontLockedUsd);

  const models: ModelBenchmarkResult[] = [
    {
      key: 'DIRECT_WIRE',
      label: 'Direct Wire Transfer',
      feeRatePct: 0,
      grossVolumeUsd: round2(grossVolumeUsd),
      scamLossUsd: round2(wireScamLoss),
      scamLossPreventedUsd: 0,
      platformFeesPaidUsd: 0,
      netFreelancerEarningsUsd: round2(wireNetFreelancer),
      effectiveTakeHomePct: round2((wireNetFreelancer / grossVolumeUsd) * 100),
      upfrontCapitalLockedUsd: round2(grossVolumeUsd),
    },
    {
      key: 'TRADITIONAL_MARKETPLACE',
      label: `Traditional Marketplace (${config.marketplaceFeePct.toFixed(0)}%)`,
      feeRatePct: config.marketplaceFeePct,
      grossVolumeUsd: round2(grossVolumeUsd),
      scamLossUsd: round2(marketScamLoss),
      scamLossPreventedUsd: round2(Math.max(0, wireScamLoss - marketScamLoss)),
      platformFeesPaidUsd: round2(marketFees),
      netFreelancerEarningsUsd: round2(marketNetFreelancer),
      effectiveTakeHomePct: round2((marketNetFreelancer / grossVolumeUsd) * 100),
      upfrontCapitalLockedUsd: round2(grossVolumeUsd),
    },
    {
      key: 'AEGISCLEAR',
      label: `KOVA (${(previewLockRate * 100).toFixed(0)}% Preview Lock / 1% Fee)`,
      feeRatePct: 1.0,
      grossVolumeUsd: round2(grossVolumeUsd),
      scamLossUsd: round2(aegisScamLoss),
      scamLossPreventedUsd: round2(wireScamLoss - aegisScamLoss),
      platformFeesPaidUsd: round2(aegisFees),
      netFreelancerEarningsUsd: round2(aegisNetFreelancer),
      effectiveTakeHomePct: round2((aegisNetFreelancer / grossVolumeUsd) * 100),
      upfrontCapitalLockedUsd: kovaUpfrontLockedUsd,
    },
  ];

  return {
    config: {...config, numDeals},
    grossVolumeUsd: round2(grossVolumeUsd),
    scamAttemptsCount,
    disputesCount,
    clientLiquidityFreedUsd,
    models,
  };
}
