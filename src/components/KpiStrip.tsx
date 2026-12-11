import type { KpiSummary } from '../types/supplyChain';
import { formatCount, formatINR, formatPercent } from '../utils/formatters';

interface KpiStripProps {
  kpis: KpiSummary;
}

function getOtifTone(pct: number): string {
  if (pct >= 80) return 'text-emerald-700';
  if (pct >= 65) return 'text-slate-900';
  return 'text-red-700';
}

function getDefectTone(pct: number): string {
  if (pct >= 3) return 'text-red-700';
  if (pct >= 2) return 'text-amber-700';
  return 'text-slate-900';
}

export function KpiStrip({ kpis }: KpiStripProps) {
  const cards = [
    {
      label: 'Total Orders',
      value: formatCount(kpis.totalOrders),
      subtext: `${formatCount(kpis.totalReceivedQty)} received of ${formatCount(kpis.totalOrderedQty)} ordered units`,
      tone: 'text-slate-900',
    },
    {
      label: 'OTIF %',
      value: formatPercent(kpis.otifPct),
      subtext: `${formatCount(kpis.otifCount)} / ${formatCount(kpis.totalOrders)} orders on-time & in-full`,
      tone: getOtifTone(kpis.otifPct),
    },
    {
      label: 'On-Time %',
      value: formatPercent(kpis.onTimePct),
      subtext: `${formatCount(kpis.onTimeCount)} / ${formatCount(kpis.totalOrders)} orders (Delay Days ≤ 0)`,
      tone: getOtifTone(kpis.onTimePct),
    },
    {
      label: 'In-Full %',
      value: formatPercent(kpis.inFullPct),
      subtext: `${formatCount(kpis.inFullCount)} / ${formatCount(kpis.totalOrders)} orders exact quantity`,
      tone: 'text-slate-900',
    },
    {
      label: 'Defect Rate %',
      value: formatPercent(kpis.defectRatePct),
      subtext: `${formatCount(kpis.totalDefectiveQty)} defective units across received qty`,
      tone: getDefectTone(kpis.defectRatePct),
    },
    {
      label: 'Order Value & Freight',
      value: formatINR(kpis.totalOrderValueInr, 2),
      subtext: `Total freight cost: ${formatINR(kpis.totalFreightInr, 0)} · ${formatCount(kpis.belowReorderCount)} stock alerts`,
      tone: 'text-slate-900',
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <article
          key={card.label}
          className="rounded-xl border border-slate-200 bg-white px-5 py-4 transition-colors hover:border-slate-300"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {card.label}
          </p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${card.tone}`}
          >
            {card.value}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">{card.subtext}</p>
        </article>
      ))}
    </section>
  );
}
