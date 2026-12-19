import {
  Bike,
  Bus,
  CarFront,
  Footprints,
  Plane,
  Ship,
  TrainFront,
  TramFront,
  Zap,
} from 'lucide-react';
import type { TransportMode } from '../types/transit';

interface ModeIconProps {
  mode: TransportMode;
  className?: string;
}

export function ModeIcon({ mode, className = 'w-3.5 h-3.5' }: ModeIconProps) {
  switch (mode) {
    case 'Whoosh':
      return <Zap className={className} strokeWidth={2.1} />;
    case 'Train':
    case 'KRL':
      return <TrainFront className={className} strokeWidth={2} />;
    case 'MRT':
    case 'LRT':
      return <TramFront className={className} strokeWidth={2} />;
    case 'Shuttle':
      return <CarFront className={className} strokeWidth={2} />;
    case 'Bus':
    case 'TransJakarta':
      return <Bus className={className} strokeWidth={2} />;
    case 'Ferry':
      return <Ship className={className} strokeWidth={2} />;
    case 'Flight':
      return <Plane className={className} strokeWidth={2} />;
    case 'Ojek':
      return <Bike className={className} strokeWidth={2} />;
    case 'Walk':
      return <Footprints className={className} strokeWidth={2} />;
  }
}
