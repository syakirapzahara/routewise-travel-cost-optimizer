import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Clock, X } from 'lucide-react';

interface DataPolicyModalProps {
  open: boolean;
  onClose: () => void;
}

export function DataPolicyModal({ open, onClose }: DataPolicyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="panduan-tarif-title"
      className="fixed inset-0 z-[2000] bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-2xl bg-white border border-slate-200 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.22)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#0b4f56]">
              Transparansi Biaya
            </span>
            <h2 id="panduan-tarif-title" className="text-[16.5px] font-bold text-[#0f1722] mt-0.5">
              Cara Membaca Estimasi Tarif &amp; Waktu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan tarif"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3.5 text-[12.5px] text-slate-600 leading-relaxed">
          <p>
            Harga transportasi di Indonesia bisa berubah drastis saat hujan, jam sibuk, atau libur
            panjang. Karena itu RouteWise menampilkan{' '}
            <strong className="text-[#0f1722]">kisaran normal hingga skenario ramai</strong> agar
            Anda tidak kaget saat di lapangan.
          </p>

          <div className="space-y-2.5">
            <div className="rounded-xl bg-[#eef8f2] border border-[#cdebd9] p-3 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#136841] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#104e32]">Tarif Tetap Resmi</div>
                <p className="text-[11.5px] text-[#1c5e3f] mt-0.5">
                  Berlaku untuk TransJakarta (Rp 3.500 terintegrasi), MRT, KRL/Commuter Line, KA
                  Bandara, kapal feri ASDP, dan kereta PSO (catatan: kuota tiket PSO cepat habis
                  saat akhir pekan).
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#fef8ec] border border-[#f2dfb5] p-3 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#9a6307] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#7c4d03]">Harga Dinamis (Skenario Ramai / Surge)</div>
                <p className="text-[11.5px] text-[#84550a] mt-0.5">
                  Ojek Online (GoRide/GrabBike) bisa naik hingga +55% saat hujan/jam sibuk. Kereta
                  komersial KAI, Whoosh, Shuttle, Bus AKAP, dan Pesawat bisa naik 25%–65% saat akhir
                  pekan atau pesan mendadak.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#0b4f56] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#0f1722]">Waktu Tempuh Realistis</div>
                <p className="text-[11.5px] text-slate-600 mt-0.5">
                  Total durasi sudah memasukkan jarak jalan riil (OSRM) serta waktu tunggu/boarding
                  antar moda (5 mnt MRT hingga 75 mnt check-in pesawat).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
