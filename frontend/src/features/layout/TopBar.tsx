import { memo } from 'react';
import { Compass, Info } from 'lucide-react';

interface TopBarProps {
  onOpenPolicy: () => void;
  onResetHome: () => void;
}

export const TopBar = memo(function TopBar({ onOpenPolicy, onResetHome }: TopBarProps) {
  return (
    <header className="h-[46px] bg-white border-b border-slate-200/80 px-4 flex items-center justify-between gap-4 relative z-40">
      {/* Brand Wordmark (clicking resets to home discovery state) */}
      <button
        type="button"
        onClick={onResetHome}
        className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
      >
        <div className="w-7 h-7 rounded-lg bg-[#0b4f56] text-white grid place-items-center shadow-[0_2px_6px_rgba(11,79,86,0.24)] group-hover:bg-[#083c42] transition">
          <Compass className="w-3.5 h-3.5" strokeWidth={2.2} />
        </div>
        <div className="leading-tight">
          <span className="font-bold text-[14px] tracking-[-0.025em] text-[#0f1722] group-hover:text-[#0b4f56] transition block">
            RouteWise
          </span>
          <span className="text-[10px] font-medium text-slate-500 block">
            Perencana Rute &amp; Biaya Perjalanan Indonesia
          </span>
        </div>
      </button>

      {/* Single Clear User-Facing Guide Button (zero developer/debug clutter) */}
      <button
        type="button"
        onClick={onOpenPolicy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-slate-700 transition cursor-pointer shrink-0"
      >
        <Info className="w-3.5 h-3.5 text-[#0b4f56]" />
        <span>Panduan Tarif</span>
      </button>
    </header>
  );
});
