import { Wallet } from 'lucide-react';
import { formatInr } from '../lib/format';

export type AppTab = 'markets' | 'portfolio' | 'leaderboard' | 'how-it-works';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  availableBalance: number;
  positionsCount: number;
  openOrdersCount: number;
  onOpenWallet: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  availableBalance,
  positionsCount,
  openOrdersCount,
  onOpenWallet,
}: HeaderProps) {
  const portfolioBadgeCount = positionsCount + openOrdersCount;

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'markets', label: 'Markets' },
    {
      id: 'portfolio',
      label: portfolioBadgeCount > 0 ? `Portfolio (${portfolioBadgeCount})` : 'Portfolio',
    },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'how-it-works', label: 'How It Works' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#markets"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('markets');
          }}
          className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
        >
          Probo
        </a>

        {/* Zone 2: Concise single-line text nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded ${
                  isActive
                    ? 'text-slate-950 font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-950 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Wallet balance CTA) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenWallet}
            aria-label={`Open wallet, available balance ${formatInr(availableBalance)}`}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.99] rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900"
          >
            <Wallet className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <span className="font-mono tabular-nums">{formatInr(availableBalance)}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
