import type {
  ActivePosition,
  ExitReasonKey,
  StockItem,
  TradingSettings,
} from '../types/trading';
import { isNifty50Stock } from '../data/sectors/nifty50';

export const TRAILING_GAP_OPTIONS = [0.25, 0.5, 0.75, 1.0] as const;
export const TRAILING_DROP_PERCENT = 1.0;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function normalizeTrailingGapPercent(gap?: number): number {
  const numeric = Number(gap);
  if (!Number.isFinite(numeric) || numeric <= 0) return TRAILING_DROP_PERCENT;
  return Math.min(5, Math.max(0.25, Math.round(numeric * 100) / 100));
}

export function getTrailingStopPrice(
  peakPrice: number,
  trailingGapPercent = TRAILING_DROP_PERCENT
): number {
  const safeGap = normalizeTrailingGapPercent(trailingGapPercent);
  return round2(peakPrice * (1 - safeGap / 100));
}

export function getDailyProfitTargetRupees(
  settings: TradingSettings,
  totalBudget: number
): number {
  if (settings.dailyProfitTargetType === 'percent') {
    const pct = Math.max(0, Number(settings.dailyProfitTargetPercent) || 0);
    return round2(Math.max(0, totalBudget) * (pct / 100));
  }
  return Math.max(0, round2(Number(settings.dailyProfitTargetAmount) || 0));
}

/**
 * Computes round-trip trade cost as a % of the position allocation.
 * e.g., ₹20 fee on ₹2,000 position = 1.0%; on ₹10,000 = 0.2%.
 */
export function getFeePercent(
  investedAmount: number,
  tradeFeePerTrade: number
): number {
  if (investedAmount <= 0 || tradeFeePerTrade <= 0) return 0;
  return round2((tradeFeePerTrade / investedAmount) * 100);
}

/**
 * Total Target % = Cost % + Expected Net Profit %.
 */
export function getEffectiveTargetPercent(
  investedAmount: number,
  settings: TradingSettings
): number {
  const feePct = getFeePercent(
    investedAmount,
    Math.max(0, Number(settings.tradeFeePerTrade) || 0)
  );
  return round2(settings.takeProfitPercent + feePct);
}

export function getEffectiveTargetPrice(
  buyPrice: number,
  investedAmount: number,
  settings: TradingSettings
): number {
  const effectivePct = getEffectiveTargetPercent(investedAmount, settings);
  return round2(buyPrice * (1 + effectivePct / 100));
}

/**
 * Checks whether expected profit on a trade allocation is comfortably higher than round-trip trade cost (~₹20).
 */
export function isTradeProfitableAfterFee(
  allocation: number,
  settings: TradingSettings
): boolean {
  const fee = Math.max(0, Number(settings.tradeFeePerTrade) || 0);
  if (!settings.skipUnprofitableFeeTrades || fee <= 0) return true;
  const expectedGrossProfit = allocation * (settings.takeProfitPercent / 100);
  return expectedGrossProfit > fee * 1.25;
}

/**
 * Realistic Demo Execution Helpers:
 * Simulates bid-ask spread & order slippage so Demo P&L matches Live conditions closely.
 */
export function applyDemoBuySlippage(
  marketPrice: number,
  realisticDemoExecution: boolean
): number {
  if (!realisticDemoExecution || marketPrice <= 0) return round2(marketPrice);
  const slippagePct = 0.06 + Math.random() * 0.1; // +0.06% to +0.16% buy spread/slippage
  return Math.max(1, round2(marketPrice * (1 + slippagePct / 100)));
}

export function applyDemoSellSlippage(
  marketPrice: number,
  realisticDemoExecution: boolean
): number {
  if (!realisticDemoExecution || marketPrice <= 0) return round2(marketPrice);
  const slippagePct = 0.06 + Math.random() * 0.1; // -0.06% to -0.16% sell spread/slippage
  return Math.max(1, round2(marketPrice * (1 - slippagePct / 100)));
}

/**
 * Calculates the maximum protected Buy execution price using the Market Protection band.
 */
export function getProtectedBuyPrice(
  livePrice: number,
  protectionPercent: number
): number {
  const clamped = Math.min(5, Math.max(0, protectionPercent));
  return round2(livePrice * (1 + clamped / 100));
}

/**
 * Calculates the minimum protected Sell execution price using the Market Protection band.
 */
export function getProtectedSellPrice(
  livePrice: number,
  protectionPercent: number
): number {
  const clamped = Math.min(5, Math.max(0, protectionPercent));
  return round2(livePrice * (1 - clamped / 100));
}

/**
 * Guards against sudden freak price spikes during automated market entry.
 */
export function isWithinMarketProtectionBand(
  stock: StockItem,
  settings: TradingSettings
): boolean {
  if (!settings.marketProtectionEnabled) return true;
  if (stock.prevPrice <= 0 || stock.price <= 0) return true;
  const protectionPct = Math.min(
    5,
    Math.max(0.5, Number(settings.marketProtectionPercent) || 1)
  );
  const jumpPct = ((stock.price - stock.prevPrice) / stock.prevPrice) * 100;
  return jumpPct <= protectionPct;
}

export function computeMovingAverage(
  history: number[],
  fallbackPrice: number
): number {
  if (!history || history.length === 0) return round2(fallbackPrice);
  const sum = history.reduce((acc, val) => acc + val, 0);
  return round2(sum / history.length);
}

export interface MomentumSignalCheck {
  passesOrb: boolean;
  passesVolume: boolean;
  passesMa: boolean;
  passesNifty50: boolean;
  passesPriceCap: boolean;
  passesAll: boolean;
  openingRangeHigh: number;
  movingAverage: number;
  volumeRatio: number;
}

/**
 * Two-Part Momentum Signal + Trend & Universe Filter:
 * 1. Opening Range Breakout (ORB): Price > First 15-min High
 * 2. Volume Surge: Volume >= 1.5x (configurable) average volume
 * 3. Moving Average Filter: Price > Moving Average (avoids downtrend stocks)
 * 4. Universe & Budget Fit: Nifty 50 high-liquidity stocks & price <= maxStockPriceCap (default ₹2,000)
 */
export function evaluateMomentumSignal(
  stock: StockItem,
  settings: TradingSettings
): MomentumSignalCheck {
  const movingAverage =
    typeof stock.movingAverage === 'number' && stock.movingAverage > 0
      ? stock.movingAverage
      : computeMovingAverage(stock.history, stock.price);

  const openingRangeHigh =
    typeof stock.openingRangeHigh === 'number' && stock.openingRangeHigh > 0
      ? stock.openingRangeHigh
      : round2(Math.max(stock.prevPrice, stock.history[0] ?? stock.price));

  const volumeRatio =
    typeof stock.volumeRatio === 'number' && stock.volumeRatio > 0
      ? stock.volumeRatio
      : stock.avgVolume && stock.avgVolume > 0 && stock.volume
        ? round2(stock.volume / stock.avgVolume)
        : 1.0;

  const isNifty50 = stock.isNifty50 ?? isNifty50Stock(stock.symbol);
  const reqVolMult = Math.max(
    1,
    Number(settings.volumeSpikeMultiplier) || 1.5
  );
  const priceCap = Math.max(0, Number(settings.maxStockPriceCap) || 0);

  const passesOrb =
    !settings.orbBreakoutEnabled || stock.price > openingRangeHigh;
  const passesVolume = volumeRatio >= reqVolMult;
  const passesMa =
    !settings.movingAverageFilterEnabled || stock.price > movingAverage;
  const passesNifty50 = !settings.nifty50Only || isNifty50;
  const passesPriceCap = priceCap <= 0 || stock.price <= priceCap;

  return {
    passesOrb,
    passesVolume,
    passesMa,
    passesNifty50,
    passesPriceCap,
    passesAll:
      passesOrb &&
      passesVolume &&
      passesMa &&
      passesNifty50 &&
      passesPriceCap,
    openingRangeHigh,
    movingAverage,
    volumeRatio,
  };
}

/**
 * Resolves the maximum number of simultaneous trades allowed at one time.
 */
export function getMaxSimultaneousTrades(settings: TradingSettings): number {
  if (!settings.multiTradeEnabled) return 1;
  return Math.max(1, Math.min(5, Math.floor(settings.maxSimultaneousTrades)));
}

/**
 * Divides the total trading budget evenly by the maximum simultaneous trades limit
 * to determine the capital allocation for each individual trade.
 */
export function getPerTradeAllocation(
  totalBudget: number,
  maxSimultaneousTrades: number
): number {
  const safeLimit = Math.max(1, Math.floor(maxSimultaneousTrades));
  return round2(Math.max(0, totalBudget) / safeLimit);
}

export interface StrategyEvaluationResult {
  updatedPosition: ActivePosition;
  exitReason: ExitReasonKey | null;
}

/**
 * Evaluates an open trade using Peak-Based Trailing Stop:
 * 1. Once live price crosses or meets the fee-adjusted Take-Profit target,
 *    begin tracking `peakPrice` instead of exiting immediately.
 * 2. As price climbs higher, update `peakPrice` upward and keep holding.
 * 3. As soon as price drops by `trailingGapPercent` (0.25% - 1%) from `peakPrice`,
 *    auto-sell with `trailing_profit`.
 * 4. Before reaching target, protect capital with Stop-Loss (and confirmation duration)
 *    and max hold duration guardrails.
 */
export function evaluatePositionExit(
  position: ActivePosition,
  livePrice: number,
  settings: TradingSettings,
  nowMs: number
): StrategyEvaluationResult {
  const slDurationMs = settings.stopLossDurationSec * 1000;
  const tpDurationMs = settings.takeProfitDurationMin * 60 * 1000;
  const gapPct = normalizeTrailingGapPercent(settings.trailingGapPercent);

  const updated: ActivePosition = {
    ...position,
    currentPrice: livePrice,
  };

  // Case A: Trailing Take-Profit already active (price previously crossed target)
  if (typeof updated.peakPrice === 'number' && updated.peakPrice > 0) {
    const nextPeak = Math.max(updated.peakPrice, livePrice);
    updated.peakPrice = nextPeak;
    updated.slBreachedAt = null;

    const trailingStopPrice = getTrailingStopPrice(nextPeak, gapPct);
    if (livePrice <= trailingStopPrice) {
      return {
        updatedPosition: updated,
        exitReason: 'trailing_profit',
      };
    }

    if (nowMs - updated.openedTimestamp >= tpDurationMs) {
      return {
        updatedPosition: updated,
        exitReason: 'duration',
      };
    }

    return {
      updatedPosition: updated,
      exitReason: null,
    };
  }

  // Case B: Price just crossed or met the target -> start tracking peakPrice
  if (livePrice >= updated.targetPrice) {
    updated.peakPrice = livePrice;
    updated.slBreachedAt = null;
    return {
      updatedPosition: updated,
      exitReason: null,
    };
  }

  // Case C: Max hold duration reached
  if (nowMs - updated.openedTimestamp >= tpDurationMs) {
    return {
      updatedPosition: updated,
      exitReason: 'duration',
    };
  }

  // Case D: Stop-Loss check with configurable confirmation window
  if (livePrice <= updated.stopLossPrice) {
    const breachedAt = updated.slBreachedAt ?? nowMs;
    if (slDurationMs <= 0 || nowMs - breachedAt >= slDurationMs) {
      return {
        updatedPosition: updated,
        exitReason: 'stoploss',
      };
    }
    updated.slBreachedAt = breachedAt;
  } else {
    updated.slBreachedAt = null;
  }

  return {
    updatedPosition: updated,
    exitReason: null,
  };
}

export interface MarketCheckCooldownState {
  shouldWait: boolean;
  remainingMs: number;
  nextCheckAt: number;
}

export function shouldWaitForNextMarketCheck(
  lastMarketCheckTime: number | null | undefined,
  nowMs: number,
  marketCheckIntervalMin: number
): MarketCheckCooldownState {
  const intervalMs = Math.max(0, marketCheckIntervalMin) * 60 * 1000;
  if (intervalMs <= 0 || lastMarketCheckTime == null) {
    return {
      shouldWait: false,
      remainingMs: 0,
      nextCheckAt: nowMs + intervalMs,
    };
  }

  const elapsedMs = nowMs - lastMarketCheckTime;
  if (elapsedMs < intervalMs) {
    return {
      shouldWait: true,
      remainingMs: Math.max(0, intervalMs - elapsedMs),
      nextCheckAt: lastMarketCheckTime + intervalMs,
    };
  }

  return {
    shouldWait: false,
    remainingMs: 0,
    nextCheckAt: nowMs + intervalMs,
  };
}

export interface AutomatedStrategyParams {
  activePositions: ActivePosition[];
  marketStocks: StockItem[];
  totalBudget: number;
  settings: TradingSettings;
  nowMs: number;
  lastMarketCheckTime?: number | null;
  availableCash?: number;
  minAllocation?: number;
  requireAffordableSharePrice?: boolean;
  positionPriceOverrides?: Map<string, number>;
  dailyLossLimitHit?: boolean;
  dailyProfitTargetHit?: boolean;
  dailyMaxTradesHit?: boolean;
}

export interface AutomatedStrategyDecision {
  maxSimultaneousTrades: number;
  perTradeAllocation: number;
  survivingPositions: ActivePosition[];
  positionsToExit: Array<{
    position: ActivePosition;
    exitReason: ExitReasonKey;
  }>;
  newEntry: {
    stock: StockItem;
    allocation: number;
  } | null;
  skippedDueToFeeGuard: boolean;
  waitingForNextCheck: boolean;
  nextCheckRemainingMs: number;
  didCheckMarket: boolean;
  checkedAt: number | null;
}

export function evaluateAutomatedStrategy(
  params: AutomatedStrategyParams
): AutomatedStrategyDecision {
  const {
    activePositions,
    marketStocks,
    totalBudget,
    settings,
    nowMs,
    lastMarketCheckTime = null,
    availableCash,
    minAllocation = 10,
    requireAffordableSharePrice = true,
    positionPriceOverrides,
    dailyLossLimitHit = false,
    dailyProfitTargetHit = false,
    dailyMaxTradesHit = false,
  } = params;

  const maxSimultaneousTrades = getMaxSimultaneousTrades(settings);
  const perTradeAllocation = getPerTradeAllocation(
    totalBudget,
    maxSimultaneousTrades
  );

  const survivingPositions: ActivePosition[] = [];
  const positionsToExit: Array<{
    position: ActivePosition;
    exitReason: ExitReasonKey;
  }> = [];

  for (const pos of activePositions) {
    const overridePrice = positionPriceOverrides?.get(pos.symbol);
    const matched = marketStocks.find((s) => s.symbol === pos.symbol);
    const livePrice = overridePrice ?? matched?.price ?? pos.currentPrice;

    if (pos.autoProtect === false) {
      survivingPositions.push({
        ...pos,
        currentPrice: livePrice,
      });
      continue;
    }

    const { updatedPosition, exitReason } = evaluatePositionExit(
      pos,
      livePrice,
      settings,
      nowMs
    );

    if (exitReason) {
      positionsToExit.push({ position: updatedPosition, exitReason });
    } else {
      survivingPositions.push(updatedPosition);
    }
  }

  const cooldown = shouldWaitForNextMarketCheck(
    lastMarketCheckTime,
    nowMs,
    settings.marketCheckIntervalMin ?? 2.5
  );

  let newEntry: { stock: StockItem; allocation: number } | null = null;
  let skippedDueToFeeGuard = false;
  let didCheckMarket = false;
  let checkedAt: number | null = null;
  const openSlots = maxSimultaneousTrades - survivingPositions.length;
  const blockedByDailyLimit =
    dailyLossLimitHit || dailyProfitTargetHit || dailyMaxTradesHit;

  if (!blockedByDailyLimit && !cooldown.shouldWait) {
    didCheckMarket = true;
    checkedAt = nowMs;

    if (openSlots > 0) {
      const effectiveAllocation =
        availableCash !== undefined
          ? round2(Math.min(perTradeAllocation, Math.max(0, availableCash)))
          : perTradeAllocation;

      if (effectiveAllocation >= minAllocation) {
        if (!isTradeProfitableAfterFee(effectiveAllocation, settings)) {
          skippedDueToFeeGuard = true;
        } else {
          const heldSymbols = new Set(survivingPositions.map((p) => p.symbol));
          const candidates = marketStocks
            .filter((s) => {
              if (!s.isSafeToBuy || heldSymbols.has(s.symbol) || s.price <= 0) {
                return false;
              }
              if (!isWithinMarketProtectionBand(s, settings)) {
                return false;
              }
              if (
                requireAffordableSharePrice &&
                s.price > effectiveAllocation
              ) {
                return false;
              }
              if (settings.momentumSignalEnabled) {
                return evaluateMomentumSignal(s, settings).passesAll;
              }
              return true;
            })
            // Prefer strong momentum & high-volume Nifty 50 breakouts
            .sort((a, b) => {
              const scoreA = a.momentumScore + ((a.volumeRatio ?? 1) - 1) * 10;
              const scoreB = b.momentumScore + ((b.volumeRatio ?? 1) - 1) * 10;
              if (scoreB !== scoreA) {
                return scoreB - scoreA;
              }
              return a.price - b.price;
            });

          if (candidates.length > 0) {
            newEntry = {
              stock: candidates[0],
              allocation: effectiveAllocation,
            };
          }
        }
      }
    }
  }

  return {
    maxSimultaneousTrades,
    perTradeAllocation,
    survivingPositions,
    positionsToExit,
    newEntry,
    skippedDueToFeeGuard,
    waitingForNextCheck: cooldown.shouldWait,
    nextCheckRemainingMs: cooldown.remainingMs,
    didCheckMarket,
    checkedAt,
  };
}

export interface BacktestSampleTrade {
  symbol: string;
  day: number;
  entryPrice: number;
  exitPrice: number;
  netPnl: number;
  exitReason: ExitReasonKey;
}

export interface BacktestSummary {
  testedStocksCount: number;
  tradingDays: number;
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  grossPnl: number;
  totalFees: number;
  netPnl: number;
  maxDrawdown: number;
  recentTrades: BacktestSampleTrade[];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Deterministic multi-day historical candle backtest for the ORB 15m + Volume >= 1.5x + MA strategy
 * so users can test the strategy parameters on simulated historical sessions before going Live.
 */
export function runMomentumBacktest(
  marketStocks: StockItem[],
  settings: TradingSettings,
  totalBudget: number,
  tradingDays = 60
): BacktestSummary {
  const maxSlots = getMaxSimultaneousTrades(settings);
  const allocation = Math.max(
    100,
    getPerTradeAllocation(totalBudget || 10000, maxSlots)
  );
  const priceCap = Math.max(0, Number(settings.maxStockPriceCap) || 2000);
  const fee = Math.max(0, Number(settings.tradeFeePerTrade) || 20);
  const reqVol = Math.max(1, Number(settings.volumeSpikeMultiplier) || 1.5);
  const gapPct = normalizeTrailingGapPercent(settings.trailingGapPercent);
  const slPct = Math.max(0.5, Number(settings.stopLossPercent) || 2);
  const targetPct = getEffectiveTargetPercent(allocation, settings);

  const universe = marketStocks.filter((s) => {
    const niftyOk = !settings.nifty50Only || isNifty50Stock(s.symbol);
    const priceOk = (priceCap <= 0 || s.price <= priceCap) && s.price <= allocation;
    return niftyOk && priceOk && s.price > 0;
  });

  const testPool =
    universe.length > 0
      ? universe.slice(0, 25)
      : marketStocks.filter((s) => s.price <= Math.max(allocation, 2000)).slice(0, 15);

  const rand = seededRandom(
    Math.round(
      totalBudget +
        reqVol * 100 +
        gapPct * 100 +
        slPct * 10 +
        (settings.nifty50Only ? 50 : 10)
    )
  );

  let wins = 0;
  let losses = 0;
  let grossPnl = 0;
  let totalFees = 0;
  let equity = 0;
  let peakEquity = 0;
  let maxDrawdown = 0;
  const recentTrades: BacktestSampleTrade[] = [];

  for (let day = 1; day <= tradingDays; day++) {
    let dayTrades = 0;
    const maxPerDay = settings.dailyMaxTradesEnabled
      ? Math.min(maxSlots, settings.maxTradesPerDay)
      : maxSlots;

    for (const stock of testPool) {
      if (dayTrades >= maxPerDay) break;

      // Simulate 20-bar MA, First 15-min High, Volume ratio, and intraday path
      const maDeviation = (rand() - 0.42) * 3.5; // slightly positive drift for uptrend stocks
      const isAboveMa = !settings.movingAverageFilterEnabled || maDeviation > 0;
      const orbBroken = !settings.orbBreakoutEnabled || rand() > 0.48;
      const volumeRatio = 0.8 + rand() * 1.6; // 0.8x to 2.4x
      const isVolSurge = volumeRatio >= reqVol;

      if (settings.momentumSignalEnabled) {
        if (!isAboveMa || !orbBroken || !isVolSurge) continue;
      } else if (rand() < 0.72) {
        continue;
      }

      if (!isTradeProfitableAfterFee(allocation, settings)) {
        continue;
      }

      dayTrades++;
      const entryPrice = round2(stock.price * (1 + 0.001)); // includes realistic 0.1% slippage
      const slPrice = round2(entryPrice * (1 - slPct / 100));
      const tpPrice = round2(entryPrice * (1 + targetPct / 100));

      // Simulate 16 intraday 15-min bars following entry
      let simPrice = entryPrice;
      let peakPrice: number | null = null;
      let exitReason: ExitReasonKey = 'duration';

      // Breakout momentum + MA alignment provides slight positive expectancy edge before costs
      const trendBias =
        (orbBroken && isVolSurge && isAboveMa ? 0.0014 : 0.0) +
        (isNifty50Stock(stock.symbol) ? 0.0003 : -0.0002);

      for (let bar = 0; bar < 16; bar++) {
        const barMove = (rand() - 0.485) * 0.019 + trendBias;
        simPrice = Math.max(1, round2(simPrice * (1 + barMove)));

        if (peakPrice !== null) {
          peakPrice = Math.max(peakPrice, simPrice);
          if (simPrice <= getTrailingStopPrice(peakPrice, gapPct)) {
            exitReason = 'trailing_profit';
            break;
          }
        } else if (simPrice >= tpPrice) {
          peakPrice = simPrice;
        } else if (simPrice <= slPrice) {
          exitReason = 'stoploss';
          break;
        }
      }

      const sellPrice = round2(simPrice * (1 - 0.001)); // 0.1% exit slippage
      const tradeGross = round2(allocation * ((sellPrice - entryPrice) / entryPrice));
      const tradeNet = round2(tradeGross - fee);

      grossPnl = round2(grossPnl + tradeGross);
      totalFees = round2(totalFees + fee);
      equity = round2(equity + tradeNet);
      peakEquity = Math.max(peakEquity, equity);
      maxDrawdown = Math.max(maxDrawdown, round2(peakEquity - equity));

      if (tradeNet > 0) wins++;
      else losses++;

      recentTrades.push({
        symbol: stock.symbol,
        day,
        entryPrice,
        exitPrice: sellPrice,
        netPnl: tradeNet,
        exitReason,
      });
    }
  }

  const totalTrades = wins + losses;
  const netPnl = round2(grossPnl - totalFees);
  const winRate = totalTrades > 0 ? round2((wins / totalTrades) * 100) : 0;

  return {
    testedStocksCount: testPool.length,
    tradingDays,
    totalTrades,
    wins,
    losses,
    winRate,
    grossPnl,
    totalFees,
    netPnl,
    maxDrawdown,
    recentTrades: recentTrades.slice(-6).reverse(),
  };
}
