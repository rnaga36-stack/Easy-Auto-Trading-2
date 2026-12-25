import { useState, useEffect, useCallback, useRef, type FormEvent } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  ShieldCheck,
  RefreshCw,
  Info,
  TrendingUp,
  BookOpen,
  Settings,
  Plus,
  AlertCircle,
  Zap,
  Layers,
  ShieldAlert,
  Mic,
  Power,
  X,
} from 'lucide-react';
import {
  DEFAULT_TRADING_SETTINGS,
  type AppLang,
  type TradingMode,
  type BrokerStatus,
  type BotStatusKey,
  type StockItem,
  type ActivePosition,
  type TradeRecord,
  type ExitReasonKey,
  type TradingSettings,
} from './types/trading';
import { createTranslator } from './data/translations';
import { INITIAL_STOCKS } from './data/stocks';
import { PositionCard } from './components/PositionCard';
import { MarketScanner } from './components/MarketScanner';
import { TradeHistory } from './components/TradeHistory';
import { LearnTab } from './components/LearnTab';
import { SettingsTab } from './components/SettingsTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { BrokerConnectPanel } from './components/BrokerConnectPanel';
import { AIVoiceAssistant } from './components/AIVoiceAssistant';
import type { DailyVoiceSnapshot } from './components/StockChartModal';
import {
  applyDemoBuySlippage,
  applyDemoSellSlippage,
  computeMovingAverage,
  evaluateAutomatedStrategy,
  getDailyProfitTargetRupees,
  getEffectiveTargetPrice,
  getMaxSimultaneousTrades,
  getPerTradeAllocation,
} from './utils/tradingStrategy';
import { isNifty50Stock } from './data/stocks';
import { useOnlineStatus } from './hooks/usePWAInstall';

function formatNowTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatInr(amount: number, decimals = 2): string {
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const MAX_BUDGET = 100000;
const BASE_PRESETS = [100, 500, 1000, 10000];
const ADD_INCREMENTS = [500, 1000, 10000, 50000];
const LANG_STORAGE_KEY = 'easy_auto_trade_lang';
const LEGACY_SETTINGS_KEY = 'easy_auto_trade_settings_v1';
const SETTINGS_STORAGE_KEY = 'easy_auto_trade_settings_v2';

interface KiteQuoteApiResponse {
  stocks?: Array<{
    symbol: string;
    name: string;
    sector: string;
    price: number;
    prevPrice: number;
    momentumScore: number;
    isSafeToBuy: boolean;
  }>;
  error?: string;
}

interface KitePortfolioApiResponse {
  availableCash?: number;
  totalDayPnl?: number;
  openPositions?: Array<{
    symbol: string;
    quantity: number;
    buyPrice: number;
    currentPrice: number;
    pnl: number;
  }>;
  error?: string;
}

function loadSavedSettings(): TradingSettings {
  try {
    const rawV2 = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<TradingSettings>;
      return {
        ...DEFAULT_TRADING_SETTINGS,
        ...parsed,
      };
    }
    const rawV1 = window.localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as Partial<TradingSettings>;
      return {
        ...DEFAULT_TRADING_SETTINGS,
        ...parsed,
        marketCheckIntervalMin: DEFAULT_TRADING_SETTINGS.marketCheckIntervalMin,
      };
    }
    return DEFAULT_TRADING_SETTINGS;
  } catch {
    return DEFAULT_TRADING_SETTINGS;
  }
}

export default function App() {
  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ta' || saved === 'en' || saved === 'hi') {
        return saved;
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }
    return 'ta';
  });

  const [settings, setSettings] = useState<TradingSettings>(loadSavedSettings);
  const [selectedTab, setSelectedTab] = useState<'trade' | 'learn' | 'settings'>(
    'trade'
  );
  const [aiVoiceOpen, setAiVoiceOpen] = useState<boolean>(false);
  const [tradingMode, setTradingMode] = useState<TradingMode>('demo');
  const [brokerStatus, setBrokerStatus] = useState<BrokerStatus | null>(null);
  const [brokerLoading, setBrokerLoading] = useState<boolean>(false);
  const [liveConfirmed, setLiveConfirmed] = useState<boolean>(false);
  const [tradeError, setTradeError] = useState<string | null>(null);

  const [selectedBudget, setSelectedBudget] = useState<number>(500);
  const [walletBalance, setWalletBalance] = useState<number>(500);
  const [liveCashBalance, setLiveCashBalance] = useState<number>(0);
  const [customAmountInput, setCustomAmountInput] = useState<string>('500');
  const [totalDailyPnl, setTotalDailyPnl] = useState<number>(0);
  const [dailyTradesCount, setDailyTradesCount] = useState<number>(0);
  const [feeGuardSkipped, setFeeGuardSkipped] = useState<boolean>(false);
  const [killSwitchBusy, setKillSwitchBusy] = useState<boolean>(false);
  const [isBotRunning, setIsBotRunning] = useState<boolean>(false);
  const [statusKey, setStatusKey] = useState<BotStatusKey>('idle');
  const [activePositions, setActivePositions] = useState<ActivePosition[]>([]);
  const [tradeHistory, setTradeHistory] = useState<TradeRecord[]>([]);
  const [marketStocks, setMarketStocks] = useState<StockItem[]>(() =>
    INITIAL_STOCKS.map((s) => ({ ...s, history: [...s.history] }))
  );
  const [lastMarketCheckAt, setLastMarketCheckAt] = useState<number | null>(
    null
  );
  const [countdownNowMs, setCountdownNowMs] = useState<number>(() => Date.now());

  const liveTickInFlightRef = useRef(false);

  const stateRef = useRef({
    tradingMode,
    selectedBudget,
    walletBalance,
    totalDailyPnl,
    dailyTradesCount,
    activePositions,
    marketStocks,
    isBotRunning,
    settings,
    lastMarketCheckAt,
  });

  stateRef.current = {
    tradingMode,
    selectedBudget,
    walletBalance,
    totalDailyPnl,
    dailyTradesCount,
    activePositions,
    marketStocks,
    isBotRunning,
    settings,
    lastMarketCheckAt,
  };

  const tr = createTranslator(lang);
  const isOnline = useOnlineStatus();

  const dailyProfitTargetRupees = getDailyProfitTargetRupees(
    settings,
    selectedBudget
  );
  const isDailyLossLimitHit =
    settings.dailyLossLimitEnabled &&
    totalDailyPnl <= -Math.abs(settings.dailyLossLimitAmount);
  const isDailyProfitTargetHit =
    settings.dailyProfitTargetEnabled &&
    dailyProfitTargetRupees > 0 &&
    totalDailyPnl >= dailyProfitTargetRupees;
  const isDailyMaxTradesHit =
    settings.dailyMaxTradesEnabled &&
    dailyTradesCount >= settings.maxTradesPerDay;

  const maxSlots = getMaxSimultaneousTrades(settings);
  const perTradeBudget = getPerTradeAllocation(selectedBudget, maxSlots);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang]);

  const handleSaveSettings = (next: TradingSettings) => {
    setSettings(next);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  // Sync live broker quotes & account margins/positions (supports Multi-Trade across any broker)
  const syncLiveBrokerData = useCallback(async () => {
    try {
      const [quotesResp, portfolioResp] = await Promise.all([
        fetch('/api/broker/quotes', { credentials: 'include' }),
        fetch('/api/broker/portfolio', { credentials: 'include' }),
      ]);

      if (quotesResp.ok) {
        const qData = (await quotesResp.json()) as KiteQuoteApiResponse;
        if (qData.stocks && qData.stocks.length > 0) {
          setMarketStocks((prev) =>
            qData.stocks!.map((item) => {
              const existing = prev.find((p) => p.symbol === item.symbol);
              const nextHistory = existing
                ? [...existing.history.slice(-11), item.price]
                : [item.prevPrice || item.price, item.price];
              return {
                ...item,
                history: nextHistory,
              };
            })
          );
        }
      }

      if (portfolioResp.ok) {
        const pData = (await portfolioResp.json()) as KitePortfolioApiResponse;
        if (typeof pData.availableCash === 'number') {
          setLiveCashBalance(pData.availableCash);
        }
        if (typeof pData.totalDayPnl === 'number') {
          setTotalDailyPnl(pData.totalDayPnl);
        }
        if (Array.isArray(pData.openPositions)) {
          const slMult = 1 - stateRef.current.settings.stopLossPercent / 100;
          const tpMult = 1 + stateRef.current.settings.takeProfitPercent / 100;

          setActivePositions((prev) =>
            pData.openPositions!.map((op) => {
              const existing = prev.find(
                (p) => p.isLive && p.symbol === op.symbol
              );
              if (existing) {
                const nextLivePrice = op.currentPrice || existing.currentPrice;
                let nextPeak = existing.peakPrice ?? null;
                if (typeof nextPeak === 'number' && nextPeak > 0) {
                  nextPeak = Math.max(nextPeak, nextLivePrice);
                } else if (nextLivePrice >= existing.targetPrice) {
                  nextPeak = nextLivePrice;
                }
                return {
                  ...existing,
                  currentPrice: nextLivePrice,
                  peakPrice: nextPeak,
                  buyPrice: op.buyPrice || existing.buyPrice,
                  quantity: op.quantity,
                };
              }
              const meta = INITIAL_STOCKS.find((s) => s.symbol === op.symbol);
              const targetPrice = round2(op.buyPrice * tpMult);
              const livePrice = op.currentPrice || op.buyPrice;
              return {
                id: `live-${op.symbol}-${Date.now()}`,
                symbol: op.symbol,
                name: meta?.name || op.symbol,
                buyPrice: op.buyPrice,
                investedAmount: round2(op.buyPrice * op.quantity),
                stopLossPrice: round2(op.buyPrice * slMult),
                targetPrice,
                currentPrice: livePrice,
                peakPrice: livePrice >= targetPrice ? livePrice : null,
                openedAt: formatNowTime(),
                openedTimestamp: Date.now(),
                quantity: op.quantity,
                isLive: true,
              };
            })
          );
        }
      }
    } catch {
      // Keep current display on transient polling failure
    }
  }, []);

  const fetchBrokerStatus = useCallback(async () => {
    setBrokerLoading(true);
    try {
      const resp = await fetch('/api/broker/status', { credentials: 'include' });
      if (resp.ok) {
        const data = (await resp.json()) as BrokerStatus;
        setBrokerStatus(data);
        if (data.connected && stateRef.current.tradingMode === 'live') {
          await syncLiveBrokerData();
        }
      }
    } catch {
      // Server unavailable
    } finally {
      setBrokerLoading(false);
    }
  }, [syncLiveBrokerData]);

  useEffect(() => {
    void fetchBrokerStatus();
  }, [fetchBrokerStatus]);

  const closeDemoPosition = useCallback(
    (pos: ActivePosition, reasonKey: ExitReasonKey) => {
      const curSettings = stateRef.current.settings;
      const sellFillPrice = applyDemoSellSlippage(
        pos.currentPrice,
        curSettings.realisticDemoExecution
      );
      const grossPnl = round2(
        pos.investedAmount * ((sellFillPrice - pos.buyPrice) / pos.buyPrice)
      );
      const feeAmount = curSettings.realisticDemoExecution
        ? Math.max(0, Number(curSettings.tradeFeePerTrade) || 0)
        : 0;
      const netPnl = round2(grossPnl - feeAmount);
      const pnlPercent = round2((netPnl / pos.investedAmount) * 100);
      const returnedCapital = round2(pos.investedAmount + netPnl);

      const newRecord: TradeRecord = {
        id: `${pos.symbol}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        symbol: pos.symbol,
        buyPrice: pos.buyPrice,
        sellPrice: sellFillPrice,
        investedAmount: pos.investedAmount,
        pnl: netPnl,
        grossPnl,
        feeAmount,
        pnlPercent,
        exitReasonKey: reasonKey,
        timeText: formatNowTime(),
        isLive: false,
      };

      const nextDailyPnl = round2(stateRef.current.totalDailyPnl + netPnl);
      const {
        dailyLossLimitEnabled,
        dailyLossLimitAmount,
        dailyProfitTargetEnabled,
        dailyProfitTargetPercent,
      } = curSettings;
      const profitTargetRupees = round2(
        stateRef.current.selectedBudget * ((dailyProfitTargetPercent || 2) / 100)
      );
      const limitBreached =
        dailyLossLimitEnabled && nextDailyPnl <= -Math.abs(dailyLossLimitAmount);
      const profitHit =
        dailyProfitTargetEnabled &&
        profitTargetRupees > 0 &&
        nextDailyPnl >= profitTargetRupees;

      setWalletBalance((prev) => round2(prev + returnedCapital));
      setTotalDailyPnl(nextDailyPnl);
      setTradeHistory((prev) => [newRecord, ...prev]);
      setActivePositions((prev) => prev.filter((p) => p.id !== pos.id));

      if (limitBreached) {
        setIsBotRunning(false);
        setStatusKey('limit_reached');
      } else if (profitHit) {
        setIsBotRunning(false);
        setStatusKey('profit_target_reached');
      } else {
        setStatusKey((prev) =>
          stateRef.current.isBotRunning
            ? stateRef.current.activePositions.length > 1
              ? 'holding'
              : 'scanning'
            : prev === 'limit_reached' || prev === 'profit_target_reached'
              ? prev
              : 'idle'
        );
      }
    },
    []
  );

  const exitLiveBrokerPosition = useCallback(
    async (pos: ActivePosition, reasonKey: ExitReasonKey) => {
      if (!pos.quantity || pos.quantity < 1) return;
      const curSettings = stateRef.current.settings;
      const { marketProtectionEnabled, marketProtectionPercent } = curSettings;
      const resp = await fetch('/api/broker/orders/exit', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: pos.symbol,
          quantity: pos.quantity,
          slOrderId: pos.slOrderId ?? undefined,
          marketProtectionPercent: marketProtectionEnabled
            ? marketProtectionPercent
            : 0,
          referencePrice: pos.currentPrice,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        exitOrderId?: string;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to exit live broker position');
      }

      const grossPnl = round2(
        pos.investedAmount * ((pos.currentPrice - pos.buyPrice) / pos.buyPrice)
      );
      const feeAmount = Math.max(0, Number(curSettings.tradeFeePerTrade) || 0);
      const netPnl = round2(grossPnl - feeAmount);
      const pnlPercent = round2((netPnl / pos.investedAmount) * 100);

      setTradeHistory((prev) => [
        {
          id: data.exitOrderId || `${pos.symbol}-${Date.now()}`,
          symbol: pos.symbol,
          buyPrice: pos.buyPrice,
          sellPrice: pos.currentPrice,
          investedAmount: pos.investedAmount,
          pnl: netPnl,
          grossPnl,
          feeAmount,
          pnlPercent,
          exitReasonKey: reasonKey,
          timeText: formatNowTime(),
          orderId: data.exitOrderId,
          isLive: true,
        },
        ...prev,
      ]);
      setActivePositions((prev) => prev.filter((p) => p.id !== pos.id));
      await syncLiveBrokerData();
    },
    [syncLiveBrokerData]
  );

  // Real connected broker live trading tick (supports full auto mode or auto-monitoring of manual buys)
  const runLiveBrokerTick = useCallback(
    async (allowNewEntries = true) => {
      if (liveTickInFlightRef.current) return;
      liveTickInFlightRef.current = true;

      try {
        const {
          settings: curSettings,
          totalDailyPnl: curDailyPnl,
          dailyTradesCount: curTradesCount,
          selectedBudget: curBudget,
        } = stateRef.current;

        const profitTargetRupees = getDailyProfitTargetRupees(
          curSettings,
          curBudget
        );
        const lossBreached =
          curSettings.dailyLossLimitEnabled &&
          curDailyPnl <= -Math.abs(curSettings.dailyLossLimitAmount);
        const profitTargetHit =
          curSettings.dailyProfitTargetEnabled &&
          profitTargetRupees > 0 &&
          curDailyPnl >= profitTargetRupees;
        const maxTradesHit =
          curSettings.dailyMaxTradesEnabled &&
          curTradesCount >= curSettings.maxTradesPerDay;

        if (allowNewEntries && lossBreached) {
          setIsBotRunning(false);
          setStatusKey('limit_reached');
          return;
        }
        if (allowNewEntries && profitTargetHit) {
          setIsBotRunning(false);
          setStatusKey('profit_target_reached');
          return;
        }
        if (allowNewEntries && maxTradesHit) {
          setIsBotRunning(false);
          setStatusKey('max_trades_reached');
          return;
        }

        const quotesResp = await fetch('/api/broker/quotes', {
          credentials: 'include',
        });
        const quotesJson = (await quotesResp
          .json()
          .catch(() => ({}))) as KiteQuoteApiResponse;
        if (!quotesResp.ok || !quotesJson.stocks) {
          throw new Error(
            quotesJson.error || 'Failed to fetch live NSE quotes'
          );
        }

        const freshStocks: StockItem[] = quotesJson.stocks.map((item) => {
          const existing = stateRef.current.marketStocks.find(
            (s) => s.symbol === item.symbol
          );
          const nextHistory = existing
            ? [...existing.history.slice(-19), item.price]
            : [item.prevPrice || item.price, item.price];
          const ma = computeMovingAverage(nextHistory, item.price);
          const openingRangeHigh =
            existing?.openingRangeHigh ??
            round2(Math.max(item.prevPrice || item.price, item.price * 0.998));
          const volumeRatio = existing?.volumeRatio ?? (item.momentumScore >= 75 ? 1.6 : 1.05);
          const nifty50 = isNifty50Stock(item.symbol);
          return {
            ...item,
            history: nextHistory,
            openingRangeHigh,
            movingAverage: ma,
            volumeRatio,
            isNifty50: nifty50,
            signalMatchesOrbVolume:
              item.price > openingRangeHigh &&
              volumeRatio >= (curSettings.volumeSpikeMultiplier || 1.5) &&
              item.price > ma,
          };
        });
        setMarketStocks(freshStocks);

        const nowMs = Date.now();
        const livePositions = stateRef.current.activePositions.filter(
          (p) => p.isLive
        );
        const nonLivePositions = stateRef.current.activePositions.filter(
          (p) => !p.isLive
        );

        // Evaluate exits & optional new entry allocation via unified evaluateAutomatedStrategy
        const strategy = evaluateAutomatedStrategy({
          activePositions: livePositions,
          marketStocks: freshStocks,
          totalBudget: curBudget,
          settings: curSettings,
          nowMs,
          lastMarketCheckTime: stateRef.current.lastMarketCheckAt,
          minAllocation: 100,
          requireAffordableSharePrice: true,
          dailyLossLimitHit: !allowNewEntries || lossBreached,
          dailyProfitTargetHit: profitTargetHit,
          dailyMaxTradesHit: maxTradesHit,
        });

        setFeeGuardSkipped(strategy.skippedDueToFeeGuard);

        if (
          allowNewEntries &&
          strategy.didCheckMarket &&
          strategy.checkedAt !== null
        ) {
          stateRef.current.lastMarketCheckAt = strategy.checkedAt;
          setLastMarketCheckAt(strategy.checkedAt);
        }

        // 1. Execute any triggered live exits
        for (const item of strategy.positionsToExit) {
          await exitLiveBrokerPosition(item.position, item.exitReason);
        }

        const surviving = [...nonLivePositions, ...strategy.survivingPositions];
        setActivePositions(surviving);

        // 2. Execute new entry if Automatic Bot is active and allocated an open slot
        if (allowNewEntries && strategy.newEntry) {
          const { stock: chosen, allocation: slotBudget } = strategy.newEntry;
          const entryResp = await fetch('/api/broker/orders/entry', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              symbol: chosen.symbol,
              budget: slotBudget,
              stopLossPercent: curSettings.stopLossPercent,
              takeProfitPercent: curSettings.takeProfitPercent,
              marketProtectionPercent: curSettings.marketProtectionEnabled
                ? curSettings.marketProtectionPercent
                : 0,
            }),
          });
          const entryData = (await entryResp.json().catch(() => ({}))) as {
            orderId?: string;
            slOrderId?: string | null;
            quantity?: number;
            buyPrice?: number;
            investedAmount?: number;
            stopLossPrice?: number;
            targetPrice?: number;
            error?: string;
          };
          if (!entryResp.ok || !entryData.orderId || !entryData.buyPrice) {
            throw new Error(entryData.error || 'Live order rejected by broker');
          }

          const invested = entryData.investedAmount ?? slotBudget;
          const newPos: ActivePosition = {
            id: entryData.orderId,
            symbol: chosen.symbol,
            name: chosen.name,
            buyPrice: entryData.buyPrice,
            investedAmount: invested,
            stopLossPrice:
              entryData.stopLossPrice ??
              round2(
                entryData.buyPrice * (1 - curSettings.stopLossPercent / 100)
              ),
            targetPrice: getEffectiveTargetPrice(
              entryData.buyPrice,
              invested,
              curSettings
            ),
            currentPrice: entryData.buyPrice,
            peakPrice: null,
            openedAt: formatNowTime(),
            openedTimestamp: Date.now(),
            slBreachedAt: null,
            quantity: entryData.quantity,
            orderId: entryData.orderId,
            slOrderId: entryData.slOrderId ?? null,
            isLive: true,
            isManual: false,
            autoProtect: true,
          };

          setActivePositions((prev) => [...prev, newPos]);
          setDailyTradesCount((prev) => prev + 1);
          setStatusKey('holding');
          setTradeError(null);
          await syncLiveBrokerData();
        } else if (allowNewEntries) {
          setStatusKey(surviving.length === 0 ? 'scanning' : 'holding');
        } else {
          setStatusKey(surviving.length > 0 ? 'holding' : 'idle');
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Live broker execution error';
        setTradeError(msg);
        if (allowNewEntries) {
          setIsBotRunning(false);
          setStatusKey('idle');
        }
      } finally {
        liveTickInFlightRef.current = false;
      }
    },
    [exitLiveBrokerPosition, syncLiveBrokerData]
  );

  // Safe Practice (Demo) tick supporting BOTH Automatic Bot and Auto-Protected Manual holds
  // Includes realistic Demo slippage, ₹20 trade cost, fee-adjusted target, and daily limits
  const runDemoTick = useCallback((allowNewEntries = true) => {
    const {
      walletBalance: curWallet,
      activePositions: curPositions,
      marketStocks: curStocks,
      totalDailyPnl: curDailyPnl,
      dailyTradesCount: curTradesCount,
      selectedBudget: curBudget,
      settings: curSettings,
    } = stateRef.current;

    const profitTargetRupees = getDailyProfitTargetRupees(
      curSettings,
      curBudget
    );
    const initialLossBreached =
      curSettings.dailyLossLimitEnabled &&
      curDailyPnl <= -Math.abs(curSettings.dailyLossLimitAmount);
    const initialProfitTargetHit =
      curSettings.dailyProfitTargetEnabled &&
      profitTargetRupees > 0 &&
      curDailyPnl >= profitTargetRupees;
    const initialMaxTradesHit =
      curSettings.dailyMaxTradesEnabled &&
      curTradesCount >= curSettings.maxTradesPerDay;

    // 1. Enforce Daily Limits for Automatic entries
    if (allowNewEntries && initialLossBreached) {
      setIsBotRunning(false);
      setStatusKey('limit_reached');
      return;
    }
    if (allowNewEntries && initialProfitTargetHit) {
      setIsBotRunning(false);
      setStatusKey('profit_target_reached');
      return;
    }

    // 2. Update market prices, 15m ORB, volume ratio, MA & momentum scores across all 10 sectors
    const updatedStocks: StockItem[] = curStocks.map((stock) => {
      const deltaPercent = Math.random() * 1.8 - 0.8;
      const nextPrice = Math.max(
        1,
        round2(stock.price * (1 + deltaPercent / 100))
      );
      const scoreShift = Math.floor(Math.random() * 15) - 7;
      const nextScore = Math.max(
        15,
        Math.min(95, Math.round(stock.momentumScore + scoreShift))
      );
      const nextHistory = [...stock.history.slice(-19), nextPrice];
      const nextMa = computeMovingAverage(nextHistory, nextPrice);
      const orbHigh =
        stock.openingRangeHigh ??
        round2(Math.max(stock.prevPrice, nextPrice * 0.997));
      const baseVolRatio = stock.volumeRatio ?? 1.1;
      const volShift = Math.random() * 0.45 - 0.2;
      const nextVolRatio = Math.max(
        0.5,
        Math.min(3.2, round2(baseVolRatio + volShift + (nextScore >= 75 ? 0.08 : -0.04)))
      );
      const avgVol = stock.avgVolume ?? 100000;
      const nextVol = Math.round(avgVol * nextVolRatio);
      const nifty50 = stock.isNifty50 ?? isNifty50Stock(stock.symbol);

      return {
        ...stock,
        prevPrice: stock.price,
        price: nextPrice,
        momentumScore: nextScore,
        isSafeToBuy: nextScore >= 65,
        history: nextHistory,
        openingRangeHigh: orbHigh,
        movingAverage: nextMa,
        avgVolume: avgVol,
        volume: nextVol,
        volumeRatio: nextVolRatio,
        isNifty50: nifty50,
        signalMatchesOrbVolume:
          nextPrice > orbHigh &&
          nextVolRatio >= (curSettings.volumeSpikeMultiplier || 1.5) &&
          nextPrice > nextMa,
      };
    });

    const nowMs = Date.now();
    const priceOverrides = new Map<string, number>();

    for (const pos of curPositions) {
      const movePercent = Math.random() * 3.2 - 1.2;
      const nextPosPrice = Math.max(
        1,
        round2(pos.currentPrice * (1 + movePercent / 100))
      );
      priceOverrides.set(pos.symbol, nextPosPrice);
    }

    const syncedStocks = updatedStocks.map((s) => {
      const override = priceOverrides.get(s.symbol);
      if (override === undefined) return s;
      return {
        ...s,
        prevPrice: s.price,
        price: override,
        history: [...s.history.slice(0, -1), override],
      };
    });

    // 3. Evaluate open position exits first (Fee-adjusted Target + Peak Tracking & Trailing Gap, SL, Duration)
    const exitPass = evaluateAutomatedStrategy({
      activePositions: curPositions,
      marketStocks: syncedStocks,
      totalBudget: curBudget,
      settings: curSettings,
      nowMs,
      positionPriceOverrides: priceOverrides,
      dailyLossLimitHit: true, // Defer new entry until wallet & daily P&L reflect closed trades
    });

    let workingWallet = curWallet;
    let workingDailyPnl = curDailyPnl;
    const closedRecords: TradeRecord[] = [];
    const survivingPositions: ActivePosition[] = [
      ...exitPass.survivingPositions,
    ];

    for (const { position: updatedPos, exitReason } of exitPass.positionsToExit) {
      const sellFillPrice = applyDemoSellSlippage(
        updatedPos.currentPrice,
        curSettings.realisticDemoExecution
      );
      const grossPnl = round2(
        updatedPos.investedAmount *
          ((sellFillPrice - updatedPos.buyPrice) / updatedPos.buyPrice)
      );
      const feeAmount = curSettings.realisticDemoExecution
        ? Math.max(0, Number(curSettings.tradeFeePerTrade) || 0)
        : 0;
      const netPnl = round2(grossPnl - feeAmount);
      const pnlPercent = round2((netPnl / updatedPos.investedAmount) * 100);
      workingWallet = round2(
        workingWallet + updatedPos.investedAmount + netPnl
      );
      workingDailyPnl = round2(workingDailyPnl + netPnl);
      closedRecords.push({
        id: `${updatedPos.symbol}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        symbol: updatedPos.symbol,
        buyPrice: updatedPos.buyPrice,
        sellPrice: sellFillPrice,
        investedAmount: updatedPos.investedAmount,
        pnl: netPnl,
        grossPnl,
        feeAmount,
        pnlPercent,
        exitReasonKey: exitReason,
        timeText: formatNowTime(),
        isLive: false,
      });
    }

    // Re-check Daily Loss Limit and Daily Profit Target after closed trades
    const limitBreached =
      curSettings.dailyLossLimitEnabled &&
      workingDailyPnl <= -Math.abs(curSettings.dailyLossLimitAmount);
    const profitTargetHit =
      curSettings.dailyProfitTargetEnabled &&
      profitTargetRupees > 0 &&
      workingDailyPnl >= profitTargetRupees;

    let addedTradesCount = 0;

    // 4. Evaluate new automatic trade entry only when Automatic Bot is running
    if (allowNewEntries) {
      const entryPass = evaluateAutomatedStrategy({
        activePositions: survivingPositions,
        marketStocks: syncedStocks,
        totalBudget: curBudget,
        availableCash: workingWallet,
        settings: curSettings,
        nowMs,
        lastMarketCheckTime: stateRef.current.lastMarketCheckAt,
        minAllocation: 10,
        requireAffordableSharePrice: true,
        dailyLossLimitHit: limitBreached,
        dailyProfitTargetHit: profitTargetHit,
        dailyMaxTradesHit: initialMaxTradesHit,
      });

      setFeeGuardSkipped(entryPass.skippedDueToFeeGuard);

      if (entryPass.didCheckMarket && entryPass.checkedAt !== null) {
        stateRef.current.lastMarketCheckAt = entryPass.checkedAt;
        setLastMarketCheckAt(entryPass.checkedAt);
      }

      if (entryPass.newEntry) {
        const { stock: chosen, allocation } = entryPass.newEntry;
        const fillBuyPrice = applyDemoBuySlippage(
          chosen.price,
          curSettings.realisticDemoExecution
        );
        workingWallet = round2(workingWallet - allocation);
        addedTradesCount = 1;
        survivingPositions.push({
          id: `demo-${chosen.symbol}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          symbol: chosen.symbol,
          name: chosen.name,
          buyPrice: fillBuyPrice,
          investedAmount: allocation,
          stopLossPrice: round2(
            fillBuyPrice * (1 - curSettings.stopLossPercent / 100)
          ),
          targetPrice: getEffectiveTargetPrice(
            fillBuyPrice,
            allocation,
            curSettings
          ),
          currentPrice: fillBuyPrice,
          peakPrice: null,
          openedAt: formatNowTime(),
          openedTimestamp: nowMs,
          slBreachedAt: null,
          isLive: false,
          isManual: false,
          autoProtect: true,
        });
      }
    }

    setMarketStocks(syncedStocks);
    setWalletBalance(workingWallet);
    setTotalDailyPnl(workingDailyPnl);
    if (addedTradesCount > 0) {
      setDailyTradesCount((prev) => prev + addedTradesCount);
    }
    if (closedRecords.length > 0) {
      setTradeHistory((prev) => [...closedRecords.reverse(), ...prev]);
    }
    setActivePositions(survivingPositions);

    if (limitBreached) {
      setIsBotRunning(false);
      setStatusKey('limit_reached');
    } else if (profitTargetHit) {
      setIsBotRunning(false);
      setStatusKey('profit_target_reached');
    } else if (allowNewEntries && initialMaxTradesHit && survivingPositions.length === 0) {
      setIsBotRunning(false);
      setStatusKey('max_trades_reached');
    } else if (allowNewEntries) {
      setStatusKey(survivingPositions.length > 0 ? 'holding' : 'scanning');
    } else {
      setStatusKey(survivingPositions.length > 0 ? 'holding' : 'idle');
    }
  }, []);

  const hasActivePositions = activePositions.length > 0;

  useEffect(() => {
    if (!isBotRunning && !hasActivePositions) return;

    if (tradingMode === 'live') {
      if (!isBotRunning && !activePositions.some((p) => p.isLive)) return;
      if (isBotRunning) {
        void runLiveBrokerTick(true);
      }
      const timer = window.setInterval(() => {
        void runLiveBrokerTick(isBotRunning);
      }, 3000);
      return () => window.clearInterval(timer);
    }

    const timer = window.setInterval(() => {
      runDemoTick(isBotRunning);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [
    isBotRunning,
    hasActivePositions,
    tradingMode,
    runLiveBrokerTick,
    runDemoTick,
  ]);

  useEffect(() => {
    if (!isBotRunning) return;
    const interval = window.setInterval(() => {
      setCountdownNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isBotRunning]);

  const handleSwitchMode = (nextMode: TradingMode) => {
    if (nextMode === tradingMode) return;
    setIsBotRunning(false);
    setLastMarketCheckAt(null);
    setStatusKey('idle');
    setTradeError(null);
    setActivePositions([]);
    stateRef.current.tradingMode = nextMode;
    setTradingMode(nextMode);
    if (nextMode === 'live') {
      void fetchBrokerStatus();
    } else {
      setWalletBalance(selectedBudget);
      setTotalDailyPnl(0);
      setMarketStocks(
        INITIAL_STOCKS.map((s) => ({ ...s, history: [...s.history] }))
      );
    }
  };

  const handleSelectBudget = (amount: number) => {
    if (isBotRunning) return;
    const clamped = Math.min(MAX_BUDGET, Math.max(100, round2(amount)));
    setSelectedBudget(clamped);
    setCustomAmountInput(String(clamped));
    if (tradingMode === 'demo') {
      setWalletBalance(clamped);
      setTotalDailyPnl(0);
      setActivePositions([]);
      setTradeHistory([]);
      setStatusKey('idle');
    }
  };

  const handleAddCapital = (addAmt: number) => {
    if (isBotRunning || !Number.isFinite(addAmt) || addAmt <= 0) return;
    if (tradingMode === 'live') {
      const nextBudget = Math.min(MAX_BUDGET, round2(selectedBudget + addAmt));
      setSelectedBudget(nextBudget);
      setCustomAmountInput(String(nextBudget));
      return;
    }

    const invested = activePositions.reduce(
      (sum, p) => sum + p.investedAmount,
      0
    );
    const currentTotal = round2(walletBalance + invested);
    const availableRoom = round2(MAX_BUDGET - currentTotal);
    if (availableRoom <= 0) return;

    const actualAdd = Math.min(round2(addAmt), availableRoom);
    const nextBudget = Math.min(MAX_BUDGET, round2(selectedBudget + actualAdd));
    setWalletBalance((prev) => round2(prev + actualAdd));
    setSelectedBudget(nextBudget);
    setCustomAmountInput(String(nextBudget));
  };

  const handleCustomAmountChange = (rawValue: string) => {
    setCustomAmountInput(rawValue);
    if (isBotRunning) return;
    const parsed = Number(rawValue.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed < 100) return;
    const clamped = Math.min(MAX_BUDGET, round2(parsed));
    setSelectedBudget(clamped);
    if (tradingMode === 'demo' && activePositions.length === 0) {
      setWalletBalance(clamped);
      setTotalDailyPnl(0);
    }
  };

  const handleCustomAmountSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(customAmountInput.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    handleSelectBudget(parsed);
  };

  const handleResetCapital = () => {
    setIsBotRunning(false);
    setTradeError(null);
    setFeeGuardSkipped(false);
    setDailyTradesCount(0);
    setStatusKey('idle');
    if (tradingMode === 'demo') {
      setWalletBalance(selectedBudget);
      setCustomAmountInput(String(selectedBudget));
      setTotalDailyPnl(0);
      setActivePositions([]);
      setTradeHistory([]);
      setMarketStocks(
        INITIAL_STOCKS.map((s) => ({ ...s, history: [...s.history] }))
      );
    } else {
      setSelectedBudget(500);
      setCustomAmountInput('500');
      void fetchBrokerStatus();
    }
  };

  const handleToggleBot = () => {
    setTradeError(null);
    setFeeGuardSkipped(false);
    if (isBotRunning) {
      setIsBotRunning(false);
      setLastMarketCheckAt(null);
      setStatusKey(activePositions.length > 0 ? 'holding' : 'idle');
      return;
    }

    if (isDailyLossLimitHit) {
      setTradeError(tr('status_limit_reached'));
      setStatusKey('limit_reached');
      return;
    }
    if (isDailyProfitTargetHit) {
      setTradeError(tr('status_profit_target_reached'));
      setStatusKey('profit_target_reached');
      return;
    }
    if (isDailyMaxTradesHit) {
      setTradeError(tr('status_max_trades_reached'));
      setStatusKey('max_trades_reached');
      return;
    }

    if (tradingMode === 'live') {
      if (!brokerStatus?.connected) {
        setTradeError(tr('broker_connect_first'));
        return;
      }
      if (!liveConfirmed) {
        setTradeError(tr('broker_live_confirm_label'));
        return;
      }
    } else if (activePositions.length === 0 && walletBalance < 10) {
      setWalletBalance(selectedBudget);
      setTotalDailyPnl(0);
    }

    stateRef.current.lastMarketCheckAt = null;
    setLastMarketCheckAt(null);
    setCountdownNowMs(Date.now());
    setIsBotRunning(true);
    setStatusKey(activePositions.length > 0 ? 'holding' : 'scanning');
  };

  const handleManualBuy = async (
    stock: StockItem,
    requestedAmount: number,
    autoProtect = true
  ): Promise<{ ok: boolean; message?: string }> => {
    setTradeError(null);
    if (isDailyLossLimitHit) {
      const msg = tr('status_limit_reached');
      setTradeError(msg);
      return { ok: false, message: msg };
    }
    if (isDailyMaxTradesHit) {
      const msg = tr('status_max_trades_reached');
      setTradeError(msg);
      return { ok: false, message: msg };
    }

    const curSettings = stateRef.current.settings;

    if (tradingMode === 'live') {
      if (!brokerStatus?.connected) {
        const msg = tr('broker_connect_first');
        setTradeError(msg);
        return { ok: false, message: msg };
      }
      if (!liveConfirmed) {
        const msg = tr('broker_live_confirm_label');
        setTradeError(msg);
        return { ok: false, message: msg };
      }

      const liveAmount = Math.min(
        MAX_BUDGET,
        Math.max(100, round2(requestedAmount || perTradeBudget || 100))
      );

      try {
        const entryResp = await fetch('/api/broker/orders/entry', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            symbol: stock.symbol,
            budget: liveAmount,
            stopLossPercent: curSettings.stopLossPercent,
            takeProfitPercent: curSettings.takeProfitPercent,
            marketProtectionPercent: curSettings.marketProtectionEnabled
              ? curSettings.marketProtectionPercent
              : 0,
          }),
        });
        const entryData = (await entryResp.json().catch(() => ({}))) as {
          orderId?: string;
          slOrderId?: string | null;
          quantity?: number;
          buyPrice?: number;
          investedAmount?: number;
          stopLossPrice?: number;
          targetPrice?: number;
          error?: string;
        };
        if (!entryResp.ok || !entryData.orderId || !entryData.buyPrice) {
          throw new Error(entryData.error || 'Live buy order failed');
        }

        const nowMs = Date.now();
        const invested = entryData.investedAmount ?? liveAmount;
        const newPos: ActivePosition = {
          id: entryData.orderId,
          symbol: stock.symbol,
          name: stock.name,
          buyPrice: entryData.buyPrice,
          investedAmount: invested,
          stopLossPrice:
            entryData.stopLossPrice ??
            round2(
              entryData.buyPrice * (1 - curSettings.stopLossPercent / 100)
            ),
          targetPrice: getEffectiveTargetPrice(
            entryData.buyPrice,
            invested,
            curSettings
          ),
          currentPrice: entryData.buyPrice,
          peakPrice: null,
          openedAt: formatNowTime(),
          openedTimestamp: nowMs,
          slBreachedAt: null,
          quantity: entryData.quantity,
          orderId: entryData.orderId,
          slOrderId: entryData.slOrderId ?? null,
          isLive: true,
          isManual: true,
          autoProtect,
        };
        setActivePositions((prev) => [...prev, newPos]);
        setDailyTradesCount((prev) => prev + 1);
        setStatusKey('holding');
        await syncLiveBrokerData();
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Manual live buy failed';
        setTradeError(msg);
        return { ok: false, message: msg };
      }
    }

    // Demo Mode Manual Buy (with simulated fill latency & slippage when Realistic Demo is ON)
    if (curSettings.realisticDemoExecution) {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
    }

    const available = round2(stateRef.current.walletBalance);
    const desired = round2(requestedAmount || perTradeBudget || 100);
    if (available < 10 || desired < 10) {
      const msg = tr('insufficient_balance_msg');
      setTradeError(msg);
      return { ok: false, message: msg };
    }
    const allocation = Math.min(available, desired);
    const fillBuyPrice = applyDemoBuySlippage(
      stock.price,
      curSettings.realisticDemoExecution
    );
    const nowMs = Date.now();
    const newDemoPos: ActivePosition = {
      id: `manual-${stock.symbol}-${nowMs}-${Math.random().toString(36).slice(2, 5)}`,
      symbol: stock.symbol,
      name: stock.name,
      buyPrice: fillBuyPrice,
      investedAmount: allocation,
      stopLossPrice: round2(
        fillBuyPrice * (1 - curSettings.stopLossPercent / 100)
      ),
      targetPrice: getEffectiveTargetPrice(
        fillBuyPrice,
        allocation,
        curSettings
      ),
      currentPrice: fillBuyPrice,
      peakPrice: null,
      openedAt: formatNowTime(),
      openedTimestamp: nowMs,
      slBreachedAt: null,
      isLive: false,
      isManual: true,
      autoProtect,
    };

    setWalletBalance((prev) => round2(Math.max(0, prev - allocation)));
    setActivePositions((prev) => [...prev, newDemoPos]);
    setDailyTradesCount((prev) => prev + 1);
    setStatusKey('holding');
    return { ok: true };
  };

  const handleManualExit = async (
    position: ActivePosition
  ): Promise<{ ok: boolean; message?: string }> => {
    if (position.isLive) {
      try {
        await exitLiveBrokerPosition(position, 'manual');
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Manual live exit failed';
        setTradeError(msg);
        return { ok: false, message: msg };
      }
    } else {
      closeDemoPosition(position, 'manual');
      return { ok: true };
    }
  };

  // Emergency Kill Switch: immediately stops the bot AND closes ALL open positions
  const handleKillSwitch = async () => {
    setKillSwitchBusy(true);
    setIsBotRunning(false);
    setLastMarketCheckAt(null);
    setFeeGuardSkipped(false);
    setTradeError(null);

    try {
      const openList = [...stateRef.current.activePositions];
      const curSettings = stateRef.current.settings;
      const demoPositions = openList.filter((p) => !p.isLive);
      const livePositions = openList.filter((p) => p.isLive);

      if (demoPositions.length > 0) {
        let addedWallet = 0;
        let addedPnl = 0;
        const closedDemoRecords: TradeRecord[] = [];
        const feeAmount = curSettings.realisticDemoExecution
          ? Math.max(0, Number(curSettings.tradeFeePerTrade) || 0)
          : 0;

        for (const pos of demoPositions) {
          const sellFill = applyDemoSellSlippage(
            pos.currentPrice,
            curSettings.realisticDemoExecution
          );
          const grossPnl = round2(
            pos.investedAmount * ((sellFill - pos.buyPrice) / pos.buyPrice)
          );
          const netPnl = round2(grossPnl - feeAmount);
          const pnlPercent = round2((netPnl / pos.investedAmount) * 100);
          addedWallet = round2(addedWallet + pos.investedAmount + netPnl);
          addedPnl = round2(addedPnl + netPnl);
          closedDemoRecords.push({
            id: `${pos.symbol}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            symbol: pos.symbol,
            buyPrice: pos.buyPrice,
            sellPrice: sellFill,
            investedAmount: pos.investedAmount,
            pnl: netPnl,
            grossPnl,
            feeAmount,
            pnlPercent,
            exitReasonKey: 'kill_switch',
            timeText: formatNowTime(),
            isLive: false,
          });
        }

        setWalletBalance((prev) => round2(prev + addedWallet));
        setTotalDailyPnl((prev) => round2(prev + addedPnl));
        setTradeHistory((prev) => [...closedDemoRecords.reverse(), ...prev]);
        setActivePositions((prev) => prev.filter((p) => p.isLive));
      }

      for (const pos of livePositions) {
        await exitLiveBrokerPosition(pos, 'kill_switch');
      }

      setStatusKey('idle');
    } catch (err) {
      setTradeError(
        err instanceof Error ? err.message : 'Kill Switch encountered an error'
      );
    } finally {
      setKillSwitchBusy(false);
    }
  };

  const totalUnrealizedAndInvested = activePositions.reduce((sum, pos) => {
    const unrealized =
      pos.investedAmount * ((pos.currentPrice - pos.buyPrice) / pos.buyPrice);
    return sum + pos.investedAmount + unrealized;
  }, 0);

  const displayBalance =
    tradingMode === 'live'
      ? liveCashBalance
      : round2(walletBalance + totalUnrealizedAndInvested);

  const effectiveBudgetCapRef =
    tradingMode === 'live' ? selectedBudget : displayBalance;

  const liveStartDisabled =
    tradingMode === 'live' &&
    !isBotRunning &&
    (!brokerStatus?.connected || !liveConfirmed);

  const activeSymbolsSet = new Set(activePositions.map((p) => p.symbol));

  const dailyLossUsed = totalDailyPnl < 0 ? Math.abs(totalDailyPnl) : 0;
  const dailyLossPct =
    settings.dailyLossLimitAmount > 0
      ? Math.min(100, (dailyLossUsed / settings.dailyLossLimitAmount) * 100)
      : 0;

  const marketCheckIntervalMs =
    Math.max(0, settings.marketCheckIntervalMin ?? 2.5) * 60 * 1000;
  const nextCheckRemainingMs =
    isBotRunning && lastMarketCheckAt !== null && marketCheckIntervalMs > 0
      ? Math.max(0, lastMarketCheckAt + marketCheckIntervalMs - countdownNowMs)
      : 0;

  const dailyVoiceSnapshot: DailyVoiceSnapshot = {
    tradingMode,
    walletBalance: displayBalance,
    selectedBudget,
    totalDailyPnl,
    dailyLossLimitEnabled: settings.dailyLossLimitEnabled,
    dailyLossLimitAmount: settings.dailyLossLimitAmount,
    isBotRunning,
    activePositions: activePositions.map((p) => ({
      symbol: p.symbol,
      buyPrice: p.buyPrice,
      currentPrice: p.currentPrice,
      investedAmount: p.investedAmount,
    })),
    completedTrades: tradeHistory.slice(0, 12).map((t) => ({
      symbol: t.symbol,
      pnl: t.pnl,
      pnlPercent: t.pnlPercent,
      exitReasonKey: t.exitReasonKey,
      timeText: t.timeText,
    })),
    topSafeStocks: marketStocks
      .filter((s) => s.isSafeToBuy)
      .sort((a, b) => b.momentumScore - a.momentumScore)
      .slice(0, 6)
      .map((s) => ({
        symbol: s.symbol,
        sector: s.sector,
        price: s.price,
        momentumScore: s.momentumScore,
      })),
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] pb-20 text-[#111917] md:pb-10">
      {/* Top Navigation Bar with Live Engine Indicator Light & Adjacent Settings Control */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8E5] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setSelectedTab('trade')}
            className="text-left text-base font-bold tracking-tight text-[#0D7A5F] whitespace-nowrap shrink-0 cursor-pointer sm:text-lg"
          >
            {tr('app_title')}
          </button>

          {/* Zone 2: Primary Nav Links */}
          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => setSelectedTab('trade')}
              className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTab === 'trade'
                  ? 'text-[#0D7A5F]'
                  : 'text-[#52605B] hover:text-[#111917]'
              }`}
            >
              {tr('tab_trade')}
              {selectedTab === 'trade' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0D7A5F]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSelectedTab('learn')}
              className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTab === 'learn'
                  ? 'text-[#0D7A5F]'
                  : 'text-[#52605B] hover:text-[#111917]'
              }`}
            >
              {tr('tab_learn')}
              {selectedTab === 'learn' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0D7A5F]" />
              )}
            </button>
          </nav>

          {/* Zone 3: Real Engine Indicator Light + Dedicated Settings Trigger + Language Switcher */}
          <div className="flex items-center gap-2.5 shrink-0 sm:gap-3">
            {/* Live Trading Engine Indicator Light */}
            <div
              className="flex items-center gap-1.5 text-xs font-medium text-[#3D4A45] whitespace-nowrap shrink-0"
              title={
                isDailyLossLimitHit
                  ? tr('status_limit_reached')
                  : isBotRunning
                    ? tr('indicator_active')
                    : tr('indicator_standby')
              }
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isDailyLossLimitHit
                    ? 'bg-[#DC2626]'
                    : isBotRunning
                      ? 'bg-[#16A34A]'
                      : 'bg-[#94A3B8]'
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {isBotRunning ? tr('indicator_active') : tr('indicator_standby')}
              </span>
            </div>

            {/* Dedicated Settings Page Button right next to the indicator light */}
            <button
              type="button"
              onClick={() => setSelectedTab('settings')}
              aria-label={tr('tab_settings')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTab === 'settings'
                  ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                  : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F] hover:text-[#0D7A5F]'
              }`}
            >
              <Settings className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{tr('tab_settings')}</span>
            </button>

            {/* AI Voice Analyst Tool Button */}
            <button
              type="button"
              onClick={() => setAiVoiceOpen(true)}
              aria-label={tr('ai_voice_btn')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#0D7A5F]/40 bg-[#EFF8F5] px-2.5 text-xs font-semibold text-[#0D7A5F] transition-colors hover:bg-[#0D7A5F] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{tr('ai_voice_btn')}</span>
            </button>

            {/* Instant Multilingual Switcher */}
            <div
              className="inline-flex items-center gap-0.5 rounded-lg bg-[#EEF3F1] p-1 shrink-0"
              role="group"
              aria-label="Language selector"
            >
              {(
                [
                  { code: 'ta', label: 'தமிழ்' },
                  { code: 'en', label: 'EN' },
                  { code: 'hi', label: 'हिंदी' },
                ] as const
              ).map((opt) => {
                const active = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-2.5 ${
                      active
                        ? 'bg-[#0D7A5F] text-white'
                        : 'text-[#3D4A45] hover:text-[#111917]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-6">
        {selectedTab === 'trade' ? (
          <div className="space-y-5">
            {/* Workspace Mode Switcher & Practice/Live Bar */}
            <div className="flex flex-col gap-3 border-b border-[#E2E8E5] pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <div
                  className="inline-flex items-center gap-1 rounded-lg bg-[#E9EFEC] p-1"
                  role="tablist"
                  aria-label="Trading mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tradingMode === 'demo'}
                    onClick={() => handleSwitchMode('demo')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tradingMode === 'demo'
                        ? 'bg-[#0D7A5F] text-white shadow-xs'
                        : 'text-[#3D4A45] hover:text-[#111917]'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    {tr('mode_demo')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tradingMode === 'live'}
                    onClick={() => handleSwitchMode('live')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tradingMode === 'live'
                        ? 'bg-[#0D7A5F] text-white shadow-xs'
                        : 'text-[#3D4A45] hover:text-[#111917]'
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5 shrink-0" />
                    {tr('mode_live')}
                  </button>
                </div>

                <span className="text-xs text-[#52605B]">
                  {tradingMode === 'live'
                    ? tr('broker_live_subtext')
                    : tr('demo_subtext')}
                </span>
              </div>

              <div className="flex items-center gap-3 self-start lg:self-auto">
                <PWAInstallButton tr={tr} />
                <button
                  type="button"
                  onClick={handleResetCapital}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52605B] transition-colors hover:text-[#0D7A5F] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {tr('reset_capital')}
                </button>
              </div>
            </div>

            {/* Universal Multi-Broker Connect Panel (Angel One, Zerodha, Groww, Upstox, Dhan & Custom) */}
            {tradingMode === 'live' && (
              <BrokerConnectPanel
                status={brokerStatus}
                loading={brokerLoading}
                onStatusChanged={fetchBrokerStatus}
                tr={tr}
              />
            )}

            {/* Primary 2-Column Workspace */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Portfolio, Risk Status, Budget, Start/Stop & Multi-Trade Positions */}
              <div className="space-y-5 lg:col-span-5">
                <section className="rounded-xl border border-[#E2E8E5] bg-white p-5">
                  {/* Balance & Daily P&L Split */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="block text-xs font-medium text-[#64706B]">
                        {tr('wallet_label')}
                      </span>
                      <span className="mt-1 block font-mono text-2xl font-bold tracking-tight tabular-nums text-[#111917] sm:text-[26px]">
                        ₹{formatInr(displayBalance)}
                      </span>
                    </div>

                    <div className="border-l border-[#EBF0EE] pl-4">
                      <span className="block text-xs font-medium text-[#64706B]">
                        {tr('daily_profit')}
                      </span>
                      <span
                        className={`mt-1 block font-mono text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${
                          totalDailyPnl >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                        }`}
                      >
                        {totalDailyPnl >= 0 ? '+' : '-'}₹
                        {formatInr(Math.abs(totalDailyPnl))}
                      </span>
                    </div>
                  </div>

                  {/* Active Risk Guardrails Summary: Daily Limit + Multi-Trade + SL/TP Durations */}
                  <div className="mt-4 space-y-2.5 border-t border-[#EBF0EE] pt-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#3D4A45]">
                        <Layers className="h-3.5 w-3.5 text-[#0D7A5F]" />
                        {tr('multi_trade_label')}:{' '}
                        <strong className="font-mono text-[#111917]">
                          {activePositions.length}/{maxSlots}
                        </strong>
                        <span className="font-mono text-[11px] text-[#52605B]">
                          (₹{formatInr(perTradeBudget, 0)}/trade)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedTab('settings')}
                        className="font-medium text-[#0D7A5F] hover:underline cursor-pointer"
                      >
                        SL {settings.stopLossPercent}% · TP {settings.takeProfitPercent}% ·
                        Trail -{settings.trailingGapPercent ?? 1}% · Fee ₹
                        {settings.tradeFeePerTrade ?? 20}
                      </button>
                    </div>

                    {/* Daily Profit Target & Max Trades Summary */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52605B]">
                      {settings.dailyProfitTargetEnabled && (
                        <span>
                          {tr('daily_profit_banner')}:{' '}
                          <strong
                            className={`font-mono tabular-nums ${
                              isDailyProfitTargetHit ? 'text-[#15803D]' : 'text-[#111917]'
                            }`}
                          >
                            +₹{formatInr(dailyProfitTargetRupees, 0)}
                            {settings.dailyProfitTargetType === 'percent'
                              ? ` (${settings.dailyProfitTargetPercent}%)`
                              : ''}
                          </strong>
                        </span>
                      )}
                      {settings.dailyMaxTradesEnabled && (
                        <span>
                          {tr('daily_trades_banner')}:{' '}
                          <strong
                            className={`font-mono tabular-nums ${
                              isDailyMaxTradesHit ? 'text-[#DC2626]' : 'text-[#111917]'
                            }`}
                          >
                            {dailyTradesCount} / {settings.maxTradesPerDay}
                          </strong>
                        </span>
                      )}
                    </div>

                    {settings.dailyLossLimitEnabled && (
                      <div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#52605B]">
                            <ShieldAlert className="h-3.5 w-3.5 text-[#D97706]" />
                            {tr('daily_limit_banner')}
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              isDailyLossLimitHit
                                ? 'text-[#DC2626]'
                                : 'text-[#3D4A45]'
                            }`}
                          >
                            ₹{formatInr(dailyLossUsed, 0)} / ₹
                            {formatInr(settings.dailyLossLimitAmount, 0)}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F0]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isDailyLossLimitHit
                                ? 'bg-[#DC2626]'
                                : dailyLossPct >= 70
                                  ? 'bg-[#D97706]'
                                  : 'bg-[#0D7A5F]'
                            }`}
                            style={{ width: `${dailyLossPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Budget Presets & Quick-Add Multiplier up to ₹1,00,000 */}
                  <div className="mt-4 border-t border-[#EBF0EE] pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111917]">
                        {tr('choose_budget')}:{' '}
                        <span className="font-mono text-[#0D7A5F]">
                          ₹{formatInr(selectedBudget, 0)}
                        </span>
                      </span>
                      {isBotRunning ? (
                        <span className="text-[11px] text-[#64706B]">
                          {tr('budget_locked_hint')}
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] font-medium tabular-nums text-[#64706B]">
                          Max ₹1,00,000
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 grid grid-cols-4 gap-2">
                      {BASE_PRESETS.map((amt) => {
                        const isSelected = Math.round(selectedBudget) === amt;
                        return (
                          <button
                            key={amt}
                            type="button"
                            disabled={isBotRunning}
                            onClick={() => handleSelectBudget(amt)}
                            className={`h-10 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm ${
                              isSelected
                                ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                                : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#111917] hover:border-[#0D7A5F]/50'
                            }`}
                          >
                            ₹{formatInr(amt, 0)}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#52605B]">
                          {tr('quick_add_label')}
                        </span>
                        {effectiveBudgetCapRef >= MAX_BUDGET && (
                          <span className="text-[11px] font-semibold text-[#0D7A5F]">
                            {tr('max_limit_reached')}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 grid grid-cols-4 gap-2">
                        {ADD_INCREMENTS.map((inc) => {
                          const atMax = effectiveBudgetCapRef >= MAX_BUDGET;
                          return (
                            <button
                              key={inc}
                              type="button"
                              disabled={isBotRunning || atMax}
                              onClick={() => handleAddCapital(inc)}
                              className="inline-flex h-9 items-center justify-center gap-0.5 rounded-lg border border-[#D5DFDB] bg-white font-mono text-xs font-semibold tabular-nums text-[#0D7A5F] transition-colors hover:border-[#0D7A5F] hover:bg-[#EFF8F5] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <Plus className="h-3 w-3 shrink-0" />₹
                              {formatInr(inc, 0)}
                            </button>
                          );
                        })}
                      </div>

                      <form
                        onSubmit={handleCustomAmountSubmit}
                        className="mt-2.5 flex items-center gap-2"
                      >
                        <div className="relative flex-1">
                          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs font-semibold text-[#64706B]">
                            ₹
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            disabled={isBotRunning}
                            value={customAmountInput}
                            onChange={(e) => {
                              const cleaned = e.target.value
                                .replace(/[^0-9]/g, '')
                                .replace(/^0+(?=\d)/, '');
                              handleCustomAmountChange(cleaned);
                            }}
                            placeholder={tr('custom_amount_placeholder')}
                            aria-label={tr('custom_amount_placeholder')}
                            className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] pr-8 pl-7 font-mono text-sm tabular-nums text-[#111917] placeholder:font-sans placeholder:text-xs placeholder:text-[#7E8C86] focus:border-[#0D7A5F] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-55"
                          />
                          {customAmountInput.length > 0 && !isBotRunning && (
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => handleCustomAmountChange('')}
                              aria-label="Clear"
                              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-[#7E8C86] transition-colors hover:bg-[#E2E8E5] hover:text-[#111917] cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <button
                          type="submit"
                          disabled={
                            isBotRunning ||
                            !customAmountInput.trim() ||
                            Number(customAmountInput) <= 0
                          }
                          className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-[#0D7A5F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#095945] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0" />
                          {tr('add_amount')}
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Mandatory Live Order Safety Checkbox */}
                  {tradingMode === 'live' && brokerStatus?.connected && (
                    <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E5DEC9] bg-[#FFFDF7] p-3 text-xs leading-relaxed text-[#4E3E12]">
                      <input
                        type="checkbox"
                        checked={liveConfirmed}
                        disabled={isBotRunning}
                        onChange={(e) => {
                          setLiveConfirmed(e.target.checked);
                          if (e.target.checked) setTradeError(null);
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                      />
                      <span>{tr('broker_live_confirm_label')}</span>
                    </label>
                  )}

                  {/* Dominant Primary CTA: Start / Stop Auto Trade + Emergency Kill Switch */}
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={handleToggleBot}
                      disabled={
                        liveStartDisabled ||
                        (!isBotRunning &&
                          (isDailyLossLimitHit ||
                            isDailyProfitTargetHit ||
                            isDailyMaxTradesHit))
                      }
                      className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 sm:text-base ${
                        isBotRunning
                          ? 'bg-[#DC2626] hover:bg-[#B91C1C] focus-visible:outline-[#DC2626]'
                          : 'bg-[#0D7A5F] hover:bg-[#095945] focus-visible:outline-[#0D7A5F]'
                      }`}
                    >
                      {isBotRunning ? (
                        <Square className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                      {tradingMode === 'live'
                        ? isBotRunning
                          ? tr('broker_stop_live')
                          : tr('broker_start_live')
                        : isBotRunning
                          ? tr('stop_bot')
                          : tr('start_bot')}
                    </button>

                    {(isBotRunning || activePositions.length > 0) && (
                      <button
                        type="button"
                        disabled={killSwitchBusy}
                        onClick={() => void handleKillSwitch()}
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-4 text-xs font-bold text-[#DC2626] transition-colors hover:bg-[#DC2626] hover:text-white whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        <Power className="h-3.5 w-3.5 shrink-0" />
                        {tr('kill_switch_btn')}
                      </button>
                    )}
                  </div>

                  {tradeError && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B91C1C]"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{tradeError}</span>
                    </div>
                  )}

                  {/* Live Engine Status Line */}
                  <div className="mt-4 flex items-start gap-2.5 border-t border-[#EBF0EE] pt-3.5 text-xs text-[#3D4A45]">
                    {isBotRunning ? (
                      <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[#0D7A5F]" />
                    ) : (
                      <Info
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          statusKey === 'limit_reached' ||
                          statusKey === 'max_trades_reached'
                            ? 'text-[#DC2626]'
                            : statusKey === 'profit_target_reached'
                              ? 'text-[#15803D]'
                              : 'text-[#0D7A5F]'
                        }`}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <span
                        className={`block leading-relaxed font-medium ${
                          statusKey === 'limit_reached' ||
                          statusKey === 'max_trades_reached'
                            ? 'text-[#B91C1C]'
                            : statusKey === 'profit_target_reached'
                              ? 'text-[#15803D]'
                              : ''
                        }`}
                      >
                        {tr(`status_${statusKey}`)}
                      </span>
                      {feeGuardSkipped && isBotRunning && (
                        <span className="mt-1 block text-[11px] font-medium text-[#B45309]">
                          {tr('fee_guard_skipped_notice')}
                        </span>
                      )}
                      {nextCheckRemainingMs > 0 && (
                        <span className="mt-1 block font-mono text-[11px] font-semibold tabular-nums text-[#0D7A5F]">
                          {tr('next_check_waiting')}:{' '}
                          {formatCountdown(nextCheckRemainingMs)}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                {/* Multi-Trade Active Positions Monitor */}
                <PositionCard
                  positions={activePositions}
                  maxSlots={maxSlots}
                  stopLossPercent={settings.stopLossPercent}
                  takeProfitPercent={settings.takeProfitPercent}
                  trailingGapPercent={settings.trailingGapPercent}
                  isBotRunning={isBotRunning}
                  onManualExit={(pos) => void handleManualExit(pos)}
                  tr={tr}
                />
              </div>

              {/* Right Column: 10-Sector Market Scanner & Completed Trades */}
              <div className="space-y-6 lg:col-span-7">
                <MarketScanner
                  stocks={marketStocks}
                  activePositions={activePositions}
                  activeSymbols={activeSymbolsSet}
                  lang={lang}
                  dailySnapshot={dailyVoiceSnapshot}
                  defaultTradeAmount={perTradeBudget}
                  availableBalance={
                    tradingMode === 'live' ? liveCashBalance : walletBalance
                  }
                  tradingMode={tradingMode}
                  brokerConnected={Boolean(brokerStatus?.connected)}
                  liveConfirmed={liveConfirmed}
                  onSetLiveConfirmed={(checked) => {
                    setLiveConfirmed(checked);
                    if (checked) setTradeError(null);
                  }}
                  settings={settings}
                  isBotRunning={isBotRunning}
                  onToggleBot={handleToggleBot}
                  onManualBuy={handleManualBuy}
                  onManualSell={handleManualExit}
                  tr={tr}
                />

                <TradeHistory history={tradeHistory} tr={tr} />
              </div>
            </div>
          </div>
        ) : selectedTab === 'learn' ? (
          <LearnTab tr={tr} onGoToTrade={() => setSelectedTab('trade')} />
        ) : (
          <SettingsTab
            settings={settings}
            stocks={marketStocks}
            totalBudget={selectedBudget}
            onSaveSettings={handleSaveSettings}
            tr={tr}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8E5] bg-white md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid h-14 grid-cols-3">
          <button
            type="button"
            onClick={() => setSelectedTab('trade')}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedTab === 'trade' ? 'text-[#0D7A5F]' : 'text-[#64706B]'
            }`}
          >
            <TrendingUp className="h-4.5 w-4.5" />
            <span className="whitespace-nowrap">{tr('tab_trade')}</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedTab('learn')}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedTab === 'learn' ? 'text-[#0D7A5F]' : 'text-[#64706B]'
            }`}
          >
            <BookOpen className="h-4.5 w-4.5" />
            <span className="whitespace-nowrap">{tr('tab_learn')}</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedTab('settings')}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedTab === 'settings' ? 'text-[#0D7A5F]' : 'text-[#64706B]'
            }`}
          >
            <Settings className="h-4.5 w-4.5" />
            <span className="whitespace-nowrap">{tr('tab_settings')}</span>
          </button>
        </div>
      </nav>

      {/* Multilingual Gemini AI Voice Assistant Modal */}
      <AIVoiceAssistant
        isOpen={aiVoiceOpen}
        onClose={() => setAiVoiceOpen(false)}
        lang={lang}
        stocks={marketStocks}
        dailySnapshot={dailyVoiceSnapshot}
        tr={tr}
      />

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-16 left-4 z-40 flex items-center gap-2 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-xs font-semibold text-[#92400E] shadow-md md:bottom-4"
        >
          <span className="h-2 w-2 rounded-full bg-[#D97706]" />
          <span>{tr('offline_mode_banner')}</span>
        </div>
      )}
    </div>
  );
}
