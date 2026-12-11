export type MarketCategory =
  | 'All'
  | 'Cricket'
  | 'Crypto'
  | 'Finance'
  | 'Tech'
  | 'Politics'
  | 'Entertainment';

export type OrderSide = 'YES' | 'NO';

export type OrderMode = 'instant' | 'limit';

export interface OrderBookLevel {
  price: number;
  yesQty: number;
  noQty: number;
}

export interface PricePoint {
  time: string;
  yesPrice: number;
}

export interface Market {
  id: string;
  category: Exclude<MarketCategory, 'All'>;
  question: string;
  contextLine: string;
  imageUrl?: string;
  tradersCount: number;
  volumeInr: number;
  yesPrice: number; // 0.5 to 9.5 in 0.5 increments
  noPrice: number; // 10 - yesPrice
  yesDelta: number; // change vs session open
  endsAtLabel: string;
  resolutionSource: string;
  resolutionRules: string;
  orderBook: OrderBookLevel[];
  priceHistory: PricePoint[];
}

export interface Position {
  id: string;
  marketId: string;
  marketQuestion: string;
  side: OrderSide;
  quantity: number;
  avgEntryPrice: number;
  investedAmount: number;
  updatedAt: string;
}

export interface OpenOrder {
  id: string;
  marketId: string;
  marketQuestion: string;
  side: OrderSide;
  quantity: number;
  limitPrice: number;
  reservedAmount: number;
  createdAt: string;
}

export interface TradeHistoryItem {
  id: string;
  marketId: string;
  marketQuestion: string;
  action: 'BUY' | 'EXIT' | 'LIMIT_FILL' | 'CANCEL';
  side: OrderSide;
  quantity: number;
  price: number;
  amount: number;
  realizedPnl?: number;
  timestamp: string;
}

export interface WalletState {
  availableBalance: number;
  reservedBalance: number;
  realizedPnl: number;
}

export interface TradingAccountState {
  wallet: WalletState;
  positions: Position[];
  openOrders: OpenOrder[];
  history: TradeHistoryItem[];
}

export interface OrderSummary {
  investment: number;
  maxPayout: number;
  potentialProfit: number;
  roiPercent: number;
}

export interface PortfolioMetrics {
  totalInvested: number;
  currentValue: number;
  unrealizedPnl: number;
  realizedPnl: number;
  totalEquity: number;
}

export interface TradeExecutionResult {
  ok: boolean;
  error?: string;
  status?: 'MATCHED' | 'PENDING';
  state: TradingAccountState;
  message?: string;
}
