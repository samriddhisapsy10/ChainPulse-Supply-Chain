import * as XLSX from 'xlsx';
import type { InventoryRow, PurchaseOrder, SupplyChainDataset } from '../types/supplyChain';

const REQUIRED_PO_COLUMNS = [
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
] as const;

const REQUIRED_INVENTORY_COLUMNS = [
  'Warehouse',
  'Category',
  'Product',
  'Stock_On_Hand',
  'Avg_Daily_Demand',
  'Lead_Time_Days',
  'Safety_Stock',
  'Reorder_Point',
] as const;

export type ExcelParseResult =
  | { ok: true; dataset: SupplyChainDataset }
  | { ok: false; error: string };

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function normalizeDateValue(raw: unknown, fieldName: string, rowNum: number): string {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = pad2(raw.getMonth() + 1);
    const d = pad2(raw.getDate());
    return `${y}-${m}-${d}`;
  }

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
    }
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
    const parsedDate = new Date(trimmed);
    if (!Number.isNaN(parsedDate.getTime())) {
      const y = parsedDate.getFullYear();
      const m = pad2(parsedDate.getMonth() + 1);
      const d = pad2(parsedDate.getDate());
      return `${y}-${m}-${d}`;
    }
  }

  throw new Error(`Invalid date in Purchase_Orders row ${rowNum} column "${fieldName}".`);
}

function normalizeStringValue(raw: unknown, fieldName: string, sheetName: string, rowNum: number): string {
  if (raw === null || raw === undefined) {
    throw new Error(`Missing value in ${sheetName} row ${rowNum} column "${fieldName}".`);
  }
  const str = String(raw).trim();
  if (!str) {
    throw new Error(`Empty value in ${sheetName} row ${rowNum} column "${fieldName}".`);
  }
  return str;
}

function normalizeNumberValue(raw: unknown, fieldName: string, sheetName: string, rowNum: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[₹,\s]/g, '').trim();
    if (cleaned !== '') {
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  throw new Error(`Invalid numeric value in ${sheetName} row ${rowNum} column "${fieldName}".`);
}

function normalizeOptionalReason(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'none' || trimmed === '-') {
    return null;
  }
  return trimmed;
}

function getSheetHeaders(sheet: XLSX.WorkSheet): string[] {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false });
  if (matrix.length === 0 || !Array.isArray(matrix[0])) return [];
  return matrix[0].map((cell) => String(cell ?? '').trim());
}

function normalizeRecordKeys(rawRow: Record<string, unknown>): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawRow)) {
    normalized[key.trim()] = value;
  }
  return normalized;
}

export function parseSupplyChainWorkbook(buffer: ArrayBuffer, fileName: string): ExcelParseResult {
  try {
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

    const missingSheets: string[] = [];
    if (!workbook.Sheets['Purchase_Orders']) missingSheets.push('Purchase_Orders');
    if (!workbook.Sheets['Inventory']) missingSheets.push('Inventory');

    if (missingSheets.length > 0) {
      return {
        ok: false,
        error: `Missing required sheet(s): ${missingSheets.join(', ')}. Expected both "Purchase_Orders" and "Inventory" tabs.`,
      };
    }

    const poSheet = workbook.Sheets['Purchase_Orders'];
    const invSheet = workbook.Sheets['Inventory'];

    const poHeaders = new Set(getSheetHeaders(poSheet));
    const missingPoCols = REQUIRED_PO_COLUMNS.filter((col) => !poHeaders.has(col));
    if (missingPoCols.length > 0) {
      return {
        ok: false,
        error: `Purchase_Orders is missing required column(s): ${missingPoCols.join(', ')}.`,
      };
    }

    const invHeaders = new Set(getSheetHeaders(invSheet));
    const missingInvCols = REQUIRED_INVENTORY_COLUMNS.filter((col) => !invHeaders.has(col));
    if (missingInvCols.length > 0) {
      return {
        ok: false,
        error: `Inventory is missing required column(s): ${missingInvCols.join(', ')}.`,
      };
    }

    const rawPoRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(poSheet, { defval: null });
    const rawInvRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(invSheet, { defval: null });

    if (rawPoRows.length === 0) {
      return { ok: false, error: 'The "Purchase_Orders" sheet contains no data rows.' };
    }
    if (rawInvRows.length === 0) {
      return { ok: false, error: 'The "Inventory" sheet contains no data rows.' };
    }

    const purchaseOrders: PurchaseOrder[] = rawPoRows.map((row, idx) => {
      const r = normalizeRecordKeys(row);
      const rowNum = idx + 2;
      return {
        PO_ID: normalizeStringValue(r.PO_ID, 'PO_ID', 'Purchase_Orders', rowNum),
        Order_Date: normalizeDateValue(r.Order_Date, 'Order_Date', rowNum),
        Supplier: normalizeStringValue(r.Supplier, 'Supplier', 'Purchase_Orders', rowNum),
        Supplier_Region: normalizeStringValue(r.Supplier_Region, 'Supplier_Region', 'Purchase_Orders', rowNum),
        Category: normalizeStringValue(r.Category, 'Category', 'Purchase_Orders', rowNum),
        Product: normalizeStringValue(r.Product, 'Product', 'Purchase_Orders', rowNum),
        Warehouse: normalizeStringValue(r.Warehouse, 'Warehouse', 'Purchase_Orders', rowNum),
        Transport_Mode: normalizeStringValue(r.Transport_Mode, 'Transport_Mode', 'Purchase_Orders', rowNum),
        Ordered_Qty: normalizeNumberValue(r.Ordered_Qty, 'Ordered_Qty', 'Purchase_Orders', rowNum),
        Unit_Cost_INR: normalizeNumberValue(r.Unit_Cost_INR, 'Unit_Cost_INR', 'Purchase_Orders', rowNum),
        Order_Value_INR: normalizeNumberValue(r.Order_Value_INR, 'Order_Value_INR', 'Purchase_Orders', rowNum),
        Freight_Cost_INR: normalizeNumberValue(r.Freight_Cost_INR, 'Freight_Cost_INR', 'Purchase_Orders', rowNum),
        Promised_Date: normalizeDateValue(r.Promised_Date, 'Promised_Date', rowNum),
        Delivery_Date: normalizeDateValue(r.Delivery_Date, 'Delivery_Date', rowNum),
        Delay_Days: normalizeNumberValue(r.Delay_Days, 'Delay_Days', 'Purchase_Orders', rowNum),
        Received_Qty: normalizeNumberValue(r.Received_Qty, 'Received_Qty', 'Purchase_Orders', rowNum),
        Defective_Qty: normalizeNumberValue(r.Defective_Qty, 'Defective_Qty', 'Purchase_Orders', rowNum),
        Delay_Reason: normalizeOptionalReason(r.Delay_Reason),
      };
    });

    const inventory: InventoryRow[] = rawInvRows.map((row, idx) => {
      const r = normalizeRecordKeys(row);
      const rowNum = idx + 2;
      return {
        Warehouse: normalizeStringValue(r.Warehouse, 'Warehouse', 'Inventory', rowNum),
        Category: normalizeStringValue(r.Category, 'Category', 'Inventory', rowNum),
        Product: normalizeStringValue(r.Product, 'Product', 'Inventory', rowNum),
        Stock_On_Hand: normalizeNumberValue(r.Stock_On_Hand, 'Stock_On_Hand', 'Inventory', rowNum),
        Avg_Daily_Demand: normalizeNumberValue(r.Avg_Daily_Demand, 'Avg_Daily_Demand', 'Inventory', rowNum),
        Lead_Time_Days: normalizeNumberValue(r.Lead_Time_Days, 'Lead_Time_Days', 'Inventory', rowNum),
        Safety_Stock: normalizeNumberValue(r.Safety_Stock, 'Safety_Stock', 'Inventory', rowNum),
        Reorder_Point: normalizeNumberValue(r.Reorder_Point, 'Reorder_Point', 'Inventory', rowNum),
      };
    });

    return {
      ok: true,
      dataset: {
        source: fileName,
        isBuiltin: false,
        notes: [
          `Uploaded workbook: ${fileName}`,
          `${purchaseOrders.length} purchase orders and ${inventory.length} inventory rows validated.`,
        ],
        purchaseOrders,
        inventory,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to read workbook.';
    return {
      ok: false,
      error: `Workbook validation failed: ${message}`,
    };
  }
}
