import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { formatInr, formatPrice } from '../lib/format';
import {
  calculatePortfolioMetrics,
  getMarketExitBid,
  roundMoney,
} from '../lib/tradingEngine';
import type { Market, TradingAccountState } from '../types/trading';

interface PortfolioViewProps {
  account: TradingAccountState;
  markets: Market[];
  onExitPosition: (positionId: string, market: Market) => { ok: boolean; message?: string; error?: string };
  onCancelOrder: (orderId: string) => { ok: boolean; message?: string; error?: string };
  onExploreMarkets: () => void;
  onSelectMarket: (marketId: string) => void;
}

type PortfolioSubTab = 'positions' | 'orders' | 'history';

export function PortfolioView({
  account,
  markets,
  onExitPosition,
  onCancelOrder,
  onExploreMarkets,
  onSelectMarket,
}: PortfolioViewProps) {
  const [subTab, setSubTab] = useState<PortfolioSubTab>('positions');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const marketMap = new Map(markets.map((m) => [m.id, m]));
  const metrics = calculatePortfolioMetrics(account, markets);

  function handleExit(posId: string, market: Market) {
    const res = onExitPosition(posId, market);
    if (res.ok && res.message) {
      setStatusMessage(res.message);
    }
  }

  function handleCancel(orderId: string) {
    const res = onCancelOrder(orderId);
    if (res.ok && res.message) {
      setStatusMessage(res.message);
    }
  }

  return (
    <section aria-label="Trading Portfolio" className="space-y-5">
      {/* Portfolio KPI Summary Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <p className="text-xs font-medium text-slate-500">Available Cash</p>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-950 mt-1">
            {formatInr(account.wallet.availableBalance)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Invested Margin</p>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-950 mt-1">
            {formatInr(metrics.totalInvested)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Current Position Value</p>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-950 mt-1">
            {formatInr(metrics.currentValue)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Total Net P&amp;L</p>
          <div className="mt-1">
            <span
              className={`font-mono tabular-nums text-xl font-bold ${
                metrics.unrealizedPnl + metrics.realizedPnl >= 0
                  ? 'text-emerald-700'
                  : 'text-rose-700'
              }`}
            >
              {metrics.unrealizedPnl + metrics.realizedPnl >= 0 ? '+' : ''}
              {formatInr(metrics.unrealizedPnl + metrics.realizedPnl)}
            </span>
            <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
              Unrealized {metrics.unrealizedPnl >= 0 ? '+' : ''}{formatInr(metrics.unrealizedPnl)} · Realized {metrics.realizedPnl >= 0 ? '+' : ''}{formatInr(metrics.realizedPnl)}
            </p>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-between"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div
          role="tablist"
          aria-label="Portfolio sections"
          className="flex items-center gap-1 p-2 border-b border-slate-100 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'positions'}
            onClick={() => setSubTab('positions')}
            className={`px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'positions'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
            }`}
          >
            Active Positions ({account.positions.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'orders'}
            onClick={() => setSubTab('orders')}
            className={`px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'orders'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
            }`}
          >
            Open Orders ({account.openOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'history'}
            onClick={() => setSubTab('history')}
            className={`px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'history'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
            }`}
          >
            Trade History ({account.history.length})
          </button>
        </div>

        {/* Tab 1: Active Positions */}
        {subTab === 'positions' && (
          <div className="divide-y divide-slate-100">
            {account.positions.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  No active positions yet
                </h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Take a Yes or No position on any live cricket, crypto, or macro market to track real-time returns here.
                </p>
                <button
                  type="button"
                  onClick={onExploreMarkets}
                  className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Explore Markets
                </button>
              </div>
            ) : (
              account.positions.map((pos) => {
                const market = marketMap.get(pos.marketId);
                const exitBid = market ? getMarketExitBid(market, pos.side) : pos.avgEntryPrice;
                const currentVal = roundMoney(exitBid * pos.quantity);
                const pnl = roundMoney(currentVal - pos.investedAmount);
                const pnlPositive = pnl >= 0;

                return (
                  <div
                    key={pos.id}
                    data-testid={`position-row-${pos.marketId}`}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span
                          className={`font-semibold ${
                            pos.side === 'YES' ? 'text-sky-700' : 'text-rose-700'
                          }`}
                        >
                          {pos.side}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {pos.quantity} {pos.quantity === 1 ? 'share' : 'shares'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Avg {formatPrice(pos.avgEntryPrice)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Invested {formatInr(pos.investedAmount)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectMarket(pos.marketId)}
                        className="text-left font-display text-sm sm:text-base font-semibold text-slate-950 hover:text-sky-700 transition-colors"
                      >
                        {pos.marketQuestion}
                      </button>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-slate-500">Exit Value</p>
                        <p className="font-mono tabular-nums text-sm font-bold text-slate-950">
                          {formatInr(currentVal)}
                        </p>
                        <p
                          className={`inline-flex items-center gap-0.5 font-mono tabular-nums text-xs font-semibold ${
                            pnlPositive ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {pnlPositive ? (
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {pnlPositive ? '+' : ''}
                          {formatInr(pnl)}
                        </p>
                      </div>

                      {market && (
                        <button
                          type="button"
                          onClick={() => handleExit(pos.id, market)}
                          className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-900 hover:text-white hover:border-slate-900 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap"
                        >
                          Exit at {formatPrice(exitBid)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Open Limit Orders */}
        {subTab === 'orders' && (
          <div className="divide-y divide-slate-100">
            {account.openOrders.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  No pending limit orders
                </h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Switch to &ldquo;Set Price&rdquo; in the trade panel to queue a custom limit bid below the current ask.
                </p>
              </div>
            ) : (
              account.openOrders.map((order) => (
                <div
                  key={order.id}
                  data-testid={`open-order-row-${order.id}`}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          order.side === 'YES' ? 'text-sky-700' : 'text-rose-700'
                        }`}
                      >
                        LIMIT {order.side}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {order.quantity} shares @ {formatPrice(order.limitPrice)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.createdAt}</span>
                    </div>
                    <p className="font-display text-sm sm:text-base font-semibold text-slate-950">
                      {order.marketQuestion}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-slate-500">Reserved</p>
                      <p className="font-mono tabular-nums text-sm font-bold text-slate-950">
                        {formatInr(order.reservedAmount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancel(order.id)}
                      className="min-h-[40px] px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-xs font-semibold text-rose-700 transition-colors whitespace-nowrap"
                    >
                      Cancel Order
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Trade History */}
        {subTab === 'history' && (
          <div className="overflow-x-auto">
            {account.history.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  No completed trades yet
                </h3>
                <p className="text-sm text-slate-500">
                  Your executed orders, limit fills, and cash-outs will appear here.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4 text-right">Amount / P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {account.history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {item.timestamp}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 max-w-xs truncate">
                        {item.marketQuestion}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                        <span className={item.side === 'YES' ? 'text-sky-700' : 'text-rose-700'}>
                          {item.action === 'EXIT'
                            ? `EXIT ${item.side}`
                            : item.action === 'CANCEL'
                            ? `CANCEL ${item.side}`
                            : `BUY ${item.side}`}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatPrice(item.price)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-900">{formatInr(item.amount)}</span>
                        {typeof item.realizedPnl === 'number' && (
                          <span
                            className={`block text-xs font-semibold ${
                              item.realizedPnl >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {item.realizedPnl >= 0 ? 'Profit +' : 'Loss '}
                            {formatInr(item.realizedPnl)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
