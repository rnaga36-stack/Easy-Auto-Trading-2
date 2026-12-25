export type AppLang = 'ta' | 'en' | 'hi';

export type TradingMode = 'live' | 'demo';

export type BotStatusKey =
  | 'idle'
  | 'scanning'
  | 'holding'
  | 'limit_reached'
  | 'profit_target_reached'
  | 'max_trades_reached';

export type ExitReasonKey =
  | 'target'
  | 'trailing_profit'
  | 'stoploss'
  | 'manual'
  | 'duration'
  | 'kill_switch';

export type BrokerId =
  | 'zerodha'
  | 'angelone'
  | 'groww'
  | 'upstox'
  | 'dhan'
  | 'custom';

export type BrokerAuthType = 'oauth_popup' | 'server_session';

export interface BrokerDescriptor {
  id: BrokerId;
  name: string;
  shortName: string;
  apiProduct: string;
  portalUrl: string;
  authType: BrokerAuthType;
  configured: boolean;
  envKeys: string[];
  redirectUrl: string;
}

export interface BrokerStatus {
  connected: boolean;
  activeBrokerId: BrokerId | null;
  activeBrokerName: string | null;
  userId: string | null;
  userName: string | null;
  brokers: BrokerDescriptor[];
}

export interface TradingSettings {
  stopLossPercent: number; // Default 2.0%
  takeProfitPercent: number; // Default 4.0% (net expected target before trailing)
  trailingGapPercent: number; // Trailing stop gap below peakPrice: 0.25 | 0.5 | 0.75 | 1.0
  stopLossDurationSec: number; // Hold/confirmation window in seconds (0 = instant, up to 300s)
  takeProfitDurationMin: number; // Max take-profit hold duration in minutes (5 - 360 min)
  marketCheckIntervalMin: number; // Cooldown interval between market scans in minutes (default 2.5 min)
  marketProtectionEnabled: boolean; // Protect market orders from sudden price spikes/slippage
  marketProtectionPercent: number; // Allowed price protection band (0.5% to 5.0%, default 1.0%)
  tradeFeePerTrade: number; // Round-trip brokerage + taxes cost per trade in ₹ (default ₹20)
  skipUnprofitableFeeTrades: boolean; // Skip auto entries if expected target profit isn't well above fee
  realisticDemoExecution: boolean; // Simulate slippage, spread, latency & fee deduction in Demo mode
  dailyProfitTargetEnabled: boolean; // Auto-stop bot for the day when daily profit target hits
  dailyProfitTargetType: 'amount' | 'percent'; // Target set in fixed ₹ amount or manual %
  dailyProfitTargetAmount: number; // Daily profit limit in ₹ (e.g., 5000, 10000, 20000)
  dailyProfitTargetPercent: number; // Daily profit target % (any manual % allowed)
  dailyLossLimitEnabled: boolean;
  dailyLossLimitAmount: number; // Max allowed daily loss in ₹
  dailyMaxTradesEnabled: boolean; // Auto-stop new trades when daily trade cap reached
  maxTradesPerDay: number; // Max trades allowed per day (1 to 200, default 10)
  multiTradeEnabled: boolean;
  maxSimultaneousTrades: number; // 1 to 5 simultaneous positions
  momentumSignalEnabled: boolean; // ORB 15m High + Volume >= 1.5x + Moving Average filter
  orbBreakoutEnabled: boolean; // Price breaks above first 15-min Opening Range High
  volumeSpikeMultiplier: number; // Required volume multiplier vs average (default 1.5x)
  movingAverageFilterEnabled: boolean; // Require Price > Moving Average (avoid downtrends)
  nifty50Only: boolean; // Restrict automated picks to liquid Nifty 50 stocks
  maxStockPriceCap: number; // Max single share price cap (default ₹2,000)
}

export const DEFAULT_TRADING_SETTINGS: TradingSettings = {
  stopLossPercent: 2.0,
  takeProfitPercent: 4.0,
  trailingGapPercent: 1.0,
  stopLossDurationSec: 0,
  takeProfitDurationMin: 60,
  marketCheckIntervalMin: 2.5,
  marketProtectionEnabled: true,
  marketProtectionPercent: 1.0,
  tradeFeePerTrade: 20,
  skipUnprofitableFeeTrades: true,
  realisticDemoExecution: true,
  dailyProfitTargetEnabled: true,
  dailyProfitTargetType: 'amount',
  dailyProfitTargetAmount: 5000,
  dailyProfitTargetPercent: 10,
  dailyLossLimitEnabled: true,
  dailyLossLimitAmount: 500,
  dailyMaxTradesEnabled: true,
  maxTradesPerDay: 10,
  multiTradeEnabled: true,
  maxSimultaneousTrades: 5,
  momentumSignalEnabled: true,
  orbBreakoutEnabled: true,
  volumeSpikeMultiplier: 1.5,
  movingAverageFilterEnabled: true,
  nifty50Only: true,
  maxStockPriceCap: 2000,
};

export interface StockItem {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  prevPrice: number;
  momentumScore: number; // 0 to 100
  isSafeToBuy: boolean;
  history: number[];
  openingRangeHigh?: number;
  movingAverage?: number;
  volume?: number;
  avgVolume?: number;
  volumeRatio?: number;
  isNifty50?: boolean;
  signalMatchesOrbVolume?: boolean;
}

export interface ActivePosition {
  id: string;
  symbol: string;
  name: string;
  buyPrice: number;
  investedAmount: number;
  stopLossPrice: number;
  targetPrice: number;
  currentPrice: number;
  peakPrice?: number | null;
  openedAt: string;
  openedTimestamp: number;
  slBreachedAt?: number | null;
  quantity?: number;
  orderId?: string;
  slOrderId?: string | null;
  isLive?: boolean;
  isManual?: boolean;
  autoProtect?: boolean;
}

export type ActiveTrade = ActivePosition;

export interface TradeRecord {
  id: string;
  symbol: string;
  buyPrice: number;
  sellPrice: number;
  investedAmount: number;
  pnl: number;
  grossPnl?: number;
  feeAmount?: number;
  pnlPercent: number;
  exitReasonKey: ExitReasonKey;
  timeText: string;
  orderId?: string;
  isLive?: boolean;
}
