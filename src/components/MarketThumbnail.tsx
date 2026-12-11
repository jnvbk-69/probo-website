import { useState } from 'react';
import { Bitcoin, Clapperboard, Cpu, Landmark, Trophy, Vote } from 'lucide-react';
import type { Market } from '../types/trading';

interface MarketThumbnailProps {
  market: Market;
  size?: 'sm' | 'md';
}

const CATEGORY_VISUALS: Record<
  Market['category'],
  { bg: string; iconColor: string; Icon: typeof Trophy }
> = {
  Cricket: { bg: 'bg-emerald-50 border-emerald-200/70', iconColor: 'text-emerald-700', Icon: Trophy },
  Crypto: { bg: 'bg-amber-50 border-amber-200/70', iconColor: 'text-amber-700', Icon: Bitcoin },
  Finance: { bg: 'bg-sky-50 border-sky-200/70', iconColor: 'text-sky-700', Icon: Landmark },
  Tech: { bg: 'bg-slate-100 border-slate-200', iconColor: 'text-slate-700', Icon: Cpu },
  Politics: { bg: 'bg-indigo-50 border-indigo-200/70', iconColor: 'text-indigo-700', Icon: Vote },
  Entertainment: {
    bg: 'bg-rose-50 border-rose-200/70',
    iconColor: 'text-rose-700',
    Icon: Clapperboard,
  },
};

export function MarketThumbnail({ market, size = 'md' }: MarketThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const visual = CATEGORY_VISUALS[market.category] ?? CATEGORY_VISUALS.Finance;
  const IconComponent = visual.Icon;
  const sizeClass = size === 'sm' ? 'w-10 h-10 rounded-lg' : 'w-12 h-12 rounded-xl';

  if (market.imageUrl && !imgFailed) {
    return (
      <div className={`${sizeClass} shrink-0 overflow-hidden bg-slate-100 border border-slate-200`}>
        <img
          src={market.imageUrl}
          alt={`${market.category} market visual for ${market.question}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 flex items-center justify-center border ${visual.bg}`}
      aria-hidden="true"
    >
      <IconComponent className={`w-5 h-5 ${visual.iconColor}`} />
    </div>
  );
}
