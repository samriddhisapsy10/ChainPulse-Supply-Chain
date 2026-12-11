import type {
  FilterState,
  InventoryAlertRow,
  KpiSummary,
  PurchaseOrder,
  StoryReport,
} from '../types/supplyChain';
import { formatCount, formatINR, formatPercent } from './formatters';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFilteredOrdersCsv(orders: PurchaseOrder[], sourceName: string): void {
  const headers = [
    'PO_ID',
    'Order_Date',
    'Supplier',
    'Supplier_Region',
    'Category',
    'Product',
    'Warehouse',
    'Transport_Mode',
    'Ordered_Qty',
    'Unit_Cost_INR',
    'Order_Value_INR',
    'Freight_Cost_INR',
    'Promised_Date',
    'Delivery_Date',
    'Delay_Days',
    'Received_Qty',
    'Defective_Qty',
    'Delay_Reason',
    'On_Time',
    'In_Full',
    'OTIF',
  ];

  const rows = orders.map((o) => {
    const onTime = o.Delay_Days <= 0;
    const inFull = o.Received_Qty === o.Ordered_Qty;
    const otif = onTime && inFull;
    return [
      o.PO_ID,
      o.Order_Date,
      o.Supplier,
      o.Supplier_Region,
      o.Category,
      o.Product,
      o.Warehouse,
      o.Transport_Mode,
      o.Ordered_Qty,
      o.Unit_Cost_INR,
      o.Order_Value_INR,
      o.Freight_Cost_INR,
      o.Promised_Date,
      o.Delivery_Date,
      o.Delay_Days,
      o.Received_Qty,
      o.Defective_Qty,
      o.Delay_Reason ?? '',
      onTime ? 'Yes' : 'No',
      inFull ? 'Yes' : 'No',
      otif ? 'Yes' : 'No',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const safeBase = sourceName.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
  triggerDownload(csvContent, `chainpulse_orders_${safeBase || 'filtered'}.csv`, 'text/csv;charset=utf-8;');
}

export function exportStoryBriefTxt(
  story: StoryReport,
  kpis: KpiSummary,
  inventoryAlerts: InventoryAlertRow[],
  filters: FilterState,
  sourceName: string
): void {
  const filterSummary = [
    `Suppliers: ${filters.suppliers.length ? filters.suppliers.join(', ') : 'All'}`,
    `Warehouses: ${filters.warehouses.length ? filters.warehouses.join(', ') : 'All'}`,
    `Categories: ${filters.categories.length ? filters.categories.join(', ') : 'All'}`,
  ].join(' | ');

  const lines: string[] = [
    'CHAINPULSE: SUPPLY CHAIN STORY DESK — EXECUTIVE BRIEF',
    '====================================================',
    `Source Dataset: ${sourceName}`,
    `Active Filters: ${filterSummary}`,
    '',
    'KEY PERFORMANCE SUMMARY',
    '-----------------------',
    `Total Orders: ${formatCount(kpis.totalOrders)}`,
    `OTIF %: ${formatPercent(kpis.otifPct)} (${formatCount(kpis.otifCount)} / ${formatCount(kpis.totalOrders)})`,
    `On-Time %: ${formatPercent(kpis.onTimePct)} (${formatCount(kpis.onTimeCount)} / ${formatCount(kpis.totalOrders)})`,
    `In-Full %: ${formatPercent(kpis.inFullPct)} (${formatCount(kpis.inFullCount)} / ${formatCount(kpis.totalOrders)})`,
    `Defect Rate %: ${formatPercent(kpis.defectRatePct)} (${formatCount(kpis.totalDefectiveQty)} / ${formatCount(kpis.totalReceivedQty)} received units)`,
    `Total Order Value: ${formatINR(kpis.totalOrderValueInr, 2)}`,
    `Total Freight Cost: ${formatINR(kpis.totalFreightInr, 0)}`,
    `Inventory Alerts Below Reorder Point: ${formatCount(kpis.belowReorderCount)} / ${formatCount(kpis.totalInventoryRows)}`,
    '',
    `HEADLINE: ${story.headline}`,
    '',
    'CONTEXT',
    '-------',
    story.context,
    '',
    'INSIGHT',
    '-------',
    story.insight,
    '',
    'ACTION PLAN',
    '-----------',
    ...story.actions.flatMap((act) => [
      `[${act.priority}] ${act.title}`,
      `  Details: ${act.rationale}`,
      `  KPI to monitor: ${act.kpiToMonitor}`,
      '',
    ]),
  ];

  if (inventoryAlerts.length > 0) {
    lines.push('TOP INVENTORY REORDER ALERTS (Warehouse & Category Scope)');
    lines.push('---------------------------------------------------------');
    for (const row of inventoryAlerts.slice(0, 12)) {
      lines.push(
        `- ${row.Product} (${row.Category}) @ ${row.Warehouse}: Stock ${formatCount(row.Stock_On_Hand)} vs Reorder ${formatCount(row.Reorder_Point)} (Shortage: ${formatCount(row.shortageQty)} units, Lead Time: ${row.Lead_Time_Days}d)`
      );
    }
    lines.push('');
  }

  lines.push('Academic project | Synthetic classroom dataset | Storytelling with Data');
  triggerDownload(lines.join('\n'), 'chainpulse_story_brief.txt', 'text/plain;charset=utf-8;');
}
