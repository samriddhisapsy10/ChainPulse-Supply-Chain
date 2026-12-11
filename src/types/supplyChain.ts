export interface PurchaseOrder {
  PO_ID: string;
  Order_Date: string;
  Supplier: string;
  Supplier_Region: string;
  Category: string;
  Product: string;
  Warehouse: string;
  Transport_Mode: string;
  Ordered_Qty: number;
  Unit_Cost_INR: number;
  Order_Value_INR: number;
  Freight_Cost_INR: number;
  Promised_Date: string;
  Delivery_Date: string;
  Delay_Days: number;
  Received_Qty: number;
  Defective_Qty: number;
  Delay_Reason: string | null;
}

export interface InventoryRow {
  Warehouse: string;
  Category: string;
  Product: string;
  Stock_On_Hand: number;
  Avg_Daily_Demand: number;
  Lead_Time_Days: number;
  Safety_Stock: number;
  Reorder_Point: number;
}

export interface SupplyChainDataset {
  source: string;
  isBuiltin: boolean;
  notes: string[];
  purchaseOrders: PurchaseOrder[];
  inventory: InventoryRow[];
}

export interface FilterState {
  suppliers: string[];
  warehouses: string[];
  categories: string[];
}

export interface FilterOptions {
  suppliers: string[];
  warehouses: string[];
  categories: string[];
}

export interface KpiSummary {
  totalOrders: number;
  onTimeCount: number;
  onTimePct: number;
  inFullCount: number;
  inFullPct: number;
  otifCount: number;
  otifPct: number;
  totalOrderedQty: number;
  totalReceivedQty: number;
  totalDefectiveQty: number;
  defectRatePct: number;
  totalOrderValueInr: number;
  totalFreightInr: number;
  lateOrdersCount: number;
  belowReorderCount: number;
  totalInventoryRows: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  monthLabel: string;
  orders: number;
  onTimePct: number;
  inFullPct: number;
  otifPct: number;
  freightInr: number;
}

export interface SupplierStat {
  supplier: string;
  region: string;
  orders: number;
  otifCount: number;
  otifPct: number;
  onTimePct: number;
  inFullPct: number;
  receivedQty: number;
  defectiveQty: number;
  defectRatePct: number;
  orderValueInr: number;
  freightInr: number;
}

export interface TransportModeStat {
  mode: string;
  orders: number;
  otifCount: number;
  otifPct: number;
  onTimePct: number;
  inFullPct: number;
  totalFreightInr: number;
  avgFreightInr: number;
  defectRatePct: number;
}

export interface DelayReasonStat {
  reason: string;
  count: number;
  shareOfLatePct: number;
  avgDelayDays: number;
}

export interface InventoryAlertRow extends InventoryRow {
  shortageQty: number;
  daysOfCover: number;
  isTopShortage: boolean;
}

export interface StoryAction {
  priority: 'P1' | 'P2' | 'P3';
  title: string;
  rationale: string;
  kpiToMonitor: string;
}

export interface StoryReport {
  headline: string;
  context: string;
  insight: string;
  actions: [StoryAction, StoryAction, StoryAction];
}

export interface ChartTakeaways {
  monthly: string;
  supplierOtif: string;
  transportMode: string;
  delayReasons: string;
  supplierDefects: string;
}

export interface ComputedDashboard {
  filteredOrders: PurchaseOrder[];
  filteredInventory: InventoryRow[];
  kpis: KpiSummary;
  monthlyTrend: MonthlyTrendPoint[];
  supplierStatsByOtif: SupplierStat[];
  supplierStatsByDefect: SupplierStat[];
  transportModeStats: TransportModeStat[];
  delayReasons: DelayReasonStat[];
  inventoryAlerts: InventoryAlertRow[];
  takeaways: ChartTakeaways;
  story: StoryReport;
}
