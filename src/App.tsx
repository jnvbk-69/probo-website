import { useEffect, useMemo, useState } from 'react';
import { Award, Briefcase, HelpCircle, TrendingUp } from 'lucide-react';
import { Header, type AppTab } from './components/Header';
import { HowItWorksView } from './components/HowItWorksView';
import { LeaderboardView } from './components/LeaderboardView';
import { MarketFeed, type MarketSort } from './components/MarketFeed';
import { PortfolioView } from './components/PortfolioView';
import { TradeDesk } from './components/TradeDesk';
import { WalletModal } from './components/WalletModal';
import { SEED_MARKETS } from './data/seedMarkets';
import { loadAccountState, saveAccountState } from './lib/storage';
import {
  calculatePortfolioMetrics,
  cancelOpenOrder,
  createInitialAccountState,
  depositFunds,
  exitPosition,
  placeTradeOrder,
  settleOpenOrdersAgainstMarkets,
  tickMarketsSimulation,
  withdrawFunds,
} from './lib/tradingEngine';
import type {
  Market,
  MarketCategory,
  OrderMode,
  OrderSide,
  TradingAccountState,
} from './types/trading';

export default function App() {
  const [markets, setMarkets] = useState<Market[]>(SEED_MARKETS);
  const [account, setAccount] = useState<TradingAccountState>(() => loadAccountState());
  const [activeTab, setActiveTab] = useState<AppTab>('markets');
  const [selectedCategory, setSelectedCategory] = useState<MarketCategory>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<MarketSort>('traders');
  const [selectedMarketId, setSelectedMarketId] = useState<string>(SEED_MARKETS[0].id);
  const [selectedSide, setSelectedSide] = useState<OrderSide>('YES');
  const [mobileTradeOpen, setMobileTradeOpen] = useState<boolean>(false);
  const [walletOpen, setWalletOpen] = useState<boolean>(false);

  // Persist account state to localStorage
  useEffect(() => {
    saveAccountState(account);
  }, [account]);

  // Live market feed ticks every 6 seconds and fills matching limit orders
  useEffect(() => {
    let step = 1;
    const timer = window.setInterval(() => {
      setMarkets((prevMarkets) => {
        const nextMarkets = tickMarketsSimulation(prevMarkets, step);
        step += 1;
        setAccount((prevAccount) => settleOpenOrdersAgainstMarkets(prevAccount, nextMarkets));
        return nextMarkets;
      });
    }, 6000);

    return () => window.clearInterval(timer);
  }, []);

  const filteredMarkets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = markets.filter((m) => {
      const catMatch = selectedCategory === 'All' || m.category === selectedCategory;
      const queryMatch =
        !query ||
        m.question.toLowerCase().includes(query) ||
        m.contextLine.toLowerCase().includes(query) ||
        m.category.toLowerCase().includes(query);
      return catMatch && queryMatch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'volume') return b.volumeInr - a.volumeInr;
      if (sortBy === 'probability') return b.yesPrice - a.yesPrice;
      return b.tradersCount - a.tradersCount;
    });
  }, [markets, selectedCategory, searchQuery, sortBy]);

  const selectedMarket = useMemo(
    () => markets.find((m) => m.id === selectedMarketId) ?? markets[0],
    [markets, selectedMarketId]
  );

  const portfolioMetrics = useMemo(
    () => calculatePortfolioMetrics(account, markets),
    [account, markets]
  );

  function handleSelectTrade(marketId: string, side: OrderSide) {
    setSelectedMarketId(marketId);
    setSelectedSide(side);
    if (window.innerWidth < 1024) {
      setMobileTradeOpen(true);
    }
  }

  function handlePlaceOrder(
    market: Market,
    side: OrderSide,
    price: number,
    quantity: number,
    mode: OrderMode
  ) {
    const result = placeTradeOrder(account, market, side, price, quantity, mode);
    if (result.ok) {
      setAccount(result.state);
      // Increment market volume & trader activity slightly on user fill
      if (result.status === 'MATCHED') {
        setMarkets((prev) =>
          prev.map((m) =>
            m.id === market.id
              ? {
                  ...m,
                  tradersCount: m.tradersCount + 1,
                  volumeInr: m.volumeInr + Math.round(price * quantity),
                }
              : m
          )
        );
      }
    }
    return { ok: result.ok, error: result.error, message: result.message };
  }

  function handleExitPosition(positionId: string, market: Market) {
    const result = exitPosition(account, positionId, market);
    if (result.ok) {
      setAccount(result.state);
    }
    return { ok: result.ok, error: result.error, message: result.message };
  }

  function handleCancelOrder(orderId: string) {
    const result = cancelOpenOrder(account, orderId);
    if (result.ok) {
      setAccount(result.state);
    }
    return { ok: result.ok, error: result.error, message: result.message };
  }

  function handleDeposit(amount: number) {
    const result = depositFunds(account, amount);
    if (result.ok) {
      setAccount(result.state);
    }
    return { ok: result.ok, error: result.error, message: result.message };
  }

  function handleWithdraw(amount: number) {
    const result = withdrawFunds(account, amount);
    if (result.ok) {
      setAccount(result.state);
    }
    return { ok: result.ok, error: result.error, message: result.message };
  }

  function handleResetAccount() {
    setAccount(createInitialAccountState(2500));
  }

  // Close mobile trade sheet on Escape key
  useEffect(() => {
    if (!mobileTradeOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileTradeOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileTradeOpen]);

  const portfolioCount = account.positions.length + account.openOrders.length;

  const mobileTabs: { id: AppTab; label: string; Icon: typeof TrendingUp }[] = [
    { id: 'markets', label: 'Markets', Icon: TrendingUp },
    {
      id: 'portfolio',
      label: portfolioCount > 0 ? `Portfolio (${portfolioCount})` : 'Portfolio',
      Icon: Briefcase,
    },
    { id: 'leaderboard', label: 'Leaders', Icon: Award },
    { id: 'how-it-works', label: 'Guide', Icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 pb-20 md:pb-10">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setMobileTradeOpen(false);
        }}
        availableBalance={account.wallet.availableBalance}
        positionsCount={account.positions.length}
        openOrdersCount={account.openOrders.length}
        onOpenWallet={() => setWalletOpen(true)}
      />

      <main className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {activeTab === 'markets' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
                    Opinion Trading Markets
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Pick Yes or No on live events. Winning shares settle at ₹10.00.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('portfolio')}
                  className="self-start sm:self-auto text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
                >
                  Open positions: {account.positions.length} · View Portfolio
                </button>
              </div>

              <MarketFeed
                markets={filteredMarkets}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                sortBy={sortBy}
                onSortChange={setSortBy}
                selectedMarketId={selectedMarket.id}
                selectedSide={selectedSide}
                positions={account.positions}
                onSelectTrade={handleSelectTrade}
              />
            </div>

            {/* Desktop Sticky Trade Desk */}
            <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20">
              <TradeDesk
                market={selectedMarket}
                selectedSide={selectedSide}
                onChangeSide={setSelectedSide}
                availableBalance={account.wallet.availableBalance}
                onPlaceOrder={handlePlaceOrder}
              />
            </aside>
          </div>
        )}

        {activeTab === 'portfolio' && (
          <PortfolioView
            account={account}
            markets={markets}
            onExitPosition={handleExitPosition}
            onCancelOrder={handleCancelOrder}
            onExploreMarkets={() => setActiveTab('markets')}
            onSelectMarket={(marketId) => {
              setSelectedMarketId(marketId);
              setActiveTab('markets');
            }}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            userRealizedPnl={account.wallet.realizedPnl}
            userTradesCount={account.history.length}
            recentHistory={account.history}
          />
        )}

        {activeTab === 'how-it-works' && (
          <HowItWorksView onStartTrading={() => setActiveTab('markets')} />
        )}
      </main>

      {/* Mobile Trade Desk Bottom Sheet */}
      {mobileTradeOpen && activeTab === 'markets' && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Trade Ticket"
          onClick={() => setMobileTradeOpen(false)}
        >
          <div
            className="w-full max-h-[90vh] overflow-y-auto rounded-t-2xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <TradeDesk
              market={selectedMarket}
              selectedSide={selectedSide}
              onChangeSide={setSelectedSide}
              availableBalance={account.wallet.availableBalance}
              onPlaceOrder={handlePlaceOrder}
              onCloseMobile={() => setMobileTradeOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (56px height keeps total sticky < 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center"
      >
        {mobileTabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setMobileTradeOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-slate-950 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-sky-600' : 'text-slate-400'}`} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <WalletModal
        isOpen={walletOpen}
        wallet={account.wallet}
        investedMargin={portfolioMetrics.totalInvested}
        onClose={() => setWalletOpen(false)}
        onDeposit={handleDeposit}
        onWithdraw={handleWithdraw}
        onResetAccount={handleResetAccount}
      />
    </div>
  );
}
