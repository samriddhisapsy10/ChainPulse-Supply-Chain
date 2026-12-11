import type {
  ChartTakeaways,
  ComputedDashboard,
  DelayReasonStat,
  FilterOptions,
  FilterState,
  InventoryAlertRow,
  InventoryRow,
  KpiSummary,
  MonthlyTrendPoint,
  PurchaseOrder,
  StoryAction,
  StoryReport,
  SupplierStat,
  SupplyChainDataset,
  TransportModeStat,
} from '../types/supplyChain';
import { formatCount, formatINR, formatINRCompact, formatMonthLabel, formatPercent } from './formatters';

export function isOrderOnTime(order: PurchaseOrder): boolean {
  return order.Delay_Days <= 0;
}

export function isOrderInFull(order: PurchaseOrder): boolean {
  return order.Received_Qty === order.Ordered_Qty;
}

export function isOrderOtif(order: PurchaseOrder): boolean {
  return isOrderOnTime(order) && isOrderInFull(order);
}

export function extractFilterOptions(dataset: SupplyChainDataset): FilterOptions {
  const suppliers = Array.from(new Set(dataset.purchaseOrders.map((o) => o.Supplier))).sort();
  const warehouses = Array.from(
    new Set([
      ...dataset.purchaseOrders.map((o) => o.Warehouse),
      ...dataset.inventory.map((i) => i.Warehouse),
    ])
  ).sort();
  const categories = Array.from(
    new Set([
      ...dataset.purchaseOrders.map((o) => o.Category),
      ...dataset.inventory.map((i) => i.Category),
    ])
  ).sort();

  return { suppliers, warehouses, categories };
}

export function filterPurchaseOrders(
  orders: PurchaseOrder[],
  filters: FilterState
): PurchaseOrder[] {
  return orders.filter((order) => {
    if (filters.suppliers.length > 0 && !filters.suppliers.includes(order.Supplier)) {
      return false;
    }
    if (filters.warehouses.length > 0 && !filters.warehouses.includes(order.Warehouse)) {
      return false;
    }
    if (filters.categories.length > 0 && !filters.categories.includes(order.Category)) {
      return false;
    }
    return true;
  });
}

export function filterInventoryRows(
  inventory: InventoryRow[],
  filters: FilterState
): InventoryRow[] {
  // Inventory alerts are warehouse/category scoped only; supplier filter must NOT affect inventory.
  return inventory.filter((row) => {
    if (filters.warehouses.length > 0 && !filters.warehouses.includes(row.Warehouse)) {
      return false;
    }
    if (filters.categories.length > 0 && !filters.categories.includes(row.Category)) {
      return false;
    }
    return true;
  });
}

export function computeDashboard(
  dataset: SupplyChainDataset,
  filters: FilterState
): ComputedDashboard {
  const filteredOrders = filterPurchaseOrders(dataset.purchaseOrders, filters);
  const filteredInventory = filterInventoryRows(dataset.inventory, filters);

  // 1. Inventory Alerts (Stock_On_Hand < Reorder_Point)
  const rawAlerts = filteredInventory
    .filter((row) => row.Stock_On_Hand < row.Reorder_Point)
    .map((row) => {
      const shortageQty = row.Reorder_Point - row.Stock_On_Hand;
      const daysOfCover = row.Avg_Daily_Demand > 0 ? row.Stock_On_Hand / row.Avg_Daily_Demand : 0;
      return {
        ...row,
        shortageQty,
        daysOfCover,
        isTopShortage: false,
      };
    })
    .sort((a, b) => b.shortageQty - a.shortageQty || a.daysOfCover - b.daysOfCover);

  // Highlight top shortages (top 3 or >= 50% of max shortage when at least 1 exists)
  const maxShortage = rawAlerts.length > 0 ? rawAlerts[0].shortageQty : 0;
  const inventoryAlerts: InventoryAlertRow[] = rawAlerts.map((row, idx) => ({
    ...row,
    isTopShortage: idx < 3 || (maxShortage > 0 && row.shortageQty >= maxShortage * 0.65),
  }));

  // 2. KPI Summary
  let onTimeCount = 0;
  let inFullCount = 0;
  let otifCount = 0;
  let totalOrderedQty = 0;
  let totalReceivedQty = 0;
  let totalDefectiveQty = 0;
  let totalOrderValueInr = 0;
  let totalFreightInr = 0;
  let lateOrdersCount = 0;

  for (const order of filteredOrders) {
    const onTime = isOrderOnTime(order);
    const inFull = isOrderInFull(order);
    if (onTime) onTimeCount += 1;
    else lateOrdersCount += 1;
    if (inFull) inFullCount += 1;
    if (onTime && inFull) otifCount += 1;
    totalOrderedQty += order.Ordered_Qty;
    totalReceivedQty += order.Received_Qty;
    totalDefectiveQty += order.Defective_Qty;
    totalOrderValueInr += order.Order_Value_INR;
    totalFreightInr += order.Freight_Cost_INR;
  }

  const totalOrders = filteredOrders.length;
  const kpis: KpiSummary = {
    totalOrders,
    onTimeCount,
    onTimePct: totalOrders > 0 ? (onTimeCount / totalOrders) * 100 : 0,
    inFullCount,
    inFullPct: totalOrders > 0 ? (inFullCount / totalOrders) * 100 : 0,
    otifCount,
    otifPct: totalOrders > 0 ? (otifCount / totalOrders) * 100 : 0,
    totalOrderedQty,
    totalReceivedQty,
    totalDefectiveQty,
    defectRatePct: totalReceivedQty > 0 ? (totalDefectiveQty / totalReceivedQty) * 100 : 0,
    totalOrderValueInr,
    totalFreightInr,
    lateOrdersCount,
    belowReorderCount: inventoryAlerts.length,
    totalInventoryRows: filteredInventory.length,
  };

  // 3. Monthly Trend grouped by Order_Date month
  const monthMap = new Map<
    string,
    { orders: number; onTime: number; inFull: number; otif: number; freight: number }
  >();
  for (const order of filteredOrders) {
    const monthKey = order.Order_Date.slice(0, 7);
    const bucket = monthMap.get(monthKey) ?? {
      orders: 0,
      onTime: 0,
      inFull: 0,
      otif: 0,
      freight: 0,
    };
    const onTime = isOrderOnTime(order);
    const inFull = isOrderInFull(order);
    bucket.orders += 1;
    if (onTime) bucket.onTime += 1;
    if (inFull) bucket.inFull += 1;
    if (onTime && inFull) bucket.otif += 1;
    bucket.freight += order.Freight_Cost_INR;
    monthMap.set(monthKey, bucket);
  }

  const monthlyTrend: MonthlyTrendPoint[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, b]) => ({
      monthKey,
      monthLabel: formatMonthLabel(monthKey),
      orders: b.orders,
      onTimePct: b.orders > 0 ? (b.onTime / b.orders) * 100 : 0,
      inFullPct: b.orders > 0 ? (b.inFull / b.orders) * 100 : 0,
      otifPct: b.orders > 0 ? (b.otif / b.orders) * 100 : 0,
      freightInr: b.freight,
    }));

  // 4. Supplier Breakdown
  const supplierMap = new Map<
    string,
    {
      region: string;
      orders: number;
      otif: number;
      onTime: number;
      inFull: number;
      receivedQty: number;
      defectiveQty: number;
      orderValueInr: number;
      freightInr: number;
    }
  >();

  for (const order of filteredOrders) {
    const bucket = supplierMap.get(order.Supplier) ?? {
      region: order.Supplier_Region,
      orders: 0,
      otif: 0,
      onTime: 0,
      inFull: 0,
      receivedQty: 0,
      defectiveQty: 0,
      orderValueInr: 0,
      freightInr: 0,
    };
    const onTime = isOrderOnTime(order);
    const inFull = isOrderInFull(order);
    bucket.orders += 1;
    if (onTime) bucket.onTime += 1;
    if (inFull) bucket.inFull += 1;
    if (onTime && inFull) bucket.otif += 1;
    bucket.receivedQty += order.Received_Qty;
    bucket.defectiveQty += order.Defective_Qty;
    bucket.orderValueInr += order.Order_Value_INR;
    bucket.freightInr += order.Freight_Cost_INR;
    supplierMap.set(order.Supplier, bucket);
  }

  const supplierStats: SupplierStat[] = Array.from(supplierMap.entries()).map(([supplier, b]) => ({
    supplier,
    region: b.region,
    orders: b.orders,
    otifCount: b.otif,
    otifPct: b.orders > 0 ? (b.otif / b.orders) * 100 : 0,
    onTimePct: b.orders > 0 ? (b.onTime / b.orders) * 100 : 0,
    inFullPct: b.orders > 0 ? (b.inFull / b.orders) * 100 : 0,
    receivedQty: b.receivedQty,
    defectiveQty: b.defectiveQty,
    defectRatePct: b.receivedQty > 0 ? (b.defectiveQty / b.receivedQty) * 100 : 0,
    orderValueInr: b.orderValueInr,
    freightInr: b.freightInr,
  }));

  const supplierStatsByOtif = [...supplierStats].sort(
    (a, b) => a.otifPct - b.otifPct || a.supplier.localeCompare(b.supplier)
  );
  const supplierStatsByDefect = [...supplierStats].sort(
    (a, b) => b.defectRatePct - a.defectRatePct || a.supplier.localeCompare(b.supplier)
  );

  // 5. Transport Mode Breakdown
  const modeMap = new Map<
    string,
    {
      orders: number;
      otif: number;
      onTime: number;
      inFull: number;
      totalFreightInr: number;
      receivedQty: number;
      defectiveQty: number;
    }
  >();

  for (const order of filteredOrders) {
    const bucket = modeMap.get(order.Transport_Mode) ?? {
      orders: 0,
      otif: 0,
      onTime: 0,
      inFull: 0,
      totalFreightInr: 0,
      receivedQty: 0,
      defectiveQty: 0,
    };
    const onTime = isOrderOnTime(order);
    const inFull = isOrderInFull(order);
    bucket.orders += 1;
    if (onTime) bucket.onTime += 1;
    if (inFull) bucket.inFull += 1;
    if (onTime && inFull) bucket.otif += 1;
    bucket.totalFreightInr += order.Freight_Cost_INR;
    bucket.receivedQty += order.Received_Qty;
    bucket.defectiveQty += order.Defective_Qty;
    modeMap.set(order.Transport_Mode, bucket);
  }

  const transportModeStats: TransportModeStat[] = Array.from(modeMap.entries())
    .map(([mode, b]) => ({
      mode,
      orders: b.orders,
      otifCount: b.otif,
      otifPct: b.orders > 0 ? (b.otif / b.orders) * 100 : 0,
      onTimePct: b.orders > 0 ? (b.onTime / b.orders) * 100 : 0,
      inFullPct: b.orders > 0 ? (b.inFull / b.orders) * 100 : 0,
      totalFreightInr: b.totalFreightInr,
      avgFreightInr: b.orders > 0 ? b.totalFreightInr / b.orders : 0,
      defectRatePct: b.receivedQty > 0 ? (b.defectiveQty / b.receivedQty) * 100 : 0,
    }))
    .sort((a, b) => b.otifPct - a.otifPct);

  // 6. Delay Reasons (count of late orders Delay_Days > 0 by Delay_Reason)
  const reasonMap = new Map<string, { count: number; totalDelayDays: number }>();
  for (const order of filteredOrders) {
    if (order.Delay_Days > 0) {
      const reason = order.Delay_Reason?.trim() || 'Unspecified';
      const bucket = reasonMap.get(reason) ?? { count: 0, totalDelayDays: 0 };
      bucket.count += 1;
      bucket.totalDelayDays += order.Delay_Days;
      reasonMap.set(reason, bucket);
    }
  }

  const delayReasons: DelayReasonStat[] = Array.from(reasonMap.entries())
    .map(([reason, b]) => ({
      reason,
      count: b.count,
      shareOfLatePct: lateOrdersCount > 0 ? (b.count / lateOrdersCount) * 100 : 0,
      avgDelayDays: b.count > 0 ? b.totalDelayDays / b.count : 0,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));

  // 7. Dynamic Takeaways & Story Desk
  const takeaways = buildTakeaways(
    kpis,
    monthlyTrend,
    supplierStatsByOtif,
    supplierStatsByDefect,
    transportModeStats,
    delayReasons
  );

  const story = buildStoryReport(
    kpis,
    monthlyTrend,
    supplierStatsByOtif,
    supplierStatsByDefect,
    transportModeStats,
    delayReasons,
    inventoryAlerts,
    filters
  );

  return {
    filteredOrders,
    filteredInventory,
    kpis,
    monthlyTrend,
    supplierStatsByOtif,
    supplierStatsByDefect,
    transportModeStats,
    delayReasons,
    inventoryAlerts,
    takeaways,
    story,
  };
}

function buildTakeaways(
  kpis: KpiSummary,
  monthlyTrend: MonthlyTrendPoint[],
  supplierByOtif: SupplierStat[],
  supplierByDefect: SupplierStat[],
  modes: TransportModeStat[],
  delayReasons: DelayReasonStat[]
): ChartTakeaways {
  if (kpis.totalOrders === 0) {
    return {
      monthly: 'No orders match the current filter selection.',
      supplierOtif: 'No supplier orders available under the active filters.',
      transportMode: 'No transport mode records available under the active filters.',
      delayReasons: 'No late-order delay records available under the active filters.',
      supplierDefects: 'No defect records available under the active filters.',
    };
  }

  // Monthly takeaway
  let monthly = `Across ${monthlyTrend.length} active month(s), overall OTIF stands at ${formatPercent(kpis.otifPct)}.`;
  if (monthlyTrend.length >= 2) {
    const sortedByOtif = [...monthlyTrend].sort((a, b) => a.otifPct - b.otifPct);
    const lowMonth = sortedByOtif[0];
    const highMonth = sortedByOtif[sortedByOtif.length - 1];
    monthly = `OTIF dipped lowest in ${lowMonth.monthLabel} (${formatPercent(lowMonth.otifPct)}) and peaked in ${highMonth.monthLabel} (${formatPercent(highMonth.otifPct)}), tracking below In-Full (${formatPercent(kpis.inFullPct)}) because late arrivals drive most misses.`;
  }

  // Supplier OTIF takeaway
  let supplierOtif = `${supplierByOtif[0].supplier} records ${formatPercent(supplierByOtif[0].otifPct)} OTIF across ${formatCount(supplierByOtif[0].orders)} orders.`;
  if (supplierByOtif.length >= 2) {
    const lowest = supplierByOtif[0];
    const highest = supplierByOtif[supplierByOtif.length - 1];
    const gap = highest.otifPct - lowest.otifPct;
    supplierOtif = `${lowest.supplier} has the lowest OTIF at ${formatPercent(lowest.otifPct)} (${formatCount(lowest.orders)} orders), trailing ${highest.supplier} (${formatPercent(highest.otifPct)}, ${formatCount(highest.orders)} orders) by ${gap.toFixed(2)} percentage points.`;
  }

  // Transport mode takeaway
  let transportMode = `${modes[0].mode} averages ${formatPercent(modes[0].otifPct)} OTIF at ${formatINR(modes[0].avgFreightInr, 0)} average freight per order.`;
  if (modes.length >= 2) {
    const bestOtifMode = modes[0];
    const lowestOtifMode = modes[modes.length - 1];
    const highestCostMode = [...modes].sort((a, b) => b.avgFreightInr - a.avgFreightInr)[0];
    transportMode = `${bestOtifMode.mode} leads reliability at ${formatPercent(bestOtifMode.otifPct)} OTIF (${formatINR(bestOtifMode.avgFreightInr, 0)} avg freight), whereas ${lowestOtifMode.mode} shows ${formatPercent(lowestOtifMode.otifPct)} OTIF and ${highestCostMode.mode} carries the highest average freight (${formatINR(highestCostMode.avgFreightInr, 0)}/order).`;
  }

  // Delay reason takeaway
  let delayReasonsText = 'Zero late deliveries appear under the current filters.';
  if (delayReasons.length > 0) {
    const top = delayReasons[0];
    delayReasonsText = `"${top.reason}" is the most frequent recorded delay factor, appearing on ${formatCount(top.count)} of ${formatCount(kpis.lateOrdersCount)} late orders (${formatPercent(top.shareOfLatePct, 1)} of delays).`;
  }

  // Supplier defects takeaway
  let supplierDefects = `${supplierByDefect[0].supplier} shows a ${formatPercent(supplierByDefect[0].defectRatePct)} defect rate across ${formatCount(supplierByDefect[0].receivedQty)} received units.`;
  if (supplierByDefect.length >= 2) {
    const worstQuality = supplierByDefect[0];
    const bestQuality = supplierByDefect[supplierByDefect.length - 1];
    supplierDefects = `${worstQuality.supplier} exhibits the highest defect rate at ${formatPercent(worstQuality.defectRatePct)} (${formatCount(worstQuality.orders)} orders), compared with ${bestQuality.supplier} at ${formatPercent(bestQuality.defectRatePct)}.`;
  }

  return {
    monthly,
    supplierOtif,
    transportMode,
    delayReasons: delayReasonsText,
    supplierDefects,
  };
}

function buildStoryReport(
  kpis: KpiSummary,
  monthlyTrend: MonthlyTrendPoint[],
  supplierByOtif: SupplierStat[],
  supplierByDefect: SupplierStat[],
  modes: TransportModeStat[],
  delayReasons: DelayReasonStat[],
  inventoryAlerts: InventoryAlertRow[],
  filters: FilterState
): StoryReport {
  if (kpis.totalOrders === 0) {
    return {
      headline: 'No purchase orders match the selected filters',
      context: `Zero purchase orders matched the current filter selection, while ${formatCount(inventoryAlerts.length)} of ${formatCount(kpis.totalInventoryRows)} scoped inventory rows sit below reorder point.`,
      insight: 'Because no purchase orders remain in this filtered slice, supplier OTIF, transport mode, and delay patterns cannot be evaluated until filters are broadened.',
      actions: [
        {
          priority: 'P1',
          title: 'Reset or broaden order filters',
          rationale: 'Restore visibility across suppliers, warehouses, and categories before prioritising operational follow-ups.',
          kpiToMonitor: 'Total Filtered Orders & OTIF %',
        },
        {
          priority: 'P2',
          title: 'Review visible inventory reorder alerts',
          rationale:
            inventoryAlerts.length > 0
              ? `${formatCount(inventoryAlerts.length)} warehouse-product rows remain below reorder point in the selected warehouse/category scope.`
              : 'Confirm stock levels against reorder thresholds across all warehouses.',
          kpiToMonitor: 'Below-Reorder Alert Count',
        },
        {
          priority: 'P3',
          title: 'Validate active filter combinations',
          rationale: 'Verify whether selected supplier and category pairings supply those warehouses in the active workbook.',
          kpiToMonitor: 'On-Time % & In-Full %',
        },
      ],
    };
  }

  const weakestOtif = supplierByOtif[0];
  const strongestOtif = supplierByOtif[supplierByOtif.length - 1];
  const highestDefect = supplierByDefect[0];
  const lowestMode = modes[modes.length - 1];
  const highestMode = modes[0];
  const topReason = delayReasons[0];
  const topShortage = inventoryAlerts[0];

  const scopeLabel =
    filters.suppliers.length || filters.warehouses.length || filters.categories.length
      ? 'Filtered view'
      : 'Portfolio baseline';

  const headline =
    supplierByOtif.length >= 2 && weakestOtif.supplier !== highestDefect.supplier
      ? `${scopeLabel}: ${formatPercent(kpis.otifPct)} OTIF and ${formatPercent(kpis.defectRatePct)} defect rate — ${weakestOtif.supplier} lags delivery while ${highestDefect.supplier} leads defects`
      : `${scopeLabel}: ${formatPercent(kpis.otifPct)} OTIF across ${formatCount(kpis.totalOrders)} orders with ${formatCount(kpis.belowReorderCount)} stock alerts`;

  const context = `Across ${formatCount(kpis.totalOrders)} purchase orders totaling ${formatINR(kpis.totalOrderValueInr, 2)} in order value and ${formatINR(kpis.totalFreightInr, 0)} in freight, ${formatPercent(kpis.otifPct)} (${formatCount(kpis.otifCount)}) arrived OTIF. Schedule adherence is the tighter constraint: On-Time stands at ${formatPercent(kpis.onTimePct)} (${formatCount(kpis.onTimeCount)} orders), whereas In-Full reaches ${formatPercent(kpis.inFullPct)} (${formatCount(kpis.inFullCount)} orders). Quality tracking records ${formatCount(kpis.totalDefectiveQty)} defective units out of ${formatCount(kpis.totalReceivedQty)} received (${formatPercent(kpis.defectRatePct)}). In the scoped inventory snapshot, ${formatCount(kpis.belowReorderCount)} of ${formatCount(kpis.totalInventoryRows)} warehouse-SKU rows fall below their reorder point.`;

  const insightParts: string[] = [];

  if (supplierByOtif.length >= 2) {
    if (weakestOtif.supplier !== highestDefect.supplier) {
      insightParts.push(
        `Delivery reliability and defect risk concentrate in different suppliers: ${weakestOtif.supplier} shows the lowest OTIF at ${formatPercent(weakestOtif.otifPct)} (${formatCount(weakestOtif.orders)} orders) versus ${strongestOtif.supplier} at ${formatPercent(strongestOtif.otifPct)} (${formatCount(strongestOtif.orders)} orders), whereas ${highestDefect.supplier} records the highest defect rate at ${formatPercent(highestDefect.defectRatePct)} (${formatCount(highestDefect.orders)} orders).`
      );
    } else {
      insightParts.push(
        `${weakestOtif.supplier} shows both the lowest OTIF (${formatPercent(weakestOtif.otifPct)} across ${formatCount(weakestOtif.orders)} orders) and the highest defect rate (${formatPercent(highestDefect.defectRatePct)}), contrasting with ${strongestOtif.supplier} at ${formatPercent(strongestOtif.otifPct)} OTIF.`
      );
    }
  } else {
    insightParts.push(
      `${weakestOtif.supplier} records ${formatPercent(weakestOtif.otifPct)} OTIF and a ${formatPercent(weakestOtif.defectRatePct)} defect rate across ${formatCount(weakestOtif.orders)} orders.`
    );
  }

  if (modes.length >= 2) {
    insightParts.push(
      `By transport mode, ${lowestMode.mode} is associated with lower OTIF (${formatPercent(lowestMode.otifPct)}, ${formatINR(lowestMode.avgFreightInr, 0)} avg freight) than ${highestMode.mode} (${formatPercent(highestMode.otifPct)}, ${formatINR(highestMode.avgFreightInr, 0)} avg freight).`
    );
  }

  if (topReason) {
    insightParts.push(
      `Among ${formatCount(kpis.lateOrdersCount)} late orders, "${topReason.reason}" is the most frequent recorded delay factor (${formatCount(topReason.count)} orders, ${formatPercent(topReason.shareOfLatePct, 1)} of delays).`
    );
  }

  if (monthlyTrend.length >= 3) {
    const lowestMonth = [...monthlyTrend].sort((a, b) => a.otifPct - b.otifPct)[0];
    const latestMonth = monthlyTrend[monthlyTrend.length - 1];
    if (lowestMonth.monthKey !== latestMonth.monthKey) {
      insightParts.push(
        `Monthly OTIF touched a low in ${lowestMonth.monthLabel} (${formatPercent(lowestMonth.otifPct)}) before recovering to ${formatPercent(latestMonth.otifPct)} in ${latestMonth.monthLabel}.`
      );
    }
  }

  if (topShortage) {
    insightParts.push(
      `On inventory exposure, ${topShortage.Product} at ${topShortage.Warehouse} carries the largest shortfall (${formatCount(topShortage.shortageQty)} units below reorder point, ${topShortage.Lead_Time_Days}-day lead time).`
    );
  }

  const action1: StoryAction =
    modes.length >= 2
      ? {
          priority: 'P1',
          title: `Targeted schedule & mode review for ${weakestOtif.supplier} and ${lowestMode.mode} lanes`,
          rationale: `Focus planner check-ins on ${weakestOtif.supplier} (${formatPercent(weakestOtif.otifPct)} OTIF across ${formatCount(weakestOtif.orders)} orders) and ${lowestMode.mode} shipments (${formatPercent(lowestMode.otifPct)} OTIF at ${formatINR(lowestMode.avgFreightInr, 0)} avg freight)${topReason ? `, prioritising "${topReason.reason}" buffers (${formatCount(topReason.count)} late orders)` : ''}.`,
          kpiToMonitor: `${weakestOtif.supplier} OTIF %, ${lowestMode.mode} OTIF %, & On-Time %`,
        }
      : {
          priority: 'P1',
          title: `Review lead-time buffers on late-delivery drivers`,
          rationale: topReason
            ? `Address "${topReason.reason}" (${formatCount(topReason.count)} late orders) with tightened promise dates and pre-dispatch milestones for ${weakestOtif.supplier}.`
            : `Maintain promise-date compliance across ${weakestOtif.supplier} orders.`,
          kpiToMonitor: `On-Time % & OTIF % (${weakestOtif.supplier})`,
        };

  const action2: StoryAction = {
    priority: 'P2',
    title: `Tighten incoming quality inspection for ${highestDefect.supplier}`,
    rationale: `${highestDefect.supplier} carries the highest defect rate in view at ${formatPercent(highestDefect.defectRatePct)} (${formatCount(highestDefect.defectiveQty)} defective of ${formatCount(highestDefect.receivedQty)} received units vs ${formatPercent(kpis.defectRatePct)} overall). Require pre-shipment inspection gates before raising volume.`,
    kpiToMonitor: `${highestDefect.supplier} Defect Rate % & Overall Defect Rate %`,
  };

  const action3: StoryAction = topShortage
    ? {
        priority: 'P3',
        title: `Expedite replenishment for ${formatCount(inventoryAlerts.length)} below-reorder SKU-warehouse pairs`,
        rationale: `Prioritise ${topShortage.Product} at ${topShortage.Warehouse} (${formatCount(topShortage.shortageQty)} units short, ${topShortage.Lead_Time_Days}-day lead time) and the remaining ${Math.max(0, inventoryAlerts.length - 1)} alert row(s) using reliable ${highestMode.mode} or ${strongestOtif.supplier} capacity where eligible.`,
        kpiToMonitor: `Below-Reorder Alert Count & Shortage Quantity (${formatINRCompact(kpis.totalFreightInr)} freight watch)`,
      }
    : {
        priority: 'P3',
        title: `Maintain safety-stock alignment against lead-time variability`,
        rationale: `Zero rows in the active warehouse/category scope currently sit below reorder point; keep weekly reorder-point checks synchronized with supplier lead times.`,
        kpiToMonitor: `Below-Reorder Alert Count & Safety Stock Coverage`,
      };

  return {
    headline,
    context,
    insight: insightParts.join(' '),
    actions: [action1, action2, action3],
  };
}
