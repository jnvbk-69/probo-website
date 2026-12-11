import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { formatCompactCount, formatPrice } from '../lib/format';
import type { Market, OrderSide } from '../types/trading';
import { MarketThumbnail } from './MarketThumbnail';

interface MarketCardProps {
  market: Market;
  isSelected: boolean;
  selectedSide: OrderSide;
  heldYesQty: number;
  heldNoQty: number;
  onSelectTrade: (marketId: string, side: OrderSide) => void;
}

export function MarketCard({
  market,
  isSelected,
  selectedSide,
  heldYesQty,
  heldNoQty,
  onSelectTrade,
}: MarketCardProps) {
  const yesPercent = Math.round(market.yesPrice * 10);
  const deltaPositive = market.yesDelta > 0;
  const deltaNegative = market.yesDelta < 0;

  return (
    <article
      data-testid={`market-card-${market.id}`}
      className={`bg-white rounded-xl border transition-colors p-4 sm:p-5 ${
        isSelected
          ? 'border-slate-900 ring-1 ring-slate-900/10'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Clean unboxed metadata row */}
      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-3">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span className="font-medium text-slate-700">{market.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatCompactCount(market.tradersCount)} traders</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{market.endsAtLabel}</span>
        </div>

        {(heldYesQty > 0 || heldNoQty > 0) && (
          <span className="font-mono tabular-nums text-[11px] font-semibold text-sky-700 shrink-0">
            Holding {heldYesQty > 0 ? `${heldYesQty}Y` : ''}
            {heldYesQty > 0 && heldNoQty > 0 ? ' / ' : ''}
            {heldNoQty > 0 ? `${heldNoQty}N` : ''}
          </span>
        )}
      </div>

      {/* Main question + thumbnail */}
      <div className="flex items-start gap-3.5 mb-3.5">
        <MarketThumbnail market={market} />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onSelectTrade(market.id, 'YES')}
            className="text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
          >
            <h2 className="font-display text-base font-semibold leading-snug text-slate-950 group-hover:text-sky-700 transition-colors">
              {market.question}
            </h2>
          </button>
          <p className="text-xs text-slate-500 mt-1 line-clamp-1">{market.contextLine}</p>
        </div>
      </div>

      {/* Sentiment bar + session delta */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-1.5 bg-rose-100 rounded-full overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-sky-600 transition-all duration-300"
            style={{ width: `${yesPercent}%` }}
          />
        </div>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums shrink-0">
          <span className="text-slate-700 font-medium">{yesPercent}% Yes</span>
          {market.yesDelta !== 0 && (
            <span
              className={`inline-flex items-center gap-0.5 font-medium ${
                deltaPositive
                  ? 'text-emerald-700'
                  : deltaNegative
                  ? 'text-rose-700'
                  : 'text-slate-500'
              }`}
            >
              {deltaPositive ? (
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {deltaPositive ? '+' : ''}
              {market.yesDelta.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      {/* Probo Yes / No Trade Triggers */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectTrade(market.id, 'YES')}
          aria-label={`Trade Yes at ${formatPrice(market.yesPrice)} on ${market.question}`}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold flex items-center justify-between transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
            isSelected && selectedSide === 'YES'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200/80'
          }`}
        >
          <span>Yes</span>
          <span className="font-mono tabular-nums">{formatPrice(market.yesPrice)}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTrade(market.id, 'NO')}
          aria-label={`Trade No at ${formatPrice(market.noPrice)} on ${market.question}`}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold flex items-center justify-between transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${
            isSelected && selectedSide === 'NO'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200/80'
          }`}
        >
          <span>No</span>
          <span className="font-mono tabular-nums">{formatPrice(market.noPrice)}</span>
        </button>
      </div>
    </article>
  );
}
