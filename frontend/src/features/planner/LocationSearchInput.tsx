import { useEffect, useRef, useState } from 'react';
import { LocateFixed, Loader2, MapPin, Navigation, X } from 'lucide-react';
import { reverseGeocode, searchSpecificPlaces } from '../../services/geocodingService';
import type { PlacePoint } from '../../types/transit';

interface LocationSearchInputProps {
  role: 'from' | 'to';
  value: PlacePoint | null;
  hubs: PlacePoint[];
  placeholder: string;
  isPickingOnMap: boolean;
  onSelect: (point: PlacePoint | null) => void;
  onToggleMapPick: () => void;
}

export function LocationSearchInput({
  role,
  value,
  hubs,
  placeholder,
  isPickingOnMap,
  onSelect,
  onToggleMapPick,
}: LocationSearchInputProps) {
  const [text, setText] = useState(value?.name ?? '');
  const [results, setResults] = useState<PlacePoint[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const reqSeq = useRef(0);

  useEffect(() => {
    setText(value?.name ?? '');
  }, [value?.id, value?.name, value?.latitude, value?.longitude]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setText(value?.name ?? '');
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const seq = ++reqSeq.current;
    const abortCtrl = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      const { results: found } = await searchSpecificPlaces(trimmed, hubs, abortCtrl.signal);
      if (seq !== reqSeq.current || abortCtrl.signal.aborted) return;
      setResults(found);
      setActiveIdx(found.length > 0 ? 0 : -1);
      setLoading(false);
    }, 260);

    return () => {
      clearTimeout(timer);
      abortCtrl.abort();
    };
  }, [text, open, hubs]);

  function commitSelection(picked: PlacePoint) {
    reqSeq.current += 1;
    const normalized: PlacePoint = picked.isCustom
      ? { ...picked, id: role === 'from' ? 'CUSTOM_FROM' : 'CUSTOM_TO', code: 'PIN' }
      : picked;
    setText(normalized.name);
    setOpen(false);
    setLoading(false);
    onSelect(normalized);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setGeoError('Browser tidak mendukung deteksi lokasi GPS.');
      return;
    }
    setGeoError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const pt = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
        commitSelection({ ...pt, id: 'CUSTOM_FROM', isCustom: true });
      },
      () => {
        setLocating(false);
        setGeoError('Izin lokasi ditolak browser. Ketik alamat atau pilih di peta.');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }

  async function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setOpen(false);
      setText(value?.name ?? '');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) setActiveIdx((i) => (i + 1) % results.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) setActiveIdx((i) => (i <= 0 ? results.length - 1 : i - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (results.length > 0) {
        commitSelection(results[activeIdx >= 0 ? activeIdx : 0]);
        return;
      }
      const trimmed = text.trim();
      if (trimmed.length >= 2) {
        setLoading(true);
        const { results: immediate } = await searchSpecificPlaces(trimmed, hubs);
        setLoading(false);
        if (immediate.length > 0) commitSelection(immediate[0]);
      }
    }
  }

  const isFrom = role === 'from';

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center gap-2 h-[35px] px-2.5 rounded-lg border transition ${
          isPickingOnMap
            ? 'bg-[#e7f3f4] border-[#0d5259] ring-2 ring-[#0d5259]/15'
            : 'bg-[#f4f6f9] border-slate-900/[0.08] focus-within:bg-white focus-within:border-[#0d5259] focus-within:ring-2 focus-within:ring-[#0d5259]/12'
        }`}
      >
        <span
          className={`relative z-20 w-2 h-2 rounded-full shrink-0 ${
            isFrom ? 'border-[2px] border-[#0d5259] bg-white' : 'bg-[#c4512b]'
          }`}
        />

        <input
          type="text"
          value={text}
          placeholder={placeholder}
          aria-label={isFrom ? 'Cari lokasi asal' : 'Cari lokasi tujuan'}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full min-w-0 bg-transparent text-[12px] font-semibold text-[#111922] placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
        />

        {(loading || locating) && <Loader2 className="w-3.5 h-3.5 text-[#0d5259] animate-spin shrink-0" />}

        {text && !loading && !locating && (
          <button
            type="button"
            title="Hapus"
            onClick={() => {
              setText('');
              setResults([]);
              onSelect(null);
              setOpen(true);
            }}
            className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMapPick}
          title={isFrom ? 'Pilih titik asal di peta' : 'Pilih titik tujuan di peta'}
          className={`p-1 rounded-md transition cursor-pointer shrink-0 ${
            isPickingOnMap
              ? 'bg-[#0d5259] text-white'
              : 'text-slate-400 hover:text-[#0d5259] hover:bg-slate-200/60'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live Specific Location Dropdown */}
      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+5px)] z-50 rounded-xl bg-white border border-slate-900/12 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.18)] overflow-hidden"
        >
          {text.trim().length < 2 ? (
            <div className="p-1.5 space-y-1">
              {isFrom && typeof navigator !== 'undefined' && 'geolocation' in navigator && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleUseMyLocation();
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#eef5f6] flex items-center gap-2 text-[12px] font-semibold text-[#0d5259] transition cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                  <span>Gunakan lokasi saya saat ini</span>
                </button>
              )}
              {geoError && (
                <div className="px-2.5 py-1.5 text-[10.5px] font-medium text-[#9a5508] bg-[#fef8ec] rounded-lg">
                  {geoError}
                </div>
              )}
              <div className="px-2.5 py-2 text-[11.5px] text-slate-500 flex items-center gap-2">
                <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Ketik alamat, kampus, mall, hotel, atau jalan spesifik…</span>
              </div>
            </div>
          ) : loading && results.length === 0 ? (
            <div className="px-3 py-2.5 text-[11.5px] text-slate-500 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 text-[#0d5259] animate-spin shrink-0" />
              <span>Mencari lokasi…</span>
            </div>
          ) : results.length === 0 ? (
            <div className="px-3 py-2.5 text-[11.5px] text-slate-500">
              Tidak ditemukan hasil untuk &ldquo;{text}&rdquo;. Tambahkan nama kota atau pilih langsung di peta.
            </div>
          ) : (
            <div className="max-h-[240px] overflow-y-auto p-1 space-y-0.5">
              {results.map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={idx === activeIdx}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitSelection(item);
                  }}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-start justify-between gap-2 transition cursor-pointer ${
                    idx === activeIdx ? 'bg-[#eef5f6]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[#111922] truncate">
                      {item.name}
                    </div>
                    <div className="text-[10.5px] text-slate-500 truncate">
                      {item.address || item.city}
                    </div>
                  </div>
                  <span
                    className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 mt-0.5 ${
                      item.isCustom
                        ? 'bg-[#e7f3f4] text-[#0d5259]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge || (item.isCustom ? 'Lokasi' : item.code)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
