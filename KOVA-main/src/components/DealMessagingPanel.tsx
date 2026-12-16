import {FormEvent, useMemo, useState} from 'react';
import {ExternalLink, Lock, MessageSquare, Send, ShieldCheck, Unlock} from 'lucide-react';
import {
  DealMessage,
  EscrowDeal,
  MessageSenderRole,
  PreEscrowScope,
  sanitizeMessageForIpProtection,
} from '../protocol/escrowEngine';

interface DealMessagingPanelProps {
  deal: EscrowDeal | null;
  preEscrowScope?: PreEscrowScope;
  defaultRole: MessageSenderRole;
  lockSenderRole?: boolean;
  onSendMessage: (params: {
    dealId: string;
    senderRole: MessageSenderRole;
    rawBody: string;
    attachPreview?: boolean;
  }) => void;
  onSendPreEscrowMessage?: (params: {
    senderRole: MessageSenderRole;
    rawBody: string;
    clientName?: string;
    freelancerName?: string;
  }) => void;
  onUpdatePreEscrowParties?: (client: string, freelancer: string) => void;
}

export function DealMessagingPanel({
  deal,
  preEscrowScope,
  defaultRole,
  lockSenderRole = false,
  onSendMessage,
  onSendPreEscrowMessage,
  onUpdatePreEscrowParties,
}: DealMessagingPanelProps) {
  const [senderRole, setSenderRole] = useState<MessageSenderRole>(defaultRole);
  const [draft, setDraft] = useState('');
  const [attachPreview, setAttachPreview] = useState(false);

  const isPreEscrow = deal === null;
  const isSettled = deal?.status === 'SETTLED';
  const effectiveRole = lockSenderRole ? defaultRole : senderRole;

  const activeClient = deal ? deal.client : preEscrowScope?.client ?? 'Client';
  const activeFreelancer = deal ? deal.freelancer : preEscrowScope?.freelancer ?? 'Freelancer';
  const messages: DealMessage[] = deal
    ? deal.messages
    : preEscrowScope?.messages ?? [];

  const liveInspection = useMemo(() => {
    if (!draft.trim()) {
      return {redactedItems: [] as string[]};
    }
    return sanitizeMessageForIpProtection(deal, draft);
  }, [deal, draft]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isPreEscrow) {
      if (!draft.trim() || !onSendPreEscrowMessage) return;
      onSendPreEscrowMessage({
        senderRole: effectiveRole,
        rawBody: draft,
        clientName: activeClient,
        freelancerName: activeFreelancer,
      });
      setDraft('');
      return;
    }

    if (!draft.trim() && !attachPreview) return;
    onSendMessage({
      dealId: deal.dealId,
      senderRole: effectiveRole,
      rawBody: draft,
      attachPreview,
    });
    setDraft('');
    setAttachPreview(false);
  };

  const handleInsertIpTestSample = () => {
    if (!lockSenderRole) {
      setSenderRole('FREELANCER');
    }
    setDraft(
      'Staging update ready. Source: https://github.com/lahore-systems/private-core Release: https://vault.kova.bank/release/tx-preview.zip',
    );
  };

  return (
    <section
      aria-label="IP-Protected Chat"
      className="rounded-lg border border-[#18381B] bg-[#070B07] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#18381B] pb-3.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#4AD258] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#4AD258]">
            {isPreEscrow ? 'Scope Chat (Before Escrow)' : `Deal Chat (${deal.dealId})`}
          </h3>
        </div>

        <div className="font-mono text-xs whitespace-nowrap shrink-0">
          {isSettled ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <Unlock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Unlocked</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#4AD258]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>IP-Shield On</span>
            </span>
          )}
        </div>
      </div>

      {isPreEscrow && preEscrowScope && onUpdatePreEscrowParties && (
        <div className="mt-3.5 grid grid-cols-1 gap-3 rounded-md border border-[#18381B] bg-[#020502] p-3 sm:grid-cols-2">
          <div>
            <label htmlFor="pre-client-name" className="block text-[11px] text-[#7FB884]">
              Client Name
            </label>
            <input
              id="pre-client-name"
              type="text"
              value={preEscrowScope.client}
              onChange={(e) =>
                onUpdatePreEscrowParties(e.target.value, preEscrowScope.freelancer)
              }
              placeholder="Enter client name"
              className="mt-1 w-full rounded border border-[#18381B] bg-[#070B07] px-2.5 py-1.5 text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="pre-freelancer-name" className="block text-[11px] text-[#7FB884]">
              Freelancer Name
            </label>
            <input
              id="pre-freelancer-name"
              type="text"
              value={preEscrowScope.freelancer}
              onChange={(e) =>
                onUpdatePreEscrowParties(preEscrowScope.client, e.target.value)
              }
              placeholder="Enter freelancer name"
              className="mt-1 w-full rounded border border-[#18381B] bg-[#070B07] px-2.5 py-1.5 text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Message Thread */}
      <div className="mt-3.5 max-h-64 space-y-2.5 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="rounded-md border border-[#18381B] bg-[#020502] p-5 text-center text-xs text-[#7FB884]">
            No messages yet.
          </div>
        ) : (
          messages.map((msg) => {
            const isFreelancer = msg.senderRole === 'FREELANCER';
            return (
              <div
                key={msg.id}
                className="rounded-md border border-[#18381B] bg-[#020502] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold ${
                        isFreelancer ? 'text-[#4AD258]' : 'text-[#E4F7E5]'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span className="font-mono text-[11px] text-[#7FB884]">
                      ({msg.senderRole === 'FREELANCER' ? 'Freelancer' : 'Client'})
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#518456] tabular-nums">
                    {msg.timestamp}
                  </span>
                </div>

                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-[#C8ECC9]">
                  {msg.body}
                </p>

                {msg.attachedPreviewUrl && (
                  <div className="mt-2 border-t border-[#18381B] pt-2">
                    <a
                      href={msg.attachedPreviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4AD258] hover:underline"
                    >
                      <span>Preview: {msg.attachedPreviewUrl}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                )}

                {msg.redactedItems.length > 0 && (
                  <div className="mt-2 flex items-center gap-1.5 border-t border-[#18381B] pt-2 font-mono text-[11px] text-amber-300">
                    <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>IP Protected: {msg.redactedItems.join(', ')} hidden</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="mt-3.5 space-y-2.5 border-t border-[#18381B] pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {lockSenderRole ? (
            <div className="font-mono text-xs text-[#9EE4A3]">
              You: <span className="font-semibold text-[#4AD258]">{defaultRole}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 rounded-md border border-[#18381B] bg-[#020502] p-1">
              <button
                type="button"
                onClick={() => setSenderRole('CLIENT')}
                className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  senderRole === 'CLIENT'
                    ? 'bg-[#4AD258] text-[#000000] font-semibold'
                    : 'text-[#7FB884] hover:text-[#4AD258]'
                }`}
              >
                Client
              </button>
              <button
                type="button"
                onClick={() => setSenderRole('FREELANCER')}
                className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  senderRole === 'FREELANCER'
                    ? 'bg-[#4AD258] text-[#000000] font-semibold'
                    : 'text-[#7FB884] hover:text-[#4AD258]'
                }`}
              >
                Freelancer
              </button>
            </div>
          )}

          {!isSettled && (
            <button
              type="button"
              onClick={handleInsertIpTestSample}
              className="text-xs font-medium text-[#4AD258] hover:underline whitespace-nowrap"
            >
              Test IP Shield
            </button>
          )}
        </div>

        <textarea
          id={`chat-input-${deal ? deal.dealId : 'pre-escrow'}`}
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            isSettled
              ? 'Write a message...'
              : 'Write a message (repos, keys, and final links are auto-hidden)...'
          }
          className="w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 text-xs text-[#E4F7E5] placeholder:text-[#518456] focus:border-[#4AD258] focus:outline-none"
        />

        {liveInspection.redactedItems.length > 0 && (
          <div className="rounded-md border border-[#4AD258]/60 bg-[#020502] px-3 py-1.5 text-xs text-amber-200">
            Will hide: <span className="font-mono">{liveInspection.redactedItems.join(', ')}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {deal?.previewUrl ? (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#9EE4A3]">
              <input
                type="checkbox"
                checked={attachPreview}
                onChange={(e) => setAttachPreview(e.target.checked)}
                className="rounded border-[#18381B] bg-[#020502] accent-[#4AD258]"
              />
              <span>Attach Preview Link</span>
            </label>
          ) : (
            <span className="text-[11px] text-[#518456]">Private links hidden until paid</span>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_16px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Send</span>
          </button>
        </div>
      </form>
    </section>
  );
}
