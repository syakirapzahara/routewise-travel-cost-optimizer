import { X } from 'lucide-react';
import { QualityBadge } from '../../components/QualityBadge';
import { DATA_QUALITY_INFO } from '../../config/transitConfig';
import type { DataQuality } from '../../types/transit';

interface DataPolicyModalProps {
  open: boolean;
  onClose: () => void;
}

const QUALITIES: DataQuality[] = ['Verified', 'Estimated', 'Unavailable'];

export function DataPolicyModal({ open, onClose }: DataPolicyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-2xl bg-white border border-slate-900/10 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.22)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d5259]">
              Prinsip Data Jujur
            </span>
            <h2 className="text-[18px] font-bold text-[#111922] mt-0.5">
              Kebijakan Kualitas Harga &amp; Waktu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-[13.5px] text-slate-600 leading-relaxed">
            RouteWise tidak pernah mengarang angka dan menampilkannya sebagai harga pasti. Total
            waktu juga sudah memasukkan estimasi waktu tunggu/boarding antar moda secara transparan.
          </p>

          <div className="divide-y divide-slate-100">
            {QUALITIES.map((q) => (
              <div key={q} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3.5">
                <div className="w-[100px] shrink-0 pt-0.5">
                  <QualityBadge quality={q} />
                </div>
                <p className="text-[13px] text-slate-700 leading-relaxed">
                  {DATA_QUALITY_INFO[q].desc}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-[12.5px] text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Aturan Rute Keseluruhan:</strong> Nilai{' '}
            <code className="font-mono text-[11.5px] bg-white px-1.5 py-0.5 rounded border border-slate-200">
              OverallQuality
            </code>{' '}
            selalu mengikuti segmen dengan tingkat kepercayaan terendah.
          </div>
        </div>
      </div>
    </div>
  );
}
