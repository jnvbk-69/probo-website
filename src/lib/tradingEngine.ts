import type {
  Market,
  OpenOrder,
  OrderBookLevel,
  OrderMode,
  OrderSide,
  OrderSummary,
  PortfolioMetrics,
  Position,
  TradeExecutionResult,
  TradingAccountState,
} from '../types/trading';

export const MIN_PRICE = 0.5;
export const MAX_PRICE = 9.5;
export const SETTLEMENT_PAYOUT = 10.0;
export const MAX_QUANTITY = 500;

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function roundToTick(price: number): number {
  const clamped = Math.min(MAX_PRICE, Math.max(MIN_PRICE, price));
  return Math.round(clamped * 2) / 2;
}

export function getComplementPrice(price: number): number {
  return roundMoney(SETTLEMENT_PAYOUT - roundToTick(price));
}

export function getMarketAskPrice(market: Market, side: OrderSide): number {
  return side === 'YES' ? market.yesPrice : market.noPrice;
}

export function getMarketExitBid(market: Market, side: OrderSide): number {
  const ask = getMarketAskPrice(market, side);
  return roundToTick(Math.max(MIN_PRICE, ask - 0.5));
}

export function calculateOrderSummary(price: number, quantity: number): OrderSummary {
  const safePrice = roundToTick(price);
  const safeQty = Math.max(0, Math.floor(quantity));
  const investment = roundMoney(safePrice * safeQty);
  const maxPayout = roundMoney(SETTLEMENT_PAYOUT * safeQty);
  const potentialProfit = roundMoney(maxPayout - investment);
  const roiPercent = investment > 0 ? Math.round((potentialProfit / investment) * 100) : 0;

  return {
    investment,
    maxPayout,
    potentialProfit,
    roiPercent,
  };
}

export function createInitialAccountState(initialBalance = 2500): TradingAccountState {
  return {
    wallet: {
      availableBalance: roundMoney(initialBalance),
      reservedBalance: 0,
      realizedPnl: 0,
    },
    positions: [],
    openOrders: [],
    history: [],
  };
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function upsertPosition(
  positions: Position[],
  market: Market,
  side: OrderSide,
  quantity: number,
  fillPrice: number,
  timestamp: string
): Position[] {
  const existingIdx = positions.findIndex(
    (pos) => pos.marketId === market.id && pos.side === side
  );

  if (existingIdx === -1) {
    const newPos: Position = {
      id: generateId('pos'),
      marketId: market.id,
      marketQuestion: market.question,
      side,
      quantity,
      avgEntryPrice: roundMoney(fillPrice),
      investedAmount: roundMoney(fillPrice * quantity),
      updatedAt: timestamp,
    };
    return [newPos, ...positions];
  }

  return positions.map((pos, idx) => {
    if (idx !== existingIdx) return pos;
    const totalQty = pos.quantity + quantity;
    const totalInvested = roundMoney(pos.investedAmount + fillPrice * quantity);
    const avgEntryPrice = roundMoney(totalInvested / totalQty);
    return {
      ...pos,
      quantity: totalQty,
      investedAmount: totalInvested,
      avgEntryPrice,
      updatedAt: timestamp,
    };
  });
}

export function placeTradeOrder(
  state: TradingAccountState,
  market: Market,
  side: OrderSide,
  requestedPrice: number,
  quantity: number,
  mode: OrderMode
): TradeExecutionResult {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    return {
      ok: false,
      error: `Quantity must be a whole number between 1 and ${MAX_QUANTITY}.`,
      state,
    };
  }

  const bestAsk = getMarketAskPrice(market, side);
  const effectivePrice = mode === 'instant' ? bestAsk : roundToTick(requestedPrice);

  if (requestedPrice < MIN_PRICE || requestedPrice > MAX_PRICE) {
    if (mode === 'limit') {
      return {
        ok: false,
        error: `Limit price must be between ₹${MIN_PRICE.toFixed(1)} and ₹${MAX_PRICE.toFixed(1)}.`,
        state,
      };
    }
  }

  const orderCost = roundMoney(effectivePrice * quantity);
  if (orderCost > state.wallet.availableBalance) {
    return {
      ok: false,
      error: `Insufficient wallet balance. Required ₹${orderCost.toFixed(2)}, available ₹${state.wallet.availableBalance.toFixed(2)}.`,
      state,
    };
  }

  const timestamp = formatNowTime();
  const isImmediateFill = mode === 'instant' || effectivePrice >= bestAsk;

  if (isImmediateFill) {
    const fillPrice = mode === 'instant' ? bestAsk : Math.min(effectivePrice, bestAsk);
    const actualCost = roundMoney(fillPrice * quantity);
    const nextPositions = upsertPosition(
      state.positions,
      market,
      side,
      quantity,
      fillPrice,
      timestamp
    );

    const historyItem = {
      id: generateId('trd'),
      marketId: market.id,
      marketQuestion: market.question,
      action: 'BUY' as const,
      side,
      quantity,
      price: fillPrice,
      amount: actualCost,
      timestamp,
    };

    return {
      ok: true,
      status: 'MATCHED',
      message: `Matched ${quantity} ${side} ${quantity === 1 ? 'share' : 'shares'} at ₹${fillPrice.toFixed(1)}`,
      state: {
        ...state,
        wallet: {
          ...state.wallet,
          availableBalance: roundMoney(state.wallet.availableBalance - actualCost),
        },
        positions: nextPositions,
        history: [historyItem, ...state.history],
      },
    };
  }

  // Pending limit order
  const newOrder: OpenOrder = {
    id: generateId('ord'),
    marketId: market.id,
    marketQuestion: market.question,
    side,
    quantity,
    limitPrice: effectivePrice,
    reservedAmount: orderCost,
    createdAt: timestamp,
  };

  return {
    ok: true,
    status: 'PENDING',
    message: `Limit order placed for ${quantity} ${side} at ₹${effectivePrice.toFixed(1)}`,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        availableBalance: roundMoney(state.wallet.availableBalance - orderCost),
        reservedBalance: roundMoney(state.wallet.reservedBalance + orderCost),
      },
      openOrders: [newOrder, ...state.openOrders],
    },
  };
}

export function cancelOpenOrder(
  state: TradingAccountState,
  orderId: string
): TradeExecutionResult {
  const order = state.openOrders.find((o) => o.id === orderId);
  if (!order) {
    return {
      ok: false,
      error: 'Order not found or already matched.',
      state,
    };
  }

  const timestamp = formatNowTime();
  const nextOrders = state.openOrders.filter((o) => o.id !== orderId);

  return {
    ok: true,
    message: `Cancelled limit order and refunded ₹${order.reservedAmount.toFixed(2)}`,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        availableBalance: roundMoney(state.wallet.availableBalance + order.reservedAmount),
        reservedBalance: roundMoney(Math.max(0, state.wallet.reservedBalance - order.reservedAmount)),
      },
      openOrders: nextOrders,
      history: [
        {
          id: generateId('trd'),
          marketId: order.marketId,
          marketQuestion: order.marketQuestion,
          action: 'CANCEL',
          side: order.side,
          quantity: order.quantity,
          price: order.limitPrice,
          amount: order.reservedAmount,
          timestamp,
        },
        ...state.history,
      ],
    },
  };
}

export function exitPosition(
  state: TradingAccountState,
  positionId: string,
  market: Market
): TradeExecutionResult {
  const pos = state.positions.find((p) => p.id === positionId);
  if (!pos) {
    return {
      ok: false,
      error: 'Position not found.',
      state,
    };
  }

  const exitBid = getMarketExitBid(market, pos.side);
  const proceeds = roundMoney(exitBid * pos.quantity);
  const pnl = roundMoney(proceeds - pos.investedAmount);
  const timestamp = formatNowTime();

  return {
    ok: true,
    message: `Exited ${pos.quantity} ${pos.side} at ₹${exitBid.toFixed(1)} (${pnl >= 0 ? '+' : ''}₹${pnl.toFixed(2)})`,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        availableBalance: roundMoney(state.wallet.availableBalance + proceeds),
        realizedPnl: roundMoney(state.wallet.realizedPnl + pnl),
      },
      positions: state.positions.filter((p) => p.id !== positionId),
      history: [
        {
          id: generateId('trd'),
          marketId: pos.marketId,
          marketQuestion: pos.marketQuestion,
          action: 'EXIT',
          side: pos.side,
          quantity: pos.quantity,
          price: exitBid,
          amount: proceeds,
          realizedPnl: pnl,
          timestamp,
        },
        ...state.history,
      ],
    },
  };
}

export function depositFunds(state: TradingAccountState, amount: number): TradeExecutionResult {
  if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
    return {
      ok: false,
      error: 'Deposit amount must be between ₹10 and ₹1,00,000.',
      state,
    };
  }
  const cleanAmount = roundMoney(amount);
  return {
    ok: true,
    message: `Added ₹${cleanAmount.toLocaleString('en-IN')} to wallet`,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        availableBalance: roundMoney(state.wallet.availableBalance + cleanAmount),
      },
    },
  };
}

export function withdrawFunds(state: TradingAccountState, amount: number): TradeExecutionResult {
  if (!Number.isFinite(amount) || amount < 10) {
    return {
      ok: false,
      error: 'Withdrawal amount must be at least ₹10.',
      state,
    };
  }
  const cleanAmount = roundMoney(amount);
  if (cleanAmount > state.wallet.availableBalance) {
    return {
      ok: false,
      error: `Cannot withdraw more than available balance (₹${state.wallet.availableBalance.toFixed(2)}).`,
      state,
    };
  }
  return {
    ok: true,
    message: `Withdrew ₹${cleanAmount.toLocaleString('en-IN')} from wallet`,
    state: {
      ...state,
      wallet: {
        ...state.wallet,
        availableBalance: roundMoney(state.wallet.availableBalance - cleanAmount),
      },
    },
  };
}

export function calculatePortfolioMetrics(
  state: TradingAccountState,
  markets: Market[]
): PortfolioMetrics {
  const marketMap = new Map(markets.map((m) => [m.id, m]));
  let totalInvested = 0;
  let currentValue = 0;

  for (const pos of state.positions) {
    totalInvested = roundMoney(totalInvested + pos.investedAmount);
    const market = marketMap.get(pos.marketId);
    const markPrice = market ? getMarketExitBid(market, pos.side) : pos.avgEntryPrice;
    currentValue = roundMoney(currentValue + markPrice * pos.quantity);
  }

  const unrealizedPnl = roundMoney(currentValue - totalInvested);
  const totalEquity = roundMoney(
    state.wallet.availableBalance + state.wallet.reservedBalance + currentValue
  );

  return {
    totalInvested,
    currentValue,
    unrealizedPnl,
    realizedPnl: state.wallet.realizedPnl,
    totalEquity,
  };
}

export function buildOrderBook(yesPrice: number, seedOffset = 0): OrderBookLevel[] {
  const clampedYes = roundToTick(yesPrice);
  const levels: OrderBookLevel[] = [];

  for (let i = 0; i < 5; i += 1) {
    const levelPrice = roundToTick(Math.min(MAX_PRICE, clampedYes + i * 0.5));
    const baseYes = 140 + ((i * 73 + seedOffset * 19) % 260);
    const baseNo = 110 + ((i * 59 + seedOffset * 31) % 240);
    // Avoid duplicate price levels near upper bound
    if (!levels.some((l) => l.price === levelPrice)) {
      levels.push({
        price: levelPrice,
        yesQty: baseYes,
        noQty: baseNo,
      });
    }
  }

  return levels;
}

export function settleOpenOrdersAgainstMarkets(
  state: TradingAccountState,
  markets: Market[]
): TradingAccountState {
  if (state.openOrders.length === 0) return state;

  const marketMap = new Map(markets.map((m) => [m.id, m]));
  let nextState = state;
  const remainingOrders: OpenOrder[] = [];
  const newPositions = [...state.positions];
  const newHistory = [...state.history];
  let releasedReserved = 0;
  const timestamp = formatNowTime();
  let changed = false;

  for (const order of state.openOrders) {
    const market = marketMap.get(order.marketId);
    if (!market) {
      remainingOrders.push(order);
      continue;
    }

    const ask = getMarketAskPrice(market, order.side);
    if (order.limitPrice >= ask) {
      changed = true;
      releasedReserved = roundMoney(releasedReserved + order.reservedAmount);
      const updated = upsertPosition(
        newPositions,
        market,
        order.side,
        order.quantity,
        order.limitPrice,
        timestamp
      );
      newPositions.length = 0;
      newPositions.push(...updated);

      newHistory.unshift({
        id: generateId('trd'),
        marketId: order.marketId,
        marketQuestion: order.marketQuestion,
        action: 'LIMIT_FILL',
        side: order.side,
        quantity: order.quantity,
        price: order.limitPrice,
        amount: order.reservedAmount,
        timestamp,
      });
    } else {
      remainingOrders.push(order);
    }
  }

  if (!changed) return nextState;

  return {
    ...nextState,
    wallet: {
      ...nextState.wallet,
      reservedBalance: roundMoney(Math.max(0, nextState.wallet.reservedBalance - releasedReserved)),
    },
    positions: newPositions,
    openOrders: remainingOrders,
    history: newHistory,
  };
}

export function tickMarketsSimulation(
  markets: Market[],
  stepIndex: number
): Market[] {
  const timeLabel = formatNowTime();

  return markets.map((market, idx) => {
    // Only move 2-3 markets per tick so feed feels organic rather than frantic
    if ((idx + stepIndex) % 3 !== 0) {
      return market;
    }

    const direction = ((stepIndex + idx * 7) % 5 === 0 || (stepIndex + idx) % 2 === 0) ? 0.5 : -0.5;
    const nextYes = roundToTick(market.yesPrice + direction);
    if (nextYes === market.yesPrice) {
      return market;
    }

    const nextNo = getComplementPrice(nextYes);
    const delta = roundMoney(nextYes - (market.priceHistory[0]?.yesPrice ?? nextYes));
    const nextHistory = [
      ...market.priceHistory.slice(-23),
      { time: timeLabel, yesPrice: nextYes },
    ];

    return {
      ...market,
      yesPrice: nextYes,
      noPrice: nextNo,
      yesDelta: delta,
      tradersCount: market.tradersCount + ((stepIndex + idx) % 4) + 1,
      volumeInr: market.volumeInr + (((stepIndex + idx) % 5) + 1) * 250,
      orderBook: buildOrderBook(nextYes, stepIndex + idx),
      priceHistory: nextHistory,
    };
  });
}
