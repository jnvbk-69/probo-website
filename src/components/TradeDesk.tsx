import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Info, Minus, Plus, X } from 'lucide-react';
import { formatCompactCount, formatInr, formatPrice } from '../lib/format';
import {
  calculateOrderSummary,
  getMarketAskPrice,
  MAX_PRICE,
  MAX_QUANTITY,
  MIN_PRICE,
  roundToTick,
} from '../lib/tradingEngine';
import type { Market, OrderMode, OrderSide } from '../types/trading';
import { MarketThumbnail } from './MarketThumbnail';
import { ProbabilityChart } from './ProbabilityChart';

interface TradeDeskProps {
  market: Market;
  selectedSide: OrderSide;
  onChangeSide: (side: OrderSide) => void;
  availableBalance: number;
  onPlaceOrder: (
    market: Market,
    side: OrderSide,
    price: number,
    quantity: number,
    mode: OrderMode
  ) => { ok: boolean; error?: string; message?: string };
  onCloseMobile?: () => void;
}

export function TradeDesk({
  market,
  selectedSide,
  onChangeSide,
  availableBalance,
  onPlaceOrder,
  onCloseMobile,
}: TradeDeskProps) {
  const [mode, setMode] = useState<OrderMode>('instant');
  const [limitPrice, setLimitPrice] = useState<number>(() =>
    getMarketAskPrice(market, selectedSide)
  );
  const [quantity, setQuantity] = useState<number>(5);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const marketAsk = getMarketAskPrice(market, selectedSide);

  // Sync limit price when switching market or side in instant mode
  useEffect(() => {
    setLimitPrice(getMarketAskPrice(market, selectedSide));
    setFeedback(null);
  }, [market.id, selectedSide]);

  const effectivePrice = mode === 'instant' ? marketAsk : roundToTick(limitPrice);
  const summary = calculateOrderSummary(effectivePrice, quantity);
  const isInsufficient = summary.investment > availableBalance;
  const willQueueAsLimit = mode === 'limit' && effectivePrice < marketAsk;

  const maxYesQty = Math.max(1, ...market.orderBook.map((l) => l.yesQty));
  const maxNoQty = Math.max(1, ...market.orderBook.map((l) => l.noQty));

  function handleStepPrice(delta: number) {
    setMode('limit');
    setLimitPrice((prev) => roundToTick(prev + delta));
    setFeedback(null);
  }

  function handleStepQuantity(delta: number) {
    setQuantity((prev) => Math.min(MAX_QUANTITY, Math.max(1, prev + delta)));
    setFeedback(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = onPlaceOrder(market, selectedSide, effectivePrice, quantity, mode);
    if (result.ok) {
      setFeedback({
        type: 'success',
        text: result.message ?? 'Order placed successfully.',
      });
    } else {
      setFeedback({
        type: 'error',
        text: result.error ?? 'Could not place order.',
      });
    }
  }

  return (
    <div
      data-testid="trade-desk"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <MarketThumbnail market={market} size="sm" />
            <div className="min-w-0">
              <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
                <span className="font-medium text-slate-700">{market.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatCompactCount(market.tradersCount)} traders</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Vol {formatInr(market.volumeInr, 0)}</span>
              </div>
              <h2 className="font-display text-base font-bold text-slate-950 leading-snug">
                {market.question}
              </h2>
            </div>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close trade panel"
              className="p-2 -mr-2 -mt-1 text-slate-500 hover:text-slate-900 rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Order Form */}
      <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
        {/* Side Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Choose prediction side">
          <button
            type="button"
            onClick={() => onChangeSide('YES')}
            className={`min-h-[42px] px-3 py-2 rounded-md text-sm font-semibold flex items-center justify-between transition-all ${
              selectedSide === 'YES'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            <span>Yes</span>
            <span className="font-mono tabular-nums">{formatPrice(market.yesPrice)}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSide('NO')}
            className={`min-h-[42px] px-3 py-2 rounded-md text-sm font-semibold flex items-center justify-between transition-all ${
              selectedSide === 'NO'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            <span>No</span>
            <span className="font-mono tabular-nums">{formatPrice(market.noPrice)}</span>
          </button>
        </div>

        {/* Order Mode Switch */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-600">Order Type</span>
          <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('instant');
                setLimitPrice(marketAsk);
                setFeedback(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'instant'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Instant
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('limit');
                setFeedback(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'limit'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Set Price
            </button>
          </div>
        </div>

        {/* Price Control */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="order-price-input" className="text-xs font-medium text-slate-600">
              Price per share (₹0.5 – ₹9.5)
            </label>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Best ask: {formatPrice(marketAsk)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStepPrice(-0.5)}
              disabled={effectivePrice <= MIN_PRICE}
              aria-label="Decrease price by 0.5"
              className="w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-slate-700 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                ₹
              </span>
              <input
                id="order-price-input"
                type="number"
                step="0.5"
                min={MIN_PRICE}
                max={MAX_PRICE}
                value={effectivePrice}
                onChange={(e) => {
                  setMode('limit');
                  const parsed = parseFloat(e.target.value);
                  if (!Number.isNaN(parsed)) {
                    setLimitPrice(parsed);
                  }
                  setFeedback(null);
                }}
                onBlur={() => setLimitPrice((prev) => roundToTick(prev))}
                className="w-full h-11 pl-7 pr-3 text-center font-mono tabular-nums text-base font-semibold text-slate-950 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <button
              type="button"
              onClick={() => handleStepPrice(0.5)}
              disabled={effectivePrice >= MAX_PRICE}
              aria-label="Increase price by 0.5"
              className="w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-slate-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {willQueueAsLimit && (
            <p className="text-xs text-amber-700 font-medium">
              Queues as an Open Limit Order until {selectedSide} reaches {formatPrice(effectivePrice)}.
            </p>
          )}
        </div>

        {/* Quantity Control */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="order-qty-input" className="text-xs font-medium text-slate-600">
              Quantity (shares)
            </label>
            <div className="flex items-center gap-1">
              {[1, 5, 10, 25].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setQuantity(preset);
                    setFeedback(null);
                  }}
                  className={`px-2 py-0.5 text-xs font-mono tabular-nums rounded transition-colors ${
                    quantity === preset
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStepQuantity(-1)}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-slate-700 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>

            <input
              id="order-qty-input"
              type="number"
              min={1}
              max={MAX_QUANTITY}
              step={1}
              value={quantity}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                setQuantity(Number.isNaN(parsed) ? 1 : Math.min(MAX_QUANTITY, Math.max(1, parsed)));
                setFeedback(null);
              }}
              className="flex-1 h-11 px-3 text-center font-mono tabular-nums text-base font-semibold text-slate-950 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            />

            <button
              type="button"
              onClick={() => handleStepQuantity(1)}
              disabled={quantity >= MAX_QUANTITY}
              aria-label="Increase quantity"
              className="w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-slate-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Payout Breakdown */}
        <div className="pt-3 border-t border-slate-100 space-y-2 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span>You put</span>
            <span data-testid="order-investment" className="font-mono tabular-nums font-semibold text-slate-950">
              {formatInr(summary.investment)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>You get (if {selectedSide} wins)</span>
            <span data-testid="order-payout" className="font-mono tabular-nums font-semibold text-emerald-700">
              {formatInr(summary.maxPayout)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Potential net return</span>
            <span className="font-mono tabular-nums font-medium text-emerald-700">
              +{formatInr(summary.potentialProfit)} (+{summary.roiPercent}%)
            </span>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`px-3 py-2.5 rounded-lg text-xs font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Submit Action */}
        <button
          type="submit"
          data-testid="place-order-button"
          className={`w-full min-h-[46px] px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
            selectedSide === 'YES'
              ? 'bg-sky-600 hover:bg-sky-700 focus-visible:ring-sky-600'
              : 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-600'
          }`}
        >
          {willQueueAsLimit
            ? `Place ${selectedSide} Limit Order · ${formatInr(summary.investment)}`
            : `Place ${selectedSide} Order · ${formatInr(summary.investment)}`}
        </button>

        {isInsufficient && (
          <p className="text-xs text-rose-700 text-center font-medium">
            Balance ({formatInr(availableBalance)}) is lower than order cost. Add funds via Wallet above.
          </p>
        )}
      </form>

      {/* Probability Chart */}
      <div className="px-4 sm:px-5 py-4 border-t border-slate-100">
        <ProbabilityChart points={market.priceHistory} currentYesPrice={market.yesPrice} />
      </div>

      {/* Live Order Book */}
      <div className="px-4 sm:px-5 py-4 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-800">Order Book</h3>
          <span className="text-[11px] text-slate-500">Click any price to set limit</span>
        </div>

        <div className="grid grid-cols-3 text-[11px] font-medium text-slate-500 pb-1 border-b border-slate-100">
          <span>Yes Qty</span>
          <span className="text-center">Price</span>
          <span className="text-right">No Qty</span>
        </div>

        <div className="space-y-1">
          {market.orderBook.map((level) => {
            const yesBarWidth = Math.round((level.yesQty / maxYesQty) * 100);
            const noBarWidth = Math.round((level.noQty / maxNoQty) * 100);
            return (
              <button
                key={level.price}
                type="button"
                onClick={() => {
                  setMode('limit');
                  setLimitPrice(
                    selectedSide === 'YES' ? level.price : roundToTick(10 - level.price)
                  );
                  setFeedback(null);
                }}
                aria-label={`Set limit price from order book level ₹${level.price.toFixed(1)}`}
                className="w-full grid grid-cols-3 items-center py-1.5 px-1.5 rounded hover:bg-slate-50 text-xs font-mono tabular-nums transition-colors"
              >
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-sky-100/70 rounded-r"
                    style={{ width: `${yesBarWidth}%` }}
                  />
                  <span className="relative z-10 text-sky-800 font-medium pl-1">
                    {level.yesQty}
                  </span>
                </div>

                <span className="text-center font-semibold text-slate-800">
                  {formatPrice(level.price)}
                </span>

                <div className="relative flex items-center justify-end">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 bg-rose-100/70 rounded-l"
                    style={{ width: `${noBarWidth}%` }}
                  />
                  <span className="relative z-10 text-rose-800 font-medium pr-1">
                    {level.noQty}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Resolution Rules Accordion */}
      <div className="px-4 sm:px-5 py-3.5 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setShowRules((prev) => !prev)}
          aria-expanded={showRules}
          className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-slate-950 py-1"
        >
          <span className="inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            Resolution Source &amp; Rules
          </span>
          {showRules ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showRules && (
          <div className="pt-2.5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <p>
              <span className="font-semibold text-slate-800">Source:</span>{' '}
              {market.resolutionSource}
            </p>
            <p>{market.resolutionRules}</p>
          </div>
        )}
      </div>
    </div>
  );
}
