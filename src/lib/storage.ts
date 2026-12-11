import { createInitialAccountState } from './tradingEngine';
import type { TradingAccountState } from '../types/trading';

const STORAGE_KEY = 'probo_trading_account_v1';

export function loadAccountState(): TradingAccountState {
  if (typeof window === 'undefined') {
    return createInitialAccountState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialAccountState();
    }
    const parsed = JSON.parse(raw) as Partial<TradingAccountState>;
    if (!parsed || !parsed.wallet || !Array.isArray(parsed.positions)) {
      return createInitialAccountState();
    }
    return {
      wallet: {
        availableBalance: Number(parsed.wallet.availableBalance ?? 2500),
        reservedBalance: Number(parsed.wallet.reservedBalance ?? 0),
        realizedPnl: Number(parsed.wallet.realizedPnl ?? 0),
      },
      positions: parsed.positions ?? [],
      openOrders: parsed.openOrders ?? [],
      history: parsed.history ?? [],
    };
  } catch {
    return createInitialAccountState();
  }
}

export function saveAccountState(state: TradingAccountState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
