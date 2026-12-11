import { Search, X } from 'lucide-react';
import type { Market, MarketCategory, OrderSide, Position } from '../types/trading';
import { MarketCard } from './MarketCard';

export type MarketSort = 'traders' | 'volume' | 'probability';

interface MarketFeedProps {
  markets: Market[];
  selectedCategory: MarketCategory;
  onSelectCategory: (cat: MarketCategory) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: MarketSort;
  onSortChange: (sort: MarketSort) => void;
  selectedMarketId: string;
  selectedSide: OrderSide;
  positions: Position[];
  onSelectTrade: (marketId: string, side: OrderSide) => void;
}

const CATEGORIES: MarketCategory[] = [
  'All',
  'Cricket',
  'Crypto',
  'Finance',
  'Tech',
  'Entertainment',
];

export function MarketFeed({
  markets,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  selectedMarketId,
  selectedSide,
  positions,
  onSelectTrade,
}: MarketFeedProps) {
  const positionQtyMap = new Map<string, { yes: number; no: number }>();
  for (const pos of positions) {
    const entry = positionQtyMap.get(pos.marketId) ?? { yes: 0, no: 0 };
    if (pos.side === 'YES') entry.yes += pos.quantity;
    else entry.no += pos.quantity;
    positionQtyMap.set(pos.marketId, entry);
  }

  return (
    <section aria-label="Live Opinion Markets" className="space-y-4">
      {/* Category tabs + Search / Sort toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3">
        <div
          role="tablist"
          aria-label="Market categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(category)}
                className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <label htmlFor="market-search" className="sr-only">
              Search opinion markets
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="market-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search events, teams, BTC, Nifty..."
              className="w-full h-10 pl-9 pr-9 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-transparent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="shrink-0">
            <label htmlFor="market-sort" className="sr-only">
              Sort markets
            </label>
            <select
              id="market-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as MarketSort)}
              className="w-full sm:w-auto h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            >
              <option value="traders">Most Traders</option>
              <option value="volume">Highest Volume</option>
              <option value="probability">Highest Yes %</option>
            </select>
          </div>
        </div>
      </div>

      {/* Market list or clean empty state */}
      {markets.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900">
            No matching markets found
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing your search filter or switching back to all categories to view active opinion contracts.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onSearchChange('');
            }}
            className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {markets.map((market) => {
            const held = positionQtyMap.get(market.id) ?? { yes: 0, no: 0 };
            return (
              <MarketCard
                key={market.id}
                market={market}
                isSelected={market.id === selectedMarketId}
                selectedSide={selectedSide}
                heldYesQty={held.yes}
                heldNoQty={held.no}
                onSelectTrade={onSelectTrade}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
