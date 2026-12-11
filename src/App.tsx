import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { AuthControl } from './components/AuthControl';
import { ChartsSection } from './components/ChartsSection';
import { InventoryAlertsSection } from './components/InventoryAlertsSection';
import { KpiStrip } from './components/KpiStrip';
import { LoginScreen } from './components/LoginScreen';
import { MultiSelectDropdown } from './components/MultiSelectDropdown';
import { OrdersTableSection } from './components/OrdersTableSection';
import { StoryPanel } from './components/StoryPanel';
import { useAuth } from './context/AuthContext';
import type { FilterState, InventoryRow, PurchaseOrder, SupplyChainDataset } from './types/supplyChain';
import { computeDashboard, extractFilterOptions } from './utils/analytics';
import { parseSupplyChainWorkbook } from './utils/excelParser';
import { exportFilteredOrdersCsv, exportStoryBriefTxt } from './utils/exporters';
import { formatCount } from './utils/formatters';

interface BuiltinJsonPayload {
  source: string;
  notes?: string[];
  purchaseOrders: PurchaseOrder[];
  inventory: InventoryRow[];
}

interface UploadNotice {
  type: 'success' | 'error';
  message: string;
}

const EMPTY_FILTERS: FilterState = {
  suppliers: [],
  warehouses: [],
  categories: [],
};

const BUILTIN_DATA_URL = '/assets/aistudio/chainpulse_builtin_data_bd70a717.json';

export function App() {
  const [builtinDataset, setBuiltinDataset] = useState<SupplyChainDataset | null>(null);
  const [activeDataset, setActiveDataset] = useState<SupplyChainDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [uploadNotice, setUploadNotice] = useState<UploadNotice | null>(null);
  const [parsingFile, setParsingFile] = useState(false);

  const { user, authLoading, authError, clearAuthError } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadBuiltinDataset = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(BUILTIN_DATA_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const raw = (await response.json()) as BuiltinJsonPayload;
      const dataset: SupplyChainDataset = {
        source: raw.source || 'Supply_Chain_Dataset.xlsx',
        isBuiltin: true,
        notes: raw.notes ?? [],
        purchaseOrders: raw.purchaseOrders,
        inventory: raw.inventory,
      };
      setBuiltinDataset(dataset);
      setActiveDataset(dataset);
      setFilters(EMPTY_FILTERS);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load built-in dataset.';
      setLoadError(`Could not load the built-in classroom dataset (${message}).`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      document.title = 'Sign In | ChainPulse: Supply Chain Story Desk';
      setBuiltinDataset(null);
      setActiveDataset(null);
      setFilters(EMPTY_FILTERS);
      setUploadNotice(null);
      setLoadError(null);
      setLoading(true);
      return;
    }
    document.title = 'ChainPulse: Supply Chain Story Desk';
    void loadBuiltinDataset();
  }, [authLoading, user, loadBuiltinDataset]);

  const filterOptions = useMemo(() => {
    if (!activeDataset) {
      return { suppliers: [], warehouses: [], categories: [] };
    }
    return extractFilterOptions(activeDataset);
  }, [activeDataset]);

  const dashboard = useMemo(() => {
    if (!activeDataset) return null;
    return computeDashboard(activeDataset, filters);
  }, [activeDataset, filters]);

  const hasActiveFilters =
    filters.suppliers.length > 0 ||
    filters.warehouses.length > 0 ||
    filters.categories.length > 0;

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
  };

  const handleResetToBuiltin = () => {
    if (!builtinDataset) return;
    setActiveDataset(builtinDataset);
    setFilters(EMPTY_FILTERS);
    setUploadNotice({
      type: 'success',
      message: `Restored built-in dataset (${builtinDataset.source}, ${formatCount(builtinDataset.purchaseOrders.length)} orders).`,
    });
  };

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleWorkbookUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.xlsx') && !lowerName.endsWith('.xls')) {
      setUploadNotice({
        type: 'error',
        message: 'Unsupported file format. Please upload an Excel workbook (.xlsx or .xls).',
      });
      return;
    }

    setParsingFile(true);
    try {
      const buffer = await file.arrayBuffer();
      const result = parseSupplyChainWorkbook(buffer, file.name);
      if (!result.ok) {
        setUploadNotice({ type: 'error', message: result.error });
      } else {
        setActiveDataset(result.dataset);
        setFilters(EMPTY_FILTERS);
        setUploadNotice({
          type: 'success',
          message: `Loaded "${file.name}" (${formatCount(result.dataset.purchaseOrders.length)} purchase orders, ${formatCount(result.dataset.inventory.length)} inventory rows).`,
        });
      }
    } catch {
      setUploadNotice({
        type: 'error',
        message: 'Failed to read the selected Excel file. Please verify the file is not corrupted.',
      });
    } finally {
      setParsingFile(false);
    }
  };

  if (authLoading) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-slate-700"
        aria-busy="true"
        aria-label="Checking authentication status"
      >
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F2744] text-white">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M3 12h4l3-7 4 14 3-7h4" />
            </svg>
          </div>
          <p className="mt-4 font-display text-base font-bold text-slate-900">ChainPulse</p>
          <p className="mt-1 text-xs text-slate-500">
            Checking Firebase authentication session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleWorkbookUpload}
        className="hidden"
        aria-label="Upload Excel workbook"
      />

      {/* 3-Zone Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#overview" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2744] text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4.5 w-4.5"
                aria-hidden="true"
              >
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#0F2744]">
              ChainPulse
            </span>
          </a>

          <nav
            aria-label="Dashboard sections"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
          >
            <a href="#overview" className="whitespace-nowrap transition-colors hover:text-slate-900">
              Overview
            </a>
            <a
              href="#story-desk"
              className="whitespace-nowrap transition-colors hover:text-slate-900"
            >
              Story Desk
            </a>
            <a href="#analytics" className="whitespace-nowrap transition-colors hover:text-slate-900">
              Charts
            </a>
            <a href="#inventory" className="whitespace-nowrap transition-colors hover:text-slate-900">
              Inventory
            </a>
            <a href="#orders" className="whitespace-nowrap transition-colors hover:text-slate-900">
              Orders
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <AuthControl />
            <button
              type="button"
              onClick={triggerFilePicker}
              disabled={parsingFile}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#0F2744] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#183861] focus:outline-none focus:ring-2 focus:ring-teal-600/40 disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              {parsingFile ? 'Parsing workbook...' : 'Upload Excel workbook'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {authError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-xs text-red-900"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <p className="leading-relaxed">{authError}</p>
            </div>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="Dismiss authentication error"
              className="rounded p-0.5 text-red-700 hover:bg-red-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {/* Workspace Title & Dataset Command Strip */}
        <section
          id="overview"
          className="rounded-xl border border-slate-200 bg-white px-6 py-5"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
                ChainPulse – Supply Chain Story Desk
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Turn operational data into decisions
              </p>
              {activeDataset && dashboard && (
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-teal-700" />
                    {activeDataset.isBuiltin ? 'Built-in dataset' : 'Uploaded workbook'}
                  </span>
                  <span>·</span>
                  <span className="font-mono">{activeDataset.source}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums text-slate-700">
                    {formatCount(dashboard.kpis.totalOrders)} of{' '}
                    {formatCount(activeDataset.purchaseOrders.length)} orders active
                  </span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">
                    {formatCount(activeDataset.inventory.length)} inventory snapshot rows
                  </span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleResetToBuiltin}
                disabled={!activeDataset || activeDataset.isBuiltin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to built-in dataset
              </button>

              <button
                type="button"
                onClick={() => {
                  if (dashboard && activeDataset) {
                    exportFilteredOrdersCsv(dashboard.filteredOrders, activeDataset.source);
                  }
                }}
                disabled={!dashboard || dashboard.filteredOrders.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5" />
                Export Orders (.csv)
              </button>

              <button
                type="button"
                onClick={() => {
                  if (dashboard && activeDataset) {
                    exportStoryBriefTxt(
                      dashboard.story,
                      dashboard.kpis,
                      dashboard.inventoryAlerts,
                      filters,
                      activeDataset.source
                    );
                  }
                }}
                disabled={!dashboard}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5" />
                Export Story (.txt)
              </button>
            </div>
          </div>

          {uploadNotice && (
            <div
              role="status"
              className={`mt-4 flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
                uploadNotice.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2">
                {uploadNotice.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                )}
                <p className="leading-relaxed">{uploadNotice.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setUploadNotice(null)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-slate-500 hover:bg-white/60 hover:text-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Filters Row */}
          {activeDataset && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-end gap-4">
                <MultiSelectDropdown
                  label="Supplier (Orders)"
                  options={filterOptions.suppliers}
                  selected={filters.suppliers}
                  onChange={(suppliers) => setFilters((prev) => ({ ...prev, suppliers }))}
                  allLabel="All Suppliers"
                />
                <MultiSelectDropdown
                  label="Warehouse"
                  options={filterOptions.warehouses}
                  selected={filters.warehouses}
                  onChange={(warehouses) => setFilters((prev) => ({ ...prev, warehouses }))}
                  allLabel="All Warehouses"
                />
                <MultiSelectDropdown
                  label="Category"
                  options={filterOptions.categories}
                  selected={filters.categories}
                  onChange={(categories) => setFilters((prev) => ({ ...prev, categories }))}
                  allLabel="All Categories"
                />
                <div className="flex items-center gap-3 pb-0.5">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    disabled={!hasActiveFilters}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset filters
                  </button>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Supplier selection filters order KPIs, charts, story insights, and the order explorer. Warehouse and Category filter both order analytics and Inventory Alerts.
              </p>
            </div>
          )}
        </section>

        {/* Loading / Error / Populated States */}
        {loading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard data">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-red-800">{loadError}</p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => void loadBuiltinDataset()}
                className="rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#183861]"
              >
                Retry built-in dataset
              </button>
              <button
                type="button"
                onClick={triggerFilePicker}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Upload Excel workbook
              </button>
            </div>
          </div>
        ) : dashboard && activeDataset ? (
          <>
            <KpiStrip kpis={dashboard.kpis} />

            <StoryPanel
              story={dashboard.story}
              onExportStory={() =>
                exportStoryBriefTxt(
                  dashboard.story,
                  dashboard.kpis,
                  dashboard.inventoryAlerts,
                  filters,
                  activeDataset.source
                )
              }
            />

            <ChartsSection
              monthlyTrend={dashboard.monthlyTrend}
              supplierStatsByOtif={dashboard.supplierStatsByOtif}
              supplierStatsByDefect={dashboard.supplierStatsByDefect}
              transportModeStats={dashboard.transportModeStats}
              delayReasons={dashboard.delayReasons}
              takeaways={dashboard.takeaways}
              onResetFilters={handleResetFilters}
            />

            <InventoryAlertsSection
              alerts={dashboard.inventoryAlerts}
              totalInventoryRows={dashboard.kpis.totalInventoryRows}
              hasSupplierFilter={filters.suppliers.length > 0}
            />

            <OrdersTableSection
              orders={dashboard.filteredOrders}
              onExportCsv={() =>
                exportFilteredOrdersCsv(dashboard.filteredOrders, activeDataset.source)
              }
              onResetFilters={handleResetFilters}
              hasActiveFilters={hasActiveFilters}
            />
          </>
        ) : null}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        Academic project | Synthetic classroom dataset | Storytelling with Data
      </footer>
    </div>
  );
}

export default App;
