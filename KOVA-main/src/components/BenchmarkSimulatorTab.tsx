import {useMemo, useState} from 'react';
import {Play, RotateCcw} from 'lucide-react';
import {
  formatUsd,
  ModelBenchmarkResult,
  runMonteCarloBenchmark,
  SimulationConfig,
} from '../protocol/escrowEngine';

function formatCompactUsd(val: number): string {
  if (val >= 1_000_000) {
    return `$${(val / 1_000_000).toFixed(2)}M`;
  }
  if (val >= 1_000) {
    return `$${(val / 1_000).toFixed(0)}K`;
  }
  return `$${val.toFixed(0)}`;
}

interface BarChartProps {
  title: string;
  subtitle: string;
  items: {
    key: string;
    label: string;
    value: number;
    colorHex: string;
    glow?: boolean;
    secondaryText: string;
  }[];
}

function InstitutionalBarChart({title, subtitle, items}: BarChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const maxValue = Math.max(1, ...items.map((item) => item.value)) * 1.15;

  const chartWidth = 560;
  const chartHeight = 250;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 52;
  const innerWidth = chartWidth - padLeft - padRight;
  const innerHeight = chartHeight - padTop - padBottom;

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];
  const barSlotWidth = innerWidth / items.length;
  const barWidth = Math.min(86, barSlotWidth * 0.52);

  return (
    <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
      <div className="border-b border-[#18381B] pb-3">
        <h3 className="text-sm font-semibold text-[#4AD258]">{title}</h3>
        <p className="mt-1 text-xs text-[#7FB884]">{subtitle}</p>
      </div>

      <div className="mt-4">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto w-full"
          role="img"
          aria-label={title}
        >
          <defs>
            <filter id="kova-bar-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feFlood floodColor="#4AD258" floodOpacity="0.55" result="color" />
              <feComposite in="color" in2="blur" operator="in" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {gridTicks.map((ratio) => {
            const y = padTop + innerHeight * (1 - ratio);
            const tickVal = maxValue * ratio;
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke="#18381B"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#7FB884"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {formatCompactUsd(tickVal)}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {items.map((item, idx) => {
            const barHeight = Math.max(2, (item.value / maxValue) * innerHeight);
            const x = padLeft + idx * barSlotWidth + (barSlotWidth - barWidth) / 2;
            const y = padTop + innerHeight - barHeight;
            const isHovered = hoveredKey === item.key;

            return (
              <g
                key={item.key}
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx="3"
                  fill={item.colorHex}
                  fillOpacity={isHovered ? 1 : 0.92}
                  filter={item.glow ? 'url(#kova-bar-glow)' : undefined}
                />
                <text
                  x={x + barWidth / 2}
                  y={y - 8}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {formatCompactUsd(item.value)}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={chartHeight - padBottom + 18}
                  textAnchor="middle"
                  fill="#C8ECC9"
                  fontSize="11"
                  fontFamily="DM Sans, sans-serif"
                >
                  {item.label}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={chartHeight - padBottom + 34}
                  textAnchor="middle"
                  fill="#7FB884"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {item.secondaryText}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

const DEFAULT_CONFIG: SimulationConfig = {
  numDeals: 10000,
  avgDealValueUsd: 2500,
  scamRatePct: 12,
  disputeRatePct: 5,
  marketplaceFeePct: 15,
  previewLockPct: 20,
  seed: 20261214,
};

export function BenchmarkSimulatorTab() {
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);

  const summary = useMemo(() => runMonteCarloBenchmark(config), [config]);

  const modelWire = summary.models[0] as ModelBenchmarkResult;
  const modelMarket = summary.models[1] as ModelBenchmarkResult;
  const modelAegis = summary.models[2] as ModelBenchmarkResult;

  const feeSavingsVsMarket = Math.max(
    0,
    modelMarket.platformFeesPaidUsd - modelAegis.platformFeesPaidUsd,
  );

  const handleRerunMonteCarlo = () => {
    setConfig((prev) => ({
      ...prev,
      seed: prev.seed + 7919,
    }));
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_CONFIG);
  };

  return (
    <div className="space-y-6">
      {/* Simulation Controls */}
      <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
        <div className="flex flex-col gap-4 border-b border-[#18381B] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#4AD258]">
              10,000-Deal Cross-Border Monte Carlo Benchmark
            </h2>
            <p className="mt-1 text-xs text-[#7FB884]">
              Simulate counterparty fraud, delivery disputes, {config.previewLockPct}% pre-preview escrow lock, and platform fee drag across Direct Wire, Traditional Marketplace, and KOVA.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1E4722] bg-[#020502] px-3 py-2 text-xs font-medium text-[#9EE4A3] transition-colors hover:border-[#4AD258] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#4AD258] shrink-0" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={handleRerunMonteCarlo}
              className="inline-flex items-center gap-2 rounded-md bg-[#4AD258] px-4 py-2 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#5CE068] shadow-[0_0_18px_-4px_rgba(74,210,88,0.5)] whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Run {config.numDeals.toLocaleString()}-Deal Simulation</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label htmlFor="sim-deals" className="block text-xs font-medium text-[#9EE4A3]">
              Simulated Contracts
            </label>
            <input
              id="sim-deals"
              type="number"
              min={1000}
              max={50000}
              step={1000}
              value={config.numDeals}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  numDeals: Math.max(100, Math.min(50000, Number(e.target.value) || 10000)),
                }))
              }
              className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-slate-50 tabular-nums focus:border-[#4AD258] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sim-avg-value" className="block text-xs font-medium text-[#9EE4A3]">
              Mean Contract Value (USD)
            </label>
            <input
              id="sim-avg-value"
              type="number"
              min={250}
              max={100000}
              step={250}
              value={config.avgDealValueUsd}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  avgDealValueUsd: Math.max(100, Number(e.target.value) || 2500),
                }))
              }
              className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-slate-50 tabular-nums focus:border-[#4AD258] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sim-preview-lock" className="block text-xs font-medium text-[#9EE4A3]">
              Pre-Preview Lock (%)
            </label>
            <input
              id="sim-preview-lock"
              type="number"
              min={5}
              max={100}
              step={5}
              value={config.previewLockPct}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  previewLockPct: Math.max(5, Math.min(100, Number(e.target.value) || 20)),
                }))
              }
              className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-slate-50 tabular-nums focus:border-[#4AD258] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sim-scam-rate" className="block text-xs font-medium text-[#9EE4A3]">
              Fraud Rate (%)
            </label>
            <input
              id="sim-scam-rate"
              type="number"
              min={0}
              max={50}
              step={1}
              value={config.scamRatePct}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  scamRatePct: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                }))
              }
              className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-slate-50 tabular-nums focus:border-[#4AD258] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sim-dispute-rate" className="block text-xs font-medium text-[#9EE4A3]">
              Dispute Incidence (%)
            </label>
            <input
              id="sim-dispute-rate"
              type="number"
              min={0}
              max={30}
              step={1}
              value={config.disputeRatePct}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  disputeRatePct: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                }))
              }
              className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-slate-50 tabular-nums focus:border-[#4AD258] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sim-market-fee" className="block text-xs font-medium text-[#9EE4A3]">
              Marketplace Fee (%)
            </label>
            <input
              id="sim-market-fee"
              type="number"
              min={1}
              max={30}
              step={1}
              value={config.marketplaceFeePct}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  marketplaceFeePct: Math.max(1, Math.min(30, Number(e.target.value) || 15)),
                }))
              }
              className="mt-1.5 w-full rounded-md border border-[#18381B] bg-[#020502] px-3 py-2 font-mono text-xs text-slate-50 tabular-nums focus:border-[#4AD258] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Benchmark KPI Highlights (Preserving Number Colors) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
          <div className="text-xs font-medium text-[#8EC993]">
            Client Liquidity Freed ({100 - config.previewLockPct}% Saved Upfront)
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {formatUsd(summary.clientLiquidityFreedUsd)}
          </div>
          <div className="mt-1.5 font-mono text-xs text-[#68A36D] tabular-nums">
            Only {config.previewLockPct}% locked before watermarked preview
          </div>
        </div>

        <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
          <div className="text-xs font-medium text-[#8EC993]">
            Scam Loss Prevented (KOVA)
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-emerald-400 tabular-nums">
            {formatUsd(modelAegis.scamLossPreventedUsd)}
          </div>
          <div className="mt-1.5 text-xs text-[#68A36D]">
            {config.previewLockPct}% preview bond + vault lock
          </div>
        </div>

        <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
          <div className="text-xs font-medium text-[#8EC993]">
            Fee Drag Saved vs. Marketplace
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-sky-400 tabular-nums">
            {formatUsd(feeSavingsVsMarket)}
          </div>
          <div className="mt-1.5 text-xs text-[#68A36D]">
            1.00% Protocol Fee vs. {config.marketplaceFeePct.toFixed(0)}% Marketplace
          </div>
        </div>

        <div className="rounded-lg border border-[#18381B] bg-[#070B07] p-5">
          <div className="text-xs font-medium text-[#8EC993]">
            Net Freelancer Earnings (KOVA)
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {formatUsd(modelAegis.netFreelancerEarningsUsd)}
          </div>
          <div className="mt-1.5 font-mono text-xs text-emerald-400 tabular-nums">
            {modelAegis.effectiveTakeHomePct.toFixed(2)}% Effective Take-Home
          </div>
        </div>
      </section>

      {/* Bar Charts Using Black & Glowing KOVA Green */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <InstitutionalBarChart
          title="Scam Loss Prevented vs. Direct Wire Exposure (USD)"
          subtitle="Capital shielded from non-delivery and post-preview abandonment across simulated contracts."
          items={[
            {
              key: modelWire.key,
              label: 'Direct Wire',
              value: modelWire.scamLossPreventedUsd,
              colorHex: '#152016',
              secondaryText: `${formatCompactUsd(modelWire.scamLossUsd)} lost`,
            },
            {
              key: modelMarket.key,
              label: `Marketplace (${config.marketplaceFeePct}%)`,
              value: modelMarket.scamLossPreventedUsd,
              colorHex: '#215427',
              secondaryText: `${formatCompactUsd(modelMarket.scamLossUsd)} lost`,
            },
            {
              key: modelAegis.key,
              label: `KOVA (${config.previewLockPct}% Lock)`,
              value: modelAegis.scamLossPreventedUsd,
              colorHex: '#4AD258',
              glow: true,
              secondaryText: '$0 lost',
            },
          ]}
        />

        <InstitutionalBarChart
          title="Net Freelancer Earnings Across Clearing Models (USD)"
          subtitle="Total realized contractor payouts net of counterparty defaults and platform fees."
          items={[
            {
              key: modelWire.key,
              label: 'Direct Wire',
              value: modelWire.netFreelancerEarningsUsd,
              colorHex: '#152016',
              secondaryText: `${modelWire.effectiveTakeHomePct.toFixed(1)}% yield`,
            },
            {
              key: modelMarket.key,
              label: `Marketplace (${config.marketplaceFeePct}%)`,
              value: modelMarket.netFreelancerEarningsUsd,
              colorHex: '#215427',
              secondaryText: `${modelMarket.effectiveTakeHomePct.toFixed(1)}% yield`,
            },
            {
              key: modelAegis.key,
              label: `KOVA (${config.previewLockPct}% Lock)`,
              value: modelAegis.netFreelancerEarningsUsd,
              colorHex: '#4AD258',
              glow: true,
              secondaryText: `${modelAegis.effectiveTakeHomePct.toFixed(1)}% yield`,
            },
          ]}
        />
      </div>

      {/* Comparative Model Breakdown Table (Keeping Number Colors) */}
      <section className="rounded-lg border border-[#18381B] bg-[#070B07] p-6">
        <div className="border-b border-[#18381B] pb-4">
          <h3 className="text-base font-semibold text-[#4AD258]">
            Clearing Architecture Comparative Ledger
          </h3>
          <p className="mt-1 text-xs text-[#7FB884]">
            Simulated across {summary.scamAttemptsCount.toLocaleString()} fraud attempts and{' '}
            {summary.disputesCount.toLocaleString()} quality disputes with {config.previewLockPct}% pre-preview escrow lock.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#18381B] text-[#7FB884]">
                <th className="py-2.5 pr-4 font-medium">Clearing Model</th>
                <th className="py-2.5 pr-4 text-right font-medium">Upfront Capital Locked</th>
                <th className="py-2.5 pr-4 text-right font-medium">Fee Rate</th>
                <th className="py-2.5 pr-4 text-right font-medium">Scam Loss Exposure</th>
                <th className="py-2.5 pr-4 text-right font-medium">Scam Loss Prevented</th>
                <th className="py-2.5 pr-4 text-right font-medium">Platform Fees Paid</th>
                <th className="py-2.5 pr-4 text-right font-medium">Net Freelancer Earnings</th>
                <th className="py-2.5 text-right font-medium">Take-Home Yield</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#112A13]">
              {summary.models.map((m) => (
                <tr
                  key={m.key}
                  className={m.key === 'AEGISCLEAR' ? 'bg-[#0C170D]' : 'hover:bg-[#0A130A]'}
                >
                  <td className="py-3 pr-4 font-medium text-[#E4F7E5]">{m.label}</td>
                  <td className="py-3 pr-4 text-right font-mono text-sky-300 tabular-nums">
                    {formatUsd(m.upfrontCapitalLockedUsd)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono text-slate-200 tabular-nums">
                    {m.feeRatePct.toFixed(2)}%
                  </td>
                  <td className="py-3 pr-4 text-right font-mono text-rose-300 tabular-nums">
                    {formatUsd(m.scamLossUsd)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono text-emerald-300 tabular-nums">
                    {formatUsd(m.scamLossPreventedUsd)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono text-slate-200 tabular-nums">
                    {formatUsd(m.platformFeesPaidUsd)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-50 tabular-nums">
                    {formatUsd(m.netFreelancerEarningsUsd)}
                  </td>
                  <td className="py-3 text-right font-mono font-semibold text-sky-300 tabular-nums">
                    {m.effectiveTakeHomePct.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
