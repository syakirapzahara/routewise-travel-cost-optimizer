import { useEffect, useRef, useState } from 'react';
import { Compass, Settings2, ShieldCheck } from 'lucide-react';
import type { ConnectionMode } from '../../services/routeWiseApi';

interface TopBarProps {
  connectionMode: ConnectionMode;
  apiBaseUrl: string;
  apiError: string | null;
  onReconnect: (url: string) => void;
  onUsePreview: () => void;
  onOpenPolicy: () => void;
  onResetHome: () => void;
}

export function TopBar({
  connectionMode,
  apiBaseUrl,
  apiError,
  onReconnect,
  onUsePreview,
  onOpenPolicy,
  onResetHome,
}: TopBarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUrlInput(apiBaseUrl);
  }, [apiBaseUrl]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    }
    if (settingsOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [settingsOpen]);

  return (
    <header className="h-[44px] bg-white border-b border-slate-900/[0.08] px-4 flex items-center justify-between gap-4 relative z-40 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Brand Wordmark (clicking resets to home discovery state) */}
      <button
        type="button"
        onClick={onResetHome}
        className="flex items-center gap-2 text-left cursor-pointer group shrink-0"
      >
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#126972] to-[#093d43] text-white grid place-items-center shadow-[0_2px_5px_rgba(13,82,89,0.22)]">
          <Compass className="w-3.5 h-3.5" strokeWidth={2.2} />
        </div>
        <div className="leading-tight">
          <span className="font-bold text-[13.5px] tracking-[-0.025em] text-[#111922] group-hover:text-[#0d5259] transition block">
            RouteWise
          </span>
          <span className="text-[9.5px] font-medium text-slate-500 block">
            Perencana Rute Multimodal Indonesia
          </span>
        </div>
      </button>

      {/* Clean Minimal Right Actions (Zero prototype/demo badges!) */}
      <div className="flex items-center gap-2 relative shrink-0" ref={popoverRef}>
        <button
          type="button"
          onClick={onOpenPolicy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-900/[0.08] bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-slate-700 transition cursor-pointer"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#0d5259]" />
          <span>Kebijakan Data</span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen((v) => !v)}
          title="Pengaturan Server API"
          aria-label="Pengaturan Server API"
          className={`w-7 h-7 rounded-lg border grid place-items-center transition cursor-pointer relative ${
            settingsOpen
              ? 'bg-[#e7f3f4] border-[#0d5259]/30 text-[#0d5259]'
              : 'bg-white border-slate-900/[0.08] text-slate-500 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span
            className={`w-1.5 h-1.5 rounded-full absolute top-1 right-1 ${
              connectionMode === 'live' ? 'bg-emerald-600' : 'bg-slate-400'
            }`}
          />
        </button>

        {settingsOpen && (
          <div className="absolute right-0 top-[calc(100%+8px)] w-[290px] rounded-xl bg-white border border-slate-900/15 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.16)] p-3.5 z-50">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Koneksi Server API
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  connectionMode === 'live'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {connectionMode === 'live' ? 'Terhubung' : 'Mode Lokal'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-2.5 leading-relaxed">
              {connectionMode === 'live'
                ? `Terhubung ke ${apiBaseUrl}`
                : apiError
                  ? `Server API tidak terjangkau (${apiError}). Menggunakan mesin rute lokal + OSRM.`
                  : 'Menggunakan mesin rute lokal + OSRM.'}
            </p>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Endpoint RouteWise.Api
            </label>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="http://localhost:5000"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-900 focus:bg-white focus:border-[#0d5259] focus:outline-none"
            />
            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onReconnect(urlInput);
                }}
                className="flex-1 rounded-lg bg-[#0d5259] hover:bg-[#093d43] text-white text-[11.5px] font-semibold py-1.5 transition cursor-pointer"
              >
                Hubungkan
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onUsePreview();
                }}
                className="rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11.5px] font-semibold px-3 py-1.5 transition cursor-pointer"
              >
                Lokal
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
