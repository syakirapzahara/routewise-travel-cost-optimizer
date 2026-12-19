import { CheckCircle2, CircleMinus, Waves } from 'lucide-react';
import { DATA_QUALITY_INFO } from '../config/transitConfig';
import type { DataQuality } from '../types/transit';

interface QualityBadgeProps {
  quality: DataQuality;
  compact?: boolean;
}

export function QualityBadge({ quality, compact = false }: QualityBadgeProps) {
  const info = DATA_QUALITY_INFO[quality];

  const palette =
    quality === 'Verified'
      ? 'bg-[#e8f5ee] text-[#136841] border-[#bce3ce]'
      : quality === 'Estimated'
        ? 'bg-[#fef5e2] text-[#875500] border-[#ebd49d]'
        : 'bg-[#fdecec] text-[#962929] border-[#f0bfbf]';

  const Icon =
    quality === 'Verified' ? CheckCircle2 : quality === 'Estimated' ? Waves : CircleMinus;

  return (
    <span
      title={info.desc}
      className={`inline-flex items-center gap-1 rounded-full border font-semibold shrink-0 ${palette} ${
        compact ? 'px-1.5 py-[1px] text-[9.5px]' : 'px-2 py-0.5 text-[10.5px]'
      }`}
    >
      <Icon className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} strokeWidth={2.2} />
      <span>{info.label}</span>
    </span>
  );
}
