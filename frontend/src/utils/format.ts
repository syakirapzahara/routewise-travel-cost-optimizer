export function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return 'N/A';
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatShortRupiah(amount: number): string {
  const n = Math.round(amount || 0);
  if (n >= 1_000_000) {
    const jt = n / 1_000_000;
    return `Rp ${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(2).replace(/0$/, '')} jt`;
  }
  if (n >= 1_000) return `Rp ${Math.round(n / 1_000)}rb`;
  return `Rp ${n}`;
}

export function formatFareRange(minAmount: number, maxAmount?: number | null): string {
  const minVal = Math.round(minAmount || 0);
  const maxVal = Math.round(maxAmount ?? minVal);
  if (maxVal <= minVal) return formatRupiah(minVal);
  return `${formatShortRupiah(minVal)} – ${formatShortRupiah(maxVal).replace(/^Rp\s*/, '')}`;
}

export function formatDuration(totalMinutes: number): string {
  const mins = Math.round(totalMinutes || 0);
  if (mins < 60) return `${mins} mnt`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} jam` : `${h}j ${m}m`;
}
