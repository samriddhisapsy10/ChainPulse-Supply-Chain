import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from 'lucide-react';
import type { PurchaseOrder } from '../types/supplyChain';
import { isOrderInFull, isOrderOnTime, isOrderOtif } from '../utils/analytics';
import { formatCount, formatINR } from '../utils/formatters';

interface OrdersTableSectionProps {
  orders: PurchaseOrder[];
  onExportCsv: () => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

type StatusView = 'all' | 'otif' | 'late' | 'short';
type SortKey =
  | 'PO_ID'
  | 'Order_Date'
  | 'Supplier'
  | 'Product'
  | 'Warehouse'
  | 'Transport_Mode'
  | 'Order_Value_INR'
  | 'Freight_Cost_INR'
  | 'Delay_Days'
  | 'Defective_Qty';

const PAGE_SIZE = 25;

export function OrdersTableSection({
  orders,
  onExportCsv,
  onResetFilters,
  hasActiveFilters,
}: OrdersTableSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusView, setStatusView] = useState<StatusView>('all');
  const [sortKey, setSortKey] = useState<SortKey>('Order_Date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const searchedOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusView === 'otif' && !isOrderOtif(order)) return false;
      if (statusView === 'late' && isOrderOnTime(order)) return false;
      if (statusView === 'short' && isOrderInFull(order)) return false;

      if (!q) return true;
      return (
        order.PO_ID.toLowerCase().includes(q) ||
        order.Supplier.toLowerCase().includes(q) ||
        order.Product.toLowerCase().includes(q) ||
        order.Category.toLowerCase().includes(q) ||
        order.Warehouse.toLowerCase().includes(q) ||
        order.Transport_Mode.toLowerCase().includes(q) ||
        (order.Delay_Reason ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, searchTerm, statusView]);

  const sortedOrders = useMemo(() => {
    const copy = [...searchedOrders];
    copy.sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [searchedOrders, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const visibleRows = sortedOrders.slice(pageStart, pageStart + PAGE_SIZE);

  const handleSort = (key: SortKey) => {
    setPage(1);
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'PO_ID' || key === 'Supplier' || key === 'Product' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-teal-700" />
    ) : (
      <ArrowDown className="h-3 w-3 text-teal-700" />
    );
  };

  const clearLocalControls = () => {
    setSearchTerm('');
    setStatusView('all');
    setPage(1);
  };

  return (
    <section
      id="orders"
      aria-labelledby="orders-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 id="orders-heading" className="text-lg font-bold tracking-tight text-slate-900">
            Purchase Orders Explorer
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
            Showing {formatCount(sortedOrders.length)} matching orders
            {sortedOrders.length !== orders.length
              ? ` (from ${formatCount(orders.length)} filtered orders)`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search PO, product, supplier, reason..."
              aria-label="Search purchase orders"
              className="w-64 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div
            role="group"
            aria-label="Filter orders by delivery status"
            className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 text-xs"
          >
            {(
              [
                ['all', 'All'],
                ['otif', 'OTIF'],
                ['late', 'Late'],
                ['short', 'Short Qty'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setStatusView(key);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  statusView === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={orders.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            No purchase orders match your current search and filters.
          </p>
          <div className="mt-3 flex justify-center gap-2">
            {(searchTerm || statusView !== 'all') && (
              <button
                type="button"
                onClick={clearLocalControls}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear table search
              </button>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Reset dashboard filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('PO_ID')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      PO ID {renderSortIcon('PO_ID')}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('Order_Date')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Order Date {renderSortIcon('Order_Date')}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('Supplier')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Supplier {renderSortIcon('Supplier')}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('Product')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Product {renderSortIcon('Product')}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('Warehouse')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Warehouse {renderSortIcon('Warehouse')}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('Transport_Mode')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Mode {renderSortIcon('Transport_Mode')}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">Qty (Rec / Ord)</th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('Defective_Qty')}
                      className="inline-flex items-center justify-end gap-1 hover:text-slate-800"
                    >
                      Defects {renderSortIcon('Defective_Qty')}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('Order_Value_INR')}
                      className="inline-flex items-center justify-end gap-1 hover:text-slate-800"
                    >
                      Order Value {renderSortIcon('Order_Value_INR')}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('Freight_Cost_INR')}
                      className="inline-flex items-center justify-end gap-1 hover:text-slate-800"
                    >
                      Freight {renderSortIcon('Freight_Cost_INR')}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('Delay_Days')}
                      className="inline-flex items-center justify-end gap-1 hover:text-slate-800"
                    >
                      Delay {renderSortIcon('Delay_Days')}
                    </button>
                  </th>
                  <th className="px-4 py-3">Outcome / Delay Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((order) => {
                  const onTime = isOrderOnTime(order);
                  const inFull = isOrderInFull(order);
                  const otif = onTime && inFull;

                  return (
                    <tr key={order.PO_ID} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900">
                        {order.PO_ID}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600">
                        {order.Order_Date}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">{order.Supplier}</td>
                      <td className="px-3 py-2.5 text-slate-700">
                        <span>{order.Product}</span>
                        <span className="ml-1.5 text-slate-400">· {order.Category}</span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{order.Warehouse}</td>
                      <td className="px-3 py-2.5 text-slate-700">{order.Transport_Mode}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                        <span className={!inFull ? 'font-semibold text-amber-700' : ''}>
                          {formatCount(order.Received_Qty)}
                        </span>
                        <span className="text-slate-400"> / {formatCount(order.Ordered_Qty)}</span>
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                          order.Defective_Qty > 0 ? 'text-slate-800' : 'text-slate-400'
                        }`}
                      >
                        {formatCount(order.Defective_Qty)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800">
                        {formatINR(order.Order_Value_INR, 2)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {formatINR(order.Freight_Cost_INR, 0)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono font-medium tabular-nums ${
                          order.Delay_Days > 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {order.Delay_Days > 0 ? `+${order.Delay_Days}d` : `${order.Delay_Days}d`}
                      </td>
                      <td className="px-4 py-2.5">
                        {otif ? (
                          <span className="font-semibold text-emerald-700">OTIF</span>
                        ) : (
                          <span className="text-slate-700">
                            <span className={onTime ? 'text-amber-700 font-semibold' : 'text-red-700 font-semibold'}>
                              {!onTime && !inFull
                                ? 'Late + Short'
                                : !onTime
                                  ? 'Late'
                                  : 'Short Qty'}
                            </span>
                            {order.Delay_Reason ? (
                              <span className="text-slate-500"> · {order.Delay_Reason}</span>
                            ) : null}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-3 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Rows {formatCount(pageStart + 1)}–
              {formatCount(Math.min(pageStart + PAGE_SIZE, sortedOrders.length))} of{' '}
              {formatCount(sortedOrders.length)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="rounded-md border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Previous
              </button>
              <span className="font-mono tabular-nums text-slate-700">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="rounded-md border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
