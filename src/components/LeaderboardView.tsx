import { SEED_LEADERBOARD } from '../data/seedMarkets';
import { formatInr } from '../lib/format';
import type { TradeHistoryItem } from '../types/trading';

interface LeaderboardViewProps {
  userRealizedPnl: number;
  userTradesCount: number;
  recentHistory: TradeHistoryItem[];
}

export function LeaderboardView({
  userRealizedPnl,
  userTradesCount,
  recentHistory,
}: LeaderboardViewProps) {
  return (
    <section aria-label="Leaderboard and Activity" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg font-bold text-slate-950">
              Weekly Top Opinion Traders
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked by realized net settlement gains over the past 7 days
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs text-slate-500">Your Realized P&amp;L</p>
            <p
              className={`font-mono tabular-nums text-sm font-bold ${
                userRealizedPnl >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {userRealizedPnl >= 0 ? '+' : ''}
              {formatInr(userRealizedPnl)} ({userTradesCount} trades)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Trader</th>
                <th className="py-3 px-4">Focus</th>
                <th className="py-3 px-4 text-right">Win Rate</th>
                <th className="py-3 px-4 text-right">Net Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {SEED_LEADERBOARD.map((trader) => (
                <tr key={trader.handle} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slate-700">
                    #{trader.rank}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-950">
                    {trader.handle}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500">{trader.specialty}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {trader.winRate}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    +{formatInr(trader.netProfitInr, 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="font-display text-lg font-bold text-slate-950">Your Recent Executions</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Latest matched orders and early exits from your account
          </p>
        </div>

        {recentHistory.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Place your first Yes or No trade on the Markets tab to see your execution feed here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentHistory.slice(0, 8).map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {item.timestamp} · {item.action} {item.side}
                  </p>
                  <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                    {item.marketQuestion}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-950 shrink-0">
                  {formatInr(item.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
