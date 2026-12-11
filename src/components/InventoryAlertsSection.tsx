import type { InventoryAlertRow } from '../types/supplyChain';
import { formatCount } from '../utils/formatters';

interface InventoryAlertsSectionProps {
  alerts: InventoryAlertRow[];
  totalInventoryRows: number;
  hasSupplierFilter: boolean;
}

export function InventoryAlertsSection({
  alerts,
  totalInventoryRows,
  hasSupplierFilter,
}: InventoryAlertsSectionProps) {
  const totalShortageUnits = alerts.reduce((sum, row) => sum + row.shortageQty, 0);
  const maxLeadTime = alerts.reduce((max, row) => Math.max(max, row.Lead_Time_Days), 0);

  return (
    <section
      id="inventory"
      aria-labelledby="inventory-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 id="inventory-heading" className="text-lg font-bold tracking-tight text-slate-900">
            Inventory Reorder Alerts
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Showing rows where Stock_On_Hand &lt; Reorder_Point · Filtered by Warehouse &amp; Category
            {hasSupplierFilter
              ? ' (Supplier filter applies to orders only and does not change warehouse stock snapshots)'
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 font-mono text-xs tabular-nums">
          <div>
            <span className="text-slate-500">Alerts: </span>
            <span className="font-bold text-red-700">
              {formatCount(alerts.length)} of {formatCount(totalInventoryRows)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Total shortage: </span>
            <span className="font-bold text-slate-900">
              {formatCount(totalShortageUnits)} units
            </span>
          </div>
          <div>
            <span className="text-slate-500">Max lead time: </span>
            <span className="font-bold text-slate-900">
              {alerts.length > 0 ? `${maxLeadTime} days` : '—'}
            </span>
          </div>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            No inventory rows are below their reorder point under the selected warehouse and category filters.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            All {formatCount(totalInventoryRows)} scoped warehouse-product rows meet or exceed their reorder threshold.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3 text-right">Stock On Hand</th>
                <th className="px-4 py-3 text-right">Reorder Point</th>
                <th className="px-4 py-3 text-right">Shortage Qty</th>
                <th className="px-4 py-3 text-right">Avg Demand / Day</th>
                <th className="px-5 py-3 text-right">Lead Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alerts.map((row) => (
                <tr
                  key={`${row.Warehouse}-${row.Product}`}
                  className={
                    row.isTopShortage
                      ? 'bg-red-50/55 transition-colors hover:bg-red-50/90'
                      : 'transition-colors hover:bg-slate-50/80'
                  }
                >
                  <td className="px-5 py-3 font-medium text-slate-900">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span>{row.Product}</span>
                      {row.isTopShortage && (
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-red-700">
                          Largest shortage
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.Category}</td>
                  <td className="px-4 py-3 text-slate-700">{row.Warehouse}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                    {formatCount(row.Stock_On_Hand)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                    {formatCount(row.Reorder_Point)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${
                      row.isTopShortage ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    -{formatCount(row.shortageQty)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                    {formatCount(row.Avg_Daily_Demand)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-700">
                    {row.Lead_Time_Days}d
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
