import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ChartTakeaways,
  DelayReasonStat,
  MonthlyTrendPoint,
  SupplierStat,
  TransportModeStat,
} from '../types/supplyChain';
import { formatCount, formatINR, formatPercent } from '../utils/formatters';

interface ChartsSectionProps {
  monthlyTrend: MonthlyTrendPoint[];
  supplierStatsByOtif: SupplierStat[];
  supplierStatsByDefect: SupplierStat[];
  transportModeStats: TransportModeStat[];
  delayReasons: DelayReasonStat[];
  takeaways: ChartTakeaways;
  onResetFilters: () => void;
}

const NAVY = '#0F2744';
const TEAL = '#0D9488';
const SLATE_BLUE = '#334155';
const AMBER = '#D97706';
const CRIMSON = '#DC2626';

function EmptyChartNotice({
  message,
  onReset,
}: {
  message: string;
  onReset?: () => void;
}) {
  return (
    <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center">
      <p className="text-sm text-slate-600">{message}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Reset filters
        </button>
      )}
    </div>
  );
}

export function ChartsSection({
  monthlyTrend,
  supplierStatsByOtif,
  supplierStatsByDefect,
  transportModeStats,
  delayReasons,
  takeaways,
  onResetFilters,
}: ChartsSectionProps) {
  return (
    <section id="analytics" aria-labelledby="charts-heading" className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="charts-heading" className="text-lg font-bold tracking-tight text-slate-900">
            Operational Performance Visualisations
          </h2>
          <p className="text-sm text-slate-600">
            Every chart recalculates from the active dataset and order filters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Monthly Delivery Performance Trend */}
        <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-slate-900">
              1. Monthly On-Time, In-Full & OTIF Trend
            </h3>
            <p className="text-xs text-slate-500">
              Grouped by Order_Date month · Percentage of orders meeting each criterion
            </p>
          </div>
          {monthlyTrend.length === 0 ? (
            <EmptyChartNotice
              message="No monthly order data matches the active filters."
              onReset={onResetFilters}
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend} margin={{ top: 10, right: 16, left: 4, bottom: 18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    angle={-25}
                    textAnchor="end"
                    height={46}
                    label={{
                      value: 'Order Month',
                      position: 'insideBottom',
                      offset: -2,
                      fontSize: 11,
                      fill: '#64748B',
                    }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    width={48}
                    label={{
                      value: 'Rate (%)',
                      angle: -90,
                      position: 'insideLeft',
                      fontSize: 11,
                      fill: '#64748B',
                    }}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as MonthlyTrendPoint;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                          <p className="font-bold text-slate-900">
                            {label} · {formatCount(pt.orders)} orders
                          </p>
                          <div className="mt-1.5 space-y-1 font-mono tabular-nums">
                            <p className="text-teal-700">In-Full: {formatPercent(pt.inFullPct)}</p>
                            <p className="text-slate-800">On-Time: {formatPercent(pt.onTimePct)}</p>
                            <p className="font-semibold text-amber-700">
                              OTIF: {formatPercent(pt.otifPct)}
                            </p>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="inFullPct"
                    name="In-Full %"
                    stroke={TEAL}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="onTimePct"
                    name="On-Time %"
                    stroke={NAVY}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="otifPct"
                    name="OTIF %"
                    stroke={AMBER}
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                    activeDot={{ r: 5.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Takeaway: </span>
            {takeaways.monthly}
          </p>
        </article>

        {/* 2. Supplier OTIF Comparison */}
        <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-slate-900">
              2. Supplier OTIF % Comparison
            </h3>
            <p className="text-xs text-slate-500">
              Sorted lowest to highest OTIF % · Hover any bar for order counts and sub-metrics
            </p>
          </div>
          {supplierStatsByOtif.length === 0 ? (
            <EmptyChartNotice
              message="No supplier orders match the active filters."
              onReset={onResetFilters}
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={supplierStatsByOtif}
                  margin={{ top: 10, right: 16, left: 4, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="supplier"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    angle={-25}
                    textAnchor="end"
                    height={52}
                    label={{
                      value: 'Supplier',
                      position: 'insideBottom',
                      offset: -2,
                      fontSize: 11,
                      fill: '#64748B',
                    }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    width={48}
                    label={{
                      value: 'OTIF (%)',
                      angle: -90,
                      position: 'insideLeft',
                      fontSize: 11,
                      fill: '#64748B',
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const s = payload[0].payload as SupplierStat;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                          <p className="font-bold text-slate-900">
                            {s.supplier} ({s.region})
                          </p>
                          <div className="mt-1.5 space-y-1 font-mono tabular-nums text-slate-700">
                            <p>Orders: {formatCount(s.orders)} ({formatCount(s.otifCount)} OTIF)</p>
                            <p className="font-semibold text-slate-900">
                              OTIF: {formatPercent(s.otifPct)}
                            </p>
                            <p>On-Time: {formatPercent(s.onTimePct)} · In-Full: {formatPercent(s.inFullPct)}</p>
                            <p>Defect Rate: {formatPercent(s.defectRatePct)}</p>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="otifPct" name="OTIF %" radius={[4, 4, 0, 0]}>
                    {supplierStatsByOtif.map((entry) => {
                      const fill =
                        entry.otifPct < 60
                          ? CRIMSON
                          : entry.otifPct >= 85
                            ? TEAL
                            : NAVY;
                      return <Cell key={entry.supplier} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Takeaway: </span>
            {takeaways.supplierOtif}
          </p>
        </article>

        {/* 3. Transport Mode Comparison (Dual Separate-Scale Panels) */}
        <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-3">
            <h3 className="text-base font-bold text-slate-900">
              3. Transport Mode: Reliability (OTIF %) vs Average Freight Cost (₹)
            </h3>
            <p className="text-xs text-slate-500">
              Shown in separate calibrated scales (%) and (₹/order) to keep reliability and freight cost directly comparable
            </p>
          </div>
          {transportModeStats.length === 0 ? (
            <EmptyChartNotice
              message="No transport mode records match the active filters."
              onReset={onResetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="h-64 w-full">
                <p className="mb-1 text-xs font-semibold text-slate-600">OTIF % by Transport Mode</p>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart
                    data={transportModeStats}
                    margin={{ top: 8, right: 16, left: 4, bottom: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="mode"
                      tick={{ fontSize: 12, fill: '#334155' }}
                      label={{
                        value: 'Transport Mode',
                        position: 'insideBottom',
                        offset: -8,
                        fontSize: 11,
                        fill: '#64748B',
                      }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      width={46}
                      label={{
                        value: 'OTIF (%)',
                        angle: -90,
                        position: 'insideLeft',
                        fontSize: 11,
                        fill: '#64748B',
                      }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const m = payload[0].payload as TransportModeStat;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                            <p className="font-bold text-slate-900">
                              {m.mode} · {formatCount(m.orders)} orders
                            </p>
                            <div className="mt-1 space-y-1 font-mono tabular-nums text-slate-700">
                              <p className="font-semibold text-slate-900">
                                OTIF: {formatPercent(m.otifPct)} ({formatCount(m.otifCount)} orders)
                              </p>
                              <p>On-Time: {formatPercent(m.onTimePct)} · In-Full: {formatPercent(m.inFullPct)}</p>
                              <p>Avg Freight: {formatINR(m.avgFreightInr, 0)} / order</p>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="otifPct" name="OTIF %" radius={[4, 4, 0, 0]}>
                      {transportModeStats.map((entry) => (
                        <Cell
                          key={entry.mode}
                          fill={entry.otifPct < 60 ? CRIMSON : entry.otifPct >= 75 ? TEAL : NAVY}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="h-64 w-full">
                <p className="mb-1 text-xs font-semibold text-slate-600">
                  Average Freight Cost per Order (₹)
                </p>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart
                    data={transportModeStats}
                    margin={{ top: 8, right: 16, left: 12, bottom: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="mode"
                      tick={{ fontSize: 12, fill: '#334155' }}
                      label={{
                        value: 'Transport Mode',
                        position: 'insideBottom',
                        offset: -8,
                        fontSize: 11,
                        fill: '#64748B',
                      }}
                    />
                    <YAxis
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      width={54}
                      label={{
                        value: 'Avg Freight (₹)',
                        angle: -90,
                        position: 'insideLeft',
                        offset: -2,
                        fontSize: 11,
                        fill: '#64748B',
                      }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const m = payload[0].payload as TransportModeStat;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                            <p className="font-bold text-slate-900">
                              {m.mode} · {formatCount(m.orders)} orders
                            </p>
                            <div className="mt-1 space-y-1 font-mono tabular-nums text-slate-700">
                              <p className="font-semibold text-slate-900">
                                Avg Freight: {formatINR(m.avgFreightInr, 0)}
                              </p>
                              <p>Total Freight: {formatINR(m.totalFreightInr, 0)}</p>
                              <p>OTIF: {formatPercent(m.otifPct)}</p>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="avgFreightInr" name="Avg Freight (₹)" fill={NAVY} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Takeaway: </span>
            {takeaways.transportMode}
          </p>
        </article>

        {/* 4. Delay Reasons Horizontal Bar Chart */}
        <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-slate-900">
              4. Recorded Delay Reasons (Late Orders)
            </h3>
            <p className="text-xs text-slate-500">
              Count of orders with Delay_Days &gt; 0 grouped by Delay_Reason
            </p>
          </div>
          {delayReasons.length === 0 ? (
            <EmptyChartNotice message="Zero late orders appear under the active filter selection." />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={delayReasons}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 16, bottom: 18 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    label={{
                      value: 'Late Orders (Count)',
                      position: 'insideBottom',
                      offset: -8,
                      fontSize: 11,
                      fill: '#64748B',
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="reason"
                    width={150}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as DelayReasonStat;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                          <p className="font-bold text-slate-900">{d.reason}</p>
                          <div className="mt-1 space-y-1 font-mono tabular-nums text-slate-700">
                            <p className="font-semibold text-slate-900">
                              Late orders: {formatCount(d.count)} ({formatPercent(d.shareOfLatePct, 1)})
                            </p>
                            <p>Avg delay: {d.avgDelayDays.toFixed(1)} days</p>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" name="Late Orders" fill={SLATE_BLUE} radius={[0, 4, 4, 0]}>
                    {delayReasons.map((entry, idx) => (
                      <Cell key={entry.reason} fill={idx === 0 ? NAVY : '#475569'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Takeaway: </span>
            {takeaways.delayReasons}
          </p>
        </article>

        {/* 5. Supplier Defect Rate Chart */}
        <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-slate-900">
              5. Supplier Quality: Defect Rate (%)
            </h3>
            <p className="text-xs text-slate-500">
              Total Defective_Qty / Total Received_Qty · Highlights quality risk separately from delivery speed
            </p>
          </div>
          {supplierStatsByDefect.length === 0 ? (
            <EmptyChartNotice
              message="No supplier defect records match the active filters."
              onReset={onResetFilters}
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={supplierStatsByDefect}
                  margin={{ top: 10, right: 16, left: 4, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="supplier"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    angle={-25}
                    textAnchor="end"
                    height={52}
                    label={{
                      value: 'Supplier',
                      position: 'insideBottom',
                      offset: -2,
                      fontSize: 11,
                      fill: '#64748B',
                    }}
                  />
                  <YAxis
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    width={48}
                    label={{
                      value: 'Defect Rate (%)',
                      angle: -90,
                      position: 'insideLeft',
                      fontSize: 11,
                      fill: '#64748B',
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const s = payload[0].payload as SupplierStat;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                          <p className="font-bold text-slate-900">
                            {s.supplier} · {formatCount(s.orders)} orders
                          </p>
                          <div className="mt-1 space-y-1 font-mono tabular-nums text-slate-700">
                            <p className="font-semibold text-slate-900">
                              Defect Rate: {formatPercent(s.defectRatePct)}
                            </p>
                            <p>
                              Defective: {formatCount(s.defectiveQty)} / {formatCount(s.receivedQty)} units
                            </p>
                            <p>OTIF: {formatPercent(s.otifPct)}</p>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="defectRatePct" name="Defect Rate %" radius={[4, 4, 0, 0]}>
                    {supplierStatsByDefect.map((entry) => (
                      <Cell
                        key={entry.supplier}
                        fill={
                          entry.defectRatePct >= 3
                            ? CRIMSON
                            : entry.defectRatePct >= 2
                              ? AMBER
                              : TEAL
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Takeaway: </span>
            {takeaways.supplierDefects}
          </p>
        </article>
      </div>
    </section>
  );
}
