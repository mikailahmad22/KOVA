import {ArrowRight, Briefcase, ShieldCheck, UserCheck} from 'lucide-react';
import {KovaLogo} from './KovaLogo';

interface StartupScreenProps {
  onSelectRole: (role: 'CLIENT' | 'FREELANCER') => void;
  onOpenAdmin: () => void;
}

export function StartupScreen({
  onSelectRole,
  onOpenAdmin,
}: StartupScreenProps) {
  return (
    <div className="mx-auto max-w-[1000px] py-8 sm:py-12">
      <div className="text-center">
        <div className="mb-5 flex justify-center">
          <KovaLogo className="h-11 w-auto" />
        </div>
        <h1 className="mx-auto max-w-xl text-3xl font-semibold tracking-tight text-[#4AD258] sm:text-4xl [text-wrap:balance] kova-text-glow">
          Choose Your Portal
        </h1>
        <p className="mx-auto mt-2.5 max-w-lg text-sm text-[#9EE4A3]">
          Talk first with IP protection, lock escrow safely, and release payment when work is verified.
        </p>
      </div>

      {/* Role Selection Cards */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Client Card */}
        <div className="flex flex-col justify-between rounded-lg border border-[#18381B] bg-[#070B07] p-7 transition-colors hover:border-[#4AD258]/70 hover:shadow-[0_0_24px_-6px_rgba(74,210,88,0.28)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#1E4722] bg-[#020502]">
                <Briefcase className="h-5 w-5 text-[#4AD258]" aria-hidden="true" />
              </div>
              <span className="font-mono text-xs text-[#68A36D]">Depositor</span>
            </div>

            <h2 className="mt-5 text-xl font-semibold text-[#4AD258]">Continue as Client</h2>
            <p className="mt-1.5 text-sm text-[#9EE4A3]">
              Chat first, fund escrow, preview work, and pay on approval.
            </p>

            <div className="mt-5 space-y-2 border-t border-[#18381B] pt-4 text-xs text-[#C8ECC9]">
              <div>01. Discuss scope before paying</div>
              <div>02. Lock EUR, USD, GBP, or PKR</div>
              <div>03. Preview first, then unlock final file</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectRole('CLIENT')}
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#4AD258] px-5 py-3 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_20px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
          >
            <span>Enter Client Portal</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Freelancer Card */}
        <div className="flex flex-col justify-between rounded-lg border border-[#18381B] bg-[#070B07] p-7 transition-colors hover:border-[#4AD258]/70 hover:shadow-[0_0_24px_-6px_rgba(74,210,88,0.28)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#1E4722] bg-[#020502]">
                <UserCheck className="h-5 w-5 text-[#4AD258]" aria-hidden="true" />
              </div>
              <span className="font-mono text-xs text-[#68A36D]">Beneficiary</span>
            </div>

            <h2 className="mt-5 text-xl font-semibold text-[#4AD258]">Continue as Freelancer</h2>
            <p className="mt-1.5 text-sm text-[#9EE4A3]">
              Protect your IP in chat, lock deliverables in vault, and get paid.
            </p>

            <div className="mt-5 space-y-2 border-t border-[#18381B] pt-4 text-xs text-[#C8ECC9]">
              <div>01. Auto-hide repos and keys in chat</div>
              <div>02. Submit preview without exposing final file</div>
              <div>03. Receive 99% net payout in your currency</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectRole('FREELANCER')}
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#4AD258] px-5 py-3 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_20px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
          >
            <span>Enter Freelancer Portal</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Admin Controls Entry Strip */}
      <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-lg border border-[#18381B] bg-[#070B07] px-6 py-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 text-xs">
          <ShieldCheck className="h-5 w-5 text-[#4AD258] shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold text-[#4AD258]">Admin Controls</span>
            <span className="mx-2 text-[#1D4722]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#7FB884]">Audit Trail, Disputes &amp; 10,000-Deal Simulator</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center gap-2 rounded-md border border-[#1E4722] bg-[#020502] px-4 py-2 text-xs font-medium text-[#4AD258] transition-colors hover:border-[#4AD258] whitespace-nowrap shrink-0"
        >
          <span>Open Admin Controls</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
