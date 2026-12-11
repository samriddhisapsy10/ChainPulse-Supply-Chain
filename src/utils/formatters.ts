const inrTwoDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrZeroDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const countFormatter = new Intl.NumberFormat('en-US');

export function formatINR(value: number, decimals: 0 | 2 = 2): string {
  if (!Number.isFinite(value)) return decimals === 0 ? '₹0' : '₹0.00';
  return decimals === 0
    ? inrZeroDecimalFormatter.format(value)
    : inrTwoDecimalFormatter.format(value);
}

export function formatINRCompact(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  const abs = Math.abs(value);
  if (abs >= 1e7) {
    return `₹${(value / 1e7).toFixed(2)} Cr`;
  }
  if (abs >= 1e5) {
    return `₹${(value / 1e5).toFixed(2)} L`;
  }
  if (abs >= 1e3) {
    return `₹${(value / 1e3).toFixed(1)}k`;
  }
  return formatINR(value, 0);
}

export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0.00%';
  return `${value.toFixed(decimals)}%`;
}

export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return countFormatter.format(Math.round(value));
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatMonthLabel(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const name = SHORT_MONTHS[monthIdx];
  if (!name) return monthKey;
  return `${name} ${year}`;
}
