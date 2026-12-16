import {formatUsd, KpiMetrics} from '../protocol/escrowEngine';

interface KpiRibbonProps {
  metrics: KpiMetrics;
  totalDeals: number;
}

export function KpiRibbon({metrics, totalDeals}: KpiRibbonProps) {
  return (
    <section
      aria-label="Executive Protocol Metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
        <div className="text-xs font-medium tracking-wide text-[#8EC993]">
          Total Locked Liquidity (USD)
        </div>
        <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-50 tabular-nums">
          {formatUsd(metrics.totalLockedLiquidityUsd)}
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[#68A36D]">
          <span>Escrow &amp; Frozen Vaults</span>
          <span aria-hidden="true">/</span>
          <span className="font-mono tabular-nums">FX Normalized</span>
        </div>
      </div>

      <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
        <div className="text-xs font-medium tracking-wide text-[#8EC993]">
          Total Settled Volume (USD)
        </div>
        <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-emerald-400 tabular-nums">
          {formatUsd(metrics.totalSettledVolumeUsd)}
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[#68A36D]">
          <span>Atomic Releases</span>
          <span aria-hidden="true">/</span>
          <span className="font-mono tabular-nums">Gross Clearing</span>
        </div>
      </div>

      <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
        <div className="text-xs font-medium tracking-wide text-[#8EC993]">
          Bank Protocol Revenue (USD)
        </div>
        <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-sky-400 tabular-nums">
          {formatUsd(metrics.bankProtocolRevenueUsd)}
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[#68A36D]">
          <span>1.00% Fee Vault</span>
          <span aria-hidden="true">/</span>
          <span className="font-mono tabular-nums">0.00% on Refunds</span>
        </div>
      </div>

      <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
        <div className="text-xs font-medium tracking-wide text-[#8EC993]">
          Active &amp; Disputed Deals
        </div>
        <div className="mt-2 flex items-baseline gap-3 font-mono text-2xl font-semibold tracking-tight tabular-nums">
          <span className="text-slate-50">{metrics.activeCount} Active</span>
          <span className="text-[#1D4722]" aria-hidden="true">
            ·
          </span>
          <span className={metrics.disputedCount > 0 ? 'text-rose-400' : 'text-[#68A36D]'}>
            {metrics.disputedCount} Disputed
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[#68A36D]">
          <span className="font-mono tabular-nums">{totalDeals} Total Contracts</span>
          <span aria-hidden="true">/</span>
          <span>Live Ledger</span>
        </div>
      </div>
    </section>
  );
}
