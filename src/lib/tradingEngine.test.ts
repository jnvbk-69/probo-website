import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderBook,
  calculateOrderSummary,
  calculatePortfolioMetrics,
  cancelOpenOrder,
  createInitialAccountState,
  depositFunds,
  exitPosition,
  getComplementPrice,
  placeTradeOrder,
  roundToTick,
  settleOpenOrdersAgainstMarkets,
  tickMarketsSimulation,
  withdrawFunds,
} from './tradingEngine';
import type { Market } from '../types/trading';

function makeMockMarket(overrides: Partial<Market> = {}): Market {
  const yesPrice = overrides.yesPrice ?? 6.5;
  return {
    id: 'mkt_test_1',
    category: 'Cricket',
    question: 'India to win the 2nd ODI against Australia?',
    contextLine: 'India needs 38 runs in 30 balls',
    tradersCount: 12400,
    volumeInr: 420000,
    yesPrice,
    noPrice: getComplementPrice(yesPrice),
    yesDelta: 0.5,
    endsAtLabel: 'Ends in 2h 15m',
    resolutionSource: 'Official ICC Scorecard',
    resolutionRules: 'Settles YES if India wins the match.',
    orderBook: buildOrderBook(yesPrice),
    priceHistory: [
      { time: '14:00', yesPrice: 6.0 },
      { time: '14:05', yesPrice: 6.5 },
    ],
    ...overrides,
  };
}

test('roundToTick clamps and snaps to 0.5 increments', () => {
  assert.equal(roundToTick(0.1), 0.5);
  assert.equal(roundToTick(9.9), 9.5);
  assert.equal(roundToTick(6.3), 6.5);
  assert.equal(roundToTick(6.2), 6.0);
});

test('complement pricing sums to 10.0', () => {
  assert.equal(getComplementPrice(6.5), 3.5);
  assert.equal(getComplementPrice(0.5), 9.5);
  assert.equal(getComplementPrice(5.0), 5.0);
});

test('calculateOrderSummary computes exact investment, payout, and ROI', () => {
  const summary = calculateOrderSummary(6.5, 10);
  assert.equal(summary.investment, 65);
  assert.equal(summary.maxPayout, 100);
  assert.equal(summary.potentialProfit, 35);
  assert.equal(summary.roiPercent, 54);
});

test('instant trade order deducts wallet and creates position', () => {
  const initial = createInitialAccountState(1000);
  const market = makeMockMarket({ yesPrice: 6.5 });

  const res = placeTradeOrder(initial, market, 'YES', 6.5, 10, 'instant');
  assert.equal(res.ok, true);
  assert.equal(res.status, 'MATCHED');
  assert.equal(res.state.wallet.availableBalance, 935);
  assert.equal(res.state.positions.length, 1);
  assert.equal(res.state.positions[0].avgEntryPrice, 6.5);
  assert.equal(res.state.positions[0].quantity, 10);
  assert.equal(res.state.history.length, 1);
});

test('adding to existing position averages entry price accurately', () => {
  let state = createInitialAccountState(1000);
  const m1 = makeMockMarket({ yesPrice: 6.0 });
  state = placeTradeOrder(state, m1, 'YES', 6.0, 10, 'instant').state;

  const m2 = makeMockMarket({ yesPrice: 8.0 });
  state = placeTradeOrder(state, m2, 'YES', 8.0, 10, 'instant').state;

  assert.equal(state.positions.length, 1);
  assert.equal(state.positions[0].quantity, 20);
  assert.equal(state.positions[0].investedAmount, 140);
  assert.equal(state.positions[0].avgEntryPrice, 7.0);
});

test('limit order below ask enters open orders and can be cancelled for full refund', () => {
  const initial = createInitialAccountState(1000);
  const market = makeMockMarket({ yesPrice: 6.5 });

  const placed = placeTradeOrder(initial, market, 'YES', 5.0, 10, 'limit');
  assert.equal(placed.ok, true);
  assert.equal(placed.status, 'PENDING');
  assert.equal(placed.state.wallet.availableBalance, 950);
  assert.equal(placed.state.wallet.reservedBalance, 50);
  assert.equal(placed.state.openOrders.length, 1);

  const cancelled = cancelOpenOrder(placed.state, placed.state.openOrders[0].id);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.state.wallet.availableBalance, 1000);
  assert.equal(cancelled.state.wallet.reservedBalance, 0);
  assert.equal(cancelled.state.openOrders.length, 0);
});

test('pending limit order auto-fills when market ask drops to limit price', () => {
  const initial = createInitialAccountState(1000);
  const market = makeMockMarket({ yesPrice: 6.5 });

  const placed = placeTradeOrder(initial, market, 'YES', 5.5, 10, 'limit');
  assert.equal(placed.state.openOrders.length, 1);

  const updatedMarket = makeMockMarket({ yesPrice: 5.5 });
  const settled = settleOpenOrdersAgainstMarkets(placed.state, [updatedMarket]);

  assert.equal(settled.openOrders.length, 0);
  assert.equal(settled.wallet.reservedBalance, 0);
  assert.equal(settled.positions.length, 1);
  assert.equal(settled.positions[0].avgEntryPrice, 5.5);
});

test('exitPosition realizes profit/loss and credits available balance', () => {
  let state = createInitialAccountState(1000);
  const buyMarket = makeMockMarket({ yesPrice: 5.0 });
  state = placeTradeOrder(state, buyMarket, 'YES', 5.0, 10, 'instant').state;
  assert.equal(state.wallet.availableBalance, 950);

  // Market moves up to 8.0 -> exit bid is 7.5
  const exitMarket = makeMockMarket({ yesPrice: 8.0 });
  const posId = state.positions[0].id;
  const exited = exitPosition(state, posId, exitMarket);

  assert.equal(exited.ok, true);
  assert.equal(exited.state.positions.length, 0);
  assert.equal(exited.state.wallet.availableBalance, 1025); // 950 + 75
  assert.equal(exited.state.wallet.realizedPnl, 25); // 75 - 50
});

test('rejects insufficient balance and invalid quantities', () => {
  const initial = createInitialAccountState(50);
  const market = makeMockMarket({ yesPrice: 6.5 });

  const tooExpensive = placeTradeOrder(initial, market, 'YES', 6.5, 10, 'instant');
  assert.equal(tooExpensive.ok, false);

  const badQty = placeTradeOrder(initial, market, 'YES', 6.5, 0, 'instant');
  assert.equal(badQty.ok, false);
});

test('wallet deposit, withdraw, and portfolio metrics work accurately', () => {
  let state = createInitialAccountState(500);
  state = depositFunds(state, 500).state;
  assert.equal(state.wallet.availableBalance, 1000);

  const badWithdraw = withdrawFunds(state, 1500);
  assert.equal(badWithdraw.ok, false);

  state = withdrawFunds(state, 200).state;
  assert.equal(state.wallet.availableBalance, 800);

  const market = makeMockMarket({ yesPrice: 6.0 });
  state = placeTradeOrder(state, market, 'YES', 6.0, 10, 'instant').state; // cost 60, bal 740
  const metrics = calculatePortfolioMetrics(state, [makeMockMarket({ yesPrice: 7.5 })]);
  // exit bid at yesPrice 7.5 is 7.0 -> currentValue = 70
  assert.equal(metrics.totalInvested, 60);
  assert.equal(metrics.currentValue, 70);
  assert.equal(metrics.unrealizedPnl, 10);
  assert.equal(metrics.totalEquity, 810);
});

test('tickMarketsSimulation keeps prices within valid bounds and complement invariant', () => {
  const markets = [makeMockMarket({ id: 'm1', yesPrice: 9.5 }), makeMockMarket({ id: 'm2', yesPrice: 0.5 })];
  const ticked = tickMarketsSimulation(markets, 0);
  for (const m of ticked) {
    assert.ok(m.yesPrice >= 0.5 && m.yesPrice <= 9.5);
    assert.equal(m.yesPrice + m.noPrice, 10.0);
  }
});
