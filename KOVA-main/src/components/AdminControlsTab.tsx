import {useState} from 'react';
import {BarChart3, ShieldCheck} from 'lucide-react';
import {CurrencyCode, KpiMetrics, ProtocolState} from '../protocol/escrowEngine';
import {BenchmarkSimulatorTab} from './BenchmarkSimulatorTab';
import {ComplianceAuditTab} from './ComplianceAuditTab';
import {KpiRibbon} from './KpiRibbon';

interface AdminControlsTabProps {
  state: ProtocolState;
  metrics: KpiMetrics;
  focusedDisputeId?: string;
  onSweepDeadlines: (dayOffset: number) => void;
  onArbitrateDispute: (
    dealId: string,
    ruling: 'FREELANCER_WINS' | 'CLIENT_WINS',
    payoutCurrency: CurrencyCode,
  ) => void;
}

type AdminSection = 'COMPLIANCE' | 'BENCHMARK';

export function AdminControlsTab({
  state,
  metrics,
  focusedDisputeId,
  onSweepDeadlines,
  onArbitrateDispute,
}: AdminControlsTabProps) {
  const [section, setSection] = useState<AdminSection>('COMPLIANCE');

  return (
    <div className="space-y-6">
      {/* Executive Protocol KPIs */}
      <KpiRibbon metrics={metrics} totalDeals={state.dealOrder.length} />

      {/* Admin Controls Sub-Navigation */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#18381B] bg-[#070B07] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#4AD258]">
            Admin Controls &amp; Bank Compliance Workbench
          </h2>
          <p className="mt-0.5 text-xs text-[#7FB884]">
            Manage deadline expiry sweeps, dispute rulings, immutable audit logs, and protocol economics.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-[#18381B] bg-[#020502] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSection('COMPLIANCE')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              section === 'COMPLIANCE'
                ? 'bg-[#4AD258] text-[#000000] font-semibold'
                : 'text-[#7FB884] hover:text-[#4AD258]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Compliance &amp; Audit</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('BENCHMARK')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              section === 'BENCHMARK'
                ? 'bg-[#4AD258] text-[#000000] font-semibold'
                : 'text-[#7FB884] hover:text-[#4AD258]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>10,000-Deal Simulator</span>
          </button>
        </div>
      </div>

      {section === 'COMPLIANCE' ? (
        <ComplianceAuditTab
          state={state}
          focusedDisputeId={focusedDisputeId}
          onSweepDeadlines={onSweepDeadlines}
          onArbitrateDispute={onArbitrateDispute}
        />
      ) : (
        <BenchmarkSimulatorTab />
      )}
    </div>
  );
}
