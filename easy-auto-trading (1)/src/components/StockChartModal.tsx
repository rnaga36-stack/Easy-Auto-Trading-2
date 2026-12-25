import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  Square,
  Sparkles,
  Loader2,
  AlertCircle,
  ShoppingBag,
  LogOut,
  ShieldCheck,
  Play,
  Square as SquareIcon,
} from 'lucide-react';
import type {
  ActivePosition,
  AppLang,
  StockItem,
  TradingMode,
  TradingSettings,
} from '../types/trading';
import {
  CHART_TIMEFRAMES,
  buildTimeframeSeries,
  summarizeAllTimeframes,
  type ChartTimeframe,
} from '../utils/stockChartData';

export interface DailyVoiceSnapshot {
  tradingMode: string;
  walletBalance: number;
  selectedBudget: number;
  totalDailyPnl: number;
  dailyLossLimitEnabled: boolean;
  dailyLossLimitAmount: number;
  isBotRunning: boolean;
  activePositions: Array<{
    symbol: string;
    buyPrice: number;
    currentPrice: number;
    investedAmount: number;
  }>;
  completedTrades: Array<{
    symbol: string;
    pnl: number;
    pnlPercent: number;
    exitReasonKey: string;
    timeText: string;
  }>;
  topSafeStocks: Array<{
    symbol: string;
    sector: string;
    price: number;
    momentumScore: number;
  }>;
}

export interface VoiceAnalysisPayload {
  headline: string;
  spokenSummary: string;
  whyProfitOrLoss: string;
  timeframeCheck: string;
  directionOutlook: 'UP' | 'DOWN' | 'SIDEWAYS';
  outlookReason: string;
  disclaimer: string;
}

interface StockChartModalProps {
  stock: StockItem;
  lang: AppLang;
  dailySnapshot: DailyVoiceSnapshot;
  activePosition?: ActivePosition | null;
  defaultTradeAmount: number;
  availableBalance: number;
  tradingMode: TradingMode;
  brokerConnected: boolean;
  liveConfirmed: boolean;
  onSetLiveConfirmed: (checked: boolean) => void;
  settings: TradingSettings;
  isBotRunning: boolean;
  onToggleBot: () => void;
  onManualBuy: (
    stock: StockItem,
    amount: number,
    autoProtect: boolean
  ) => Promise<{ ok: boolean; message?: string }>;
  onManualSell: (
    position: ActivePosition
  ) => Promise<{ ok: boolean; message?: string }>;
  onClose: () => void;
  tr: (key: string) => string;
}

const AUTO_READ_KEY = 'easy_auto_trade_ai_autoread';

function loadAutoReadPref(): boolean {
  try {
    const saved = window.localStorage.getItem(AUTO_READ_KEY);
    if (saved === 'false') return false;
  } catch {
    // Ignore storage read errors
  }
  return true;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatPrice(value: number): string {
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function StockChartModal({
  stock,
  lang,
  dailySnapshot,
  activePosition = null,
  defaultTradeAmount,
  availableBalance,
  tradingMode,
  brokerConnected,
  liveConfirmed,
  onSetLiveConfirmed,
  settings,
  isBotRunning,
  onToggleBot,
  onManualBuy,
  onManualSell,
  onClose,
  tr,
}: StockChartModalProps) {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>('1D');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [orderAmountInput, setOrderAmountInput] = useState<string>(() =>
    String(Math.max(100, Math.round(defaultTradeAmount || 500)))
  );
  const [autoProtect, setAutoProtect] = useState<boolean>(true);
  const [orderBusy, setOrderBusy] = useState<boolean>(false);
  const [orderFeedback, setOrderFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [voiceLang, setVoiceLang] = useState<AppLang>(lang);
  const [autoRead, setAutoRead] = useState<boolean>(loadAutoReadPref);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<VoiceAnalysisPayload | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const didAutoTriggerRef = useRef<boolean>(false);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const playAudioPayload = useCallback(
    (b64: string | null, fallbackText?: string, speakLang: AppLang = voiceLang) => {
      stopAudio();
      if (b64) {
        const audio = new Audio(`data:audio/wav;base64,${b64}`);
        audioRef.current = audio;
        setIsSpeaking(true);
        audio.onended = () => {
          setIsSpeaking(false);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setIsSpeaking(false);
          audioRef.current = null;
        };
        void audio.play().catch(() => {
          setIsSpeaking(false);
        });
        return;
      }

      if (
        fallbackText &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        const utter = new SpeechSynthesisUtterance(fallbackText);
        utter.lang =
          speakLang === 'ta' ? 'ta-IN' : speakLang === 'hi' ? 'hi-IN' : 'en-IN';
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        setIsSpeaking(true);
        window.speechSynthesis.speak(utter);
      }
    },
    [stopAudio, voiceLang]
  );

  useEffect(() => {
    setVoiceLang(lang);
  }, [lang]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      stopAudio();
    };
  }, [onClose, stopAudio]);

  const series = useMemo(
    () => buildTimeframeSeries(stock, timeframe),
    [stock.symbol, stock.price, stock.prevPrice, stock.history, timeframe]
  );

  const allTimeframeSummaries = useMemo(
    () => summarizeAllTimeframes(stock),
    [stock.symbol, stock.price, stock.prevPrice, stock.history]
  );

  useEffect(() => {
    setHoverIndex(null);
  }, [timeframe]);

  useEffect(() => {
    setOrderAmountInput(
      String(Math.max(100, Math.round(defaultTradeAmount || 500)))
    );
    setOrderFeedback(null);
  }, [stock.symbol, defaultTradeAmount]);

  const parsedOrderAmount = Math.max(
    0,
    round2(Number(orderAmountInput.replace(/,/g, '').trim()) || 0)
  );

  const handleChartBuy = async () => {
    setOrderFeedback(null);
    setOrderBusy(true);
    try {
      const res = await onManualBuy(stock, parsedOrderAmount, autoProtect);
      if (res.ok) {
        setOrderFeedback({
          type: 'success',
          text: `${stock.symbol} — ${tr('manual_buy_success')} (₹${formatPrice(
            parsedOrderAmount
          )})`,
        });
      } else if (res.message) {
        setOrderFeedback({ type: 'error', text: res.message });
      }
    } finally {
      setOrderBusy(false);
    }
  };

  const handleChartSell = async () => {
    if (!activePosition) return;
    setOrderFeedback(null);
    setOrderBusy(true);
    try {
      const res = await onManualSell(activePosition);
      if (res.ok) {
        setOrderFeedback({
          type: 'success',
          text: `${stock.symbol} — ${tr('manual_sell_success')}`,
        });
      } else if (res.message) {
        setOrderFeedback({ type: 'error', text: res.message });
      }
    } finally {
      setOrderBusy(false);
    }
  };

  const runStockAiVoice = useCallback(
    async (targetLang: AppLang, shouldSpeak: boolean) => {
      stopAudio();
      setAiLoading(true);
      setAiError(null);
      try {
        const resp = await fetch('/api/ai/voice-analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lang: targetLang,
            mode: 'stock_analysis',
            autoSpeak: shouldSpeak,
            question: `Verify ${stock.symbol} across 1D, 1W, 1M, 3M, 6M, and 1Y charts. Confirm if the numbers and trends align, explain why it gained or lost (when it climbed from low and when it dropped from peak), and give an overall up or down outlook.`,
            dailySnapshot,
            stockSnapshot: {
              symbol: stock.symbol,
              name: stock.name,
              sector: stock.sector,
              livePrice: stock.price,
              prevPrice: stock.prevPrice,
              momentumScore: stock.momentumScore,
              isSafeToBuy: stock.isSafeToBuy,
              timeframes: allTimeframeSummaries,
            },
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          analysis?: VoiceAnalysisPayload;
          audioBase64?: string | null;
          error?: string;
        };
        if (!resp.ok || !data.analysis) {
          throw new Error(data.error || 'AI Voice analysis failed');
        }
        setAiResult(data.analysis);
        setAudioBase64(data.audioBase64 ?? null);
        if (shouldSpeak) {
          playAudioPayload(
            data.audioBase64 ?? null,
            data.analysis.spokenSummary,
            targetLang
          );
        }
      } catch (err) {
        setAiError(
          err instanceof Error ? err.message : 'Unable to run AI voice analysis'
        );
      } finally {
        setAiLoading(false);
      }
    },
    [allTimeframeSummaries, dailySnapshot, playAudioPayload, stock, stopAudio]
  );

  // Auto-Read immediately when user taps a stock chart if Auto-Read is ON
  useEffect(() => {
    if (didAutoTriggerRef.current) return;
    if (autoRead) {
      didAutoTriggerRef.current = true;
      void runStockAiVoice(voiceLang, true);
    }
  }, [autoRead, runStockAiVoice, voiceLang]);

  const toggleAutoRead = (checked: boolean) => {
    setAutoRead(checked);
    try {
      window.localStorage.setItem(AUTO_READ_KEY, String(checked));
    } catch {
      // Ignore storage write errors
    }
    if (!checked) stopAudio();
  };

  const openPrice = series[0]?.price ?? stock.price;
  const activePoint =
    hoverIndex !== null && series[hoverIndex]
      ? series[hoverIndex]
      : series[series.length - 1];
  const displayPrice = activePoint?.price ?? stock.price;
  const changeAmount = round2(displayPrice - openPrice);
  const changePct = openPrice > 0 ? (changeAmount / openPrice) * 100 : 0;
  const isPositive = changeAmount >= 0;

  const periodHigh = useMemo(
    () => Math.max(...series.map((p) => p.price)),
    [series]
  );
  const periodLow = useMemo(
    () => Math.min(...series.map((p) => p.price)),
    [series]
  );

  // SVG layout coordinates
  const width = 680;
  const height = 250;
  const padLeft = 14;
  const padRight = 68;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const spread = Math.max(periodHigh - periodLow, periodHigh * 0.004, 0.5);
  const yMin = periodLow - spread * 0.1;
  const yMax = periodHigh + spread * 0.1;
  const yRange = yMax - yMin || 1;

  const coords = series.map((pt, idx) => {
    const x =
      padLeft +
      (series.length > 1 ? (idx / (series.length - 1)) * plotW : plotW / 2);
    const y = padTop + ((yMax - pt.price) / yRange) * plotH;
    return { x, y, ...pt };
  });

  const linePath = coords
    .map(
      (c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`
    )
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
      : '';

  const openLineY = padTop + ((yMax - openPrice) / yRange) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
    price: yMax - frac * yRange,
    y: padTop + frac * plotH,
  }));

  const xTickIndices =
    series.length >= 5
      ? [
          0,
          Math.floor((series.length - 1) * 0.25),
          Math.floor((series.length - 1) * 0.5),
          Math.floor((series.length - 1) * 0.75),
          series.length - 1,
        ]
      : series.map((_, i) => i);

  const strokeColor = isPositive ? '#0D7A5F' : '#DC2626';
  const fillGradientId = `chart-grad-${stock.symbol.replace(/[^a-zA-Z0-9]/g, '')}-${timeframe}`;

  const updateScrubFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || series.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * width;
    const clampedPlotX = Math.max(padLeft, Math.min(padLeft + plotW, relX));
    const ratio = (clampedPlotX - padLeft) / plotW;
    const nearestIdx = Math.round(ratio * (series.length - 1));
    setHoverIndex(Math.max(0, Math.min(series.length - 1, nearestIdx)));
  };

  const activeCoord =
    hoverIndex !== null ? coords[hoverIndex] : coords[coords.length - 1];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B17]/55 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`${stock.symbol} interactive chart`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopAudio();
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#DCE6E1] bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EBF0EE] px-5 py-3.5 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-lg font-bold tracking-tight text-[#111917]">
                {stock.symbol}
              </h2>
              <span className="text-xs font-medium text-[#64706B]">
                · {stock.sector}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  stock.isSafeToBuy ? 'text-[#15803D]' : 'text-[#DC2626]'
                }`}
              >
                {stock.isSafeToBuy ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {stock.isSafeToBuy ? tr('safe_buy') : tr('avoid')} (
                {Math.round(stock.momentumScore)})
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#52605B]">
              {stock.name} · NSE
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              stopAudio();
              onClose();
            }}
            aria-label={tr('close_label')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8E5] bg-[#F8FAF9] text-[#52605B] transition-colors hover:border-[#0D7A5F] hover:text-[#111917] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto">
          {/* Live Price + Period Change + 6 Timeframe Selector Bar */}
          <div className="flex flex-col gap-3 px-5 pt-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-bold tracking-tight tabular-nums text-[#111917] sm:text-3xl">
                  ₹{formatPrice(displayPrice)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums sm:text-sm ${
                    isPositive ? 'text-[#15803D]' : 'text-[#DC2626]'
                  }`}
                >
                  {isPositive ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {isPositive ? '+' : '-'}₹{formatPrice(Math.abs(changeAmount))}{' '}
                  ({isPositive ? '+' : ''}
                  {changePct.toFixed(2)}%)
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-[#64706B]">
                {tr(`tf_${timeframe}`)} · {activePoint?.label}
              </p>
            </div>

            <div
              className="grid grid-cols-6 gap-1 rounded-lg bg-[#F1F5F3] p-1 sm:inline-flex"
              role="tablist"
              aria-label="Chart timeframe"
            >
              {CHART_TIMEFRAMES.map((tf) => {
                const active = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTimeframe(tf)}
                    className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer sm:px-3 ${
                      active
                        ? 'bg-[#0D7A5F] text-white shadow-xs'
                        : 'text-[#3D4A45] hover:bg-white hover:text-[#111917]'
                    }`}
                  >
                    {tr(`tf_${tf}`)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive SVG Price Chart */}
          <div className="px-4 pt-3 pb-2 sm:px-5">
            <div className="relative rounded-xl border border-[#EBF0EE] bg-[#FCFDFC] p-2">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${width} ${height}`}
                className="h-48 w-full touch-none select-none sm:h-56"
                onMouseMove={(e) => updateScrubFromClientX(e.clientX)}
                onMouseLeave={() => setHoverIndex(null)}
                onTouchStart={(e) => {
                  if (e.touches[0]) updateScrubFromClientX(e.touches[0].clientX);
                }}
                onTouchMove={(e) => {
                  if (e.touches[0]) updateScrubFromClientX(e.touches[0].clientX);
                }}
                onTouchEnd={() => setHoverIndex(null)}
              >
                <defs>
                  <linearGradient
                    id={fillGradientId}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={strokeColor}
                      stopOpacity="0.20"
                    />
                    <stop
                      offset="100%"
                      stopColor={strokeColor}
                      stopOpacity="0.01"
                    />
                  </linearGradient>
                </defs>

                {yTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={tick.y}
                      x2={padLeft + plotW}
                      y2={tick.y}
                      stroke="#E8EEEC"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft + plotW + 6}
                      y={tick.y + 3.5}
                      fontSize="10"
                      fill="#64706B"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      ₹{tick.price.toFixed(0)}
                    </text>
                  </g>
                ))}

                <line
                  x1={padLeft}
                  y1={openLineY}
                  x2={padLeft + plotW}
                  y2={openLineY}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />

                {areaPath && (
                  <path d={areaPath} fill={`url(#${fillGradientId})`} />
                )}

                <path
                  d={linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {xTickIndices.map((idx) => {
                  const c = coords[idx];
                  if (!c) return null;
                  return (
                    <text
                      key={idx}
                      x={c.x}
                      y={height - 8}
                      textAnchor={
                        idx === 0
                          ? 'start'
                          : idx === series.length - 1
                            ? 'end'
                            : 'middle'
                      }
                      fontSize="10"
                      fill="#64706B"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {c.label}
                    </text>
                  );
                })}

                {activeCoord && (
                  <g>
                    {hoverIndex !== null && (
                      <line
                        x1={activeCoord.x}
                        y1={padTop}
                        x2={activeCoord.x}
                        y2={padTop + plotH}
                        stroke={strokeColor}
                        strokeWidth="1"
                        strokeDasharray="3 3"
                        opacity="0.7"
                      />
                    )}
                    <circle
                      cx={activeCoord.x}
                      cy={activeCoord.y}
                      r="6"
                      fill={strokeColor}
                      opacity="0.18"
                    />
                    <circle
                      cx={activeCoord.x}
                      cy={activeCoord.y}
                      r="3.5"
                      fill="#FFFFFF"
                      stroke={strokeColor}
                      strokeWidth="2"
                    />
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* Period Summary Stats Strip */}
          <div className="grid grid-cols-2 gap-3 border-y border-[#EBF0EE] bg-[#F8FAF9] px-5 py-3 sm:grid-cols-4">
            <div>
              <span className="block text-[11px] font-medium text-[#64706B]">
                {tr('chart_period_open')}
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-[#111917]">
                ₹{formatPrice(openPrice)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-[#64706B]">
                {tr('chart_period_high')}
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-[#15803D]">
                ₹{formatPrice(periodHigh)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-[#64706B]">
                {tr('chart_period_low')}
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-[#DC2626]">
                ₹{formatPrice(periodLow)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-[#64706B]">
                {tr('chart_period_change')} ({tr(`tf_${timeframe}`)})
              </span>
              <span
                className={`mt-0.5 block font-mono text-sm font-bold tabular-nums ${
                  isPositive ? 'text-[#15803D]' : 'text-[#DC2626]'
                }`}
              >
                {isPositive ? '+' : ''}
                {changePct.toFixed(2)}%
              </span>
            </div>
          </div>

          {/* Manual + Automatic Buy & Sell Execution Bar */}
          <div className="border-b border-[#EBF0EE] bg-white px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#111917]">
                {tr('manual_trade_title')}
              </span>
              <button
                type="button"
                onClick={onToggleBot}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  isBotRunning
                    ? 'border-[#F2C6C6] bg-[#FFF5F5] text-[#DC2626] hover:bg-[#FEECEC]'
                    : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#0D7A5F] hover:border-[#0D7A5F]'
                }`}
              >
                {isBotRunning ? (
                  <SquareIcon className="h-3 w-3 fill-current" />
                ) : (
                  <Play className="h-3 w-3 fill-current" />
                )}
                {tr('auto_bot_toggle_short')}:{' '}
                {isBotRunning ? tr('indicator_active') : tr('indicator_standby')}
              </button>
            </div>

            {/* Active Holding Strip if already holding this stock */}
            {activePosition && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D8C798] bg-[#FFFDF7] px-3.5 py-2.5">
                <div className="text-xs">
                  <span className="font-semibold text-[#8C6200]">
                    {tr('holding_tag')} · ₹{formatPrice(activePosition.investedAmount)}
                  </span>
                  <div className="mt-0.5 font-mono text-[11px] text-[#3D4A45]">
                    {tr('buy_price')}: ₹{formatPrice(activePosition.buyPrice)} ·{' '}
                    SL ₹{activePosition.stopLossPrice.toFixed(2)} · TP ₹
                    {activePosition.targetPrice.toFixed(2)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={orderBusy}
                  onClick={() => void handleChartSell()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {orderBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" />
                  )}
                  {tr('sell_now_btn')}
                </button>
              </div>
            )}

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="chart-order-amount"
                    className="text-[11px] font-semibold text-[#52605B]"
                  >
                    {tr('manual_amount_label')}
                  </label>
                  <span className="font-mono text-[11px] text-[#64706B]">
                    {tr('wallet_label')}: ₹{formatPrice(availableBalance)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 font-mono text-xs font-semibold text-[#64706B]">
                      ₹
                    </span>
                    <input
                      id="chart-order-amount"
                      type="text"
                      inputMode="numeric"
                      value={orderAmountInput}
                      onChange={(e) =>
                        setOrderAmountInput(
                          e.target.value
                            .replace(/[^0-9]/g, '')
                            .replace(/^0+(?=\d)/, '')
                        )
                      }
                      className="h-9 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] pr-8 pl-6 font-mono text-sm font-semibold tabular-nums text-[#111917] focus:border-[#0D7A5F] focus:bg-white focus:outline-none"
                    />
                    {orderAmountInput.length > 0 && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setOrderAmountInput('')}
                        aria-label="Clear"
                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-[#7E8C86] transition-colors hover:bg-[#E2E8E5] hover:text-[#111917] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {[100, 500, 1000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setOrderAmountInput(String(preset))}
                      className={`h-9 rounded-lg border px-2.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        Math.round(parsedOrderAmount) === preset
                          ? 'border-[#0D7A5F] bg-[#E9F5F1] text-[#0D7A5F]'
                          : 'border-[#E2E8E5] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F]/50'
                      }`}
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={
                  orderBusy ||
                  parsedOrderAmount < 10 ||
                  (tradingMode === 'live' && (!brokerConnected || !liveConfirmed))
                }
                onClick={() => void handleChartBuy()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0D7A5F] px-5 text-xs font-bold text-white transition-colors hover:bg-[#095945] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {orderBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShoppingBag className="h-3.5 w-3.5" />
                )}
                {tr('buy_now_btn')} · ₹{formatPrice(parsedOrderAmount)}
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#3D4A45]">
                <input
                  type="checkbox"
                  checked={autoProtect}
                  onChange={(e) => setAutoProtect(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#0D7A5F]"
                />
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D7A5F]" />
                <span>{tr('auto_protect_label')}</span>
              </label>
              <span className="font-mono text-[#64706B]">
                SL {settings.stopLossPercent}% · TP {settings.takeProfitPercent}%
                {settings.marketProtectionEnabled
                  ? ` · MP ±${settings.marketProtectionPercent}%`
                  : ''}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#64706B]">
              {tr('auto_protect_hint')}
            </p>

            {tradingMode === 'live' && !brokerConnected && (
              <p className="mt-2 text-xs font-medium text-[#B91C1C]">
                {tr('broker_connect_first')}
              </p>
            )}

            {tradingMode === 'live' && brokerConnected && !liveConfirmed && (
              <label className="mt-2.5 flex cursor-pointer items-start gap-2 rounded-lg border border-[#E5DEC9] bg-[#FFFDF7] p-2.5 text-xs text-[#4E3E12]">
                <input
                  type="checkbox"
                  checked={liveConfirmed}
                  onChange={(e) => onSetLiveConfirmed(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#0D7A5F]"
                />
                <span>{tr('broker_live_confirm_label')}</span>
              </label>
            )}

            {orderFeedback && (
              <div
                role="status"
                className={`mt-2.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                  orderFeedback.type === 'success'
                    ? 'border-[#BBF7D0] bg-[#F4FDF7] text-[#15803D]'
                    : 'border-[#F2C6C6] bg-[#FFF5F5] text-[#B91C1C]'
                }`}
              >
                {orderFeedback.text}
              </div>
            )}
          </div>

          {/* Embedded AI Voice Auto-Read & 1D-1Y Verification Panel */}
          <div className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void runStockAiVoice(voiceLang, true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0D7A5F] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#095945] whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {aiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {aiLoading ? tr('ai_analyzing') : tr('ai_chart_analyze_btn')}
                </button>

                {isSpeaking ? (
                  <button
                    type="button"
                    onClick={stopAudio}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-3 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEEBEB] whitespace-nowrap cursor-pointer"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    {tr('ai_stop_voice')}
                  </button>
                ) : (
                  aiResult && (
                    <button
                      type="button"
                      onClick={() =>
                        playAudioPayload(
                          audioBase64,
                          aiResult.spokenSummary,
                          voiceLang
                        )
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 text-xs font-semibold text-[#0D7A5F] transition-colors hover:border-[#0D7A5F] whitespace-nowrap cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {tr('ai_play_voice')}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-3">
                {/* Language Switcher for Voice Read */}
                <div className="inline-flex items-center gap-0.5 rounded-md bg-[#EEF3F1] p-0.5">
                  {(
                    [
                      { code: 'ta', label: 'தமிழ்' },
                      { code: 'en', label: 'EN' },
                      { code: 'hi', label: 'हिंदी' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setVoiceLang(opt.code);
                        if (aiResult) {
                          void runStockAiVoice(opt.code, autoRead);
                        }
                      }}
                      className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        voiceLang === opt.code
                          ? 'bg-[#0D7A5F] text-white'
                          : 'text-[#3D4A45] hover:text-[#111917]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Auto-Read Toggle */}
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#3D4A45]">
                  <input
                    type="checkbox"
                    checked={autoRead}
                    onChange={(e) => toggleAutoRead(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#0D7A5F]"
                  />
                  <span>{tr('ai_auto_read')}</span>
                </label>
              </div>
            </div>

            {aiError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B91C1C]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {aiResult && (
              <div className="mt-3.5 space-y-3 rounded-xl border border-[#DCE6E1] bg-[#F8FAF9] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#111917]">
                    {aiResult.headline}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                      aiResult.directionOutlook === 'UP'
                        ? 'bg-[#E6F7EE] text-[#15803D]'
                        : aiResult.directionOutlook === 'DOWN'
                          ? 'bg-[#FEECEC] text-[#DC2626]'
                          : 'bg-[#EEF2F0] text-[#3D4A45]'
                    }`}
                  >
                    {aiResult.directionOutlook === 'UP' ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : aiResult.directionOutlook === 'DOWN' ? (
                      <TrendingDown className="h-3.5 w-3.5" />
                    ) : (
                      <Minus className="h-3.5 w-3.5" />
                    )}
                    {tr(`ai_dir_${aiResult.directionOutlook}`)}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#1E2B27]">
                  {aiResult.spokenSummary}
                </p>

                <div className="grid grid-cols-1 gap-2.5 border-t border-[#E5ECE9] pt-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-white p-3">
                    <span className="block text-[11px] font-semibold text-[#0D7A5F]">
                      {tr('ai_section_profit_loss')}
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-[#3D4A45]">
                      {aiResult.whyProfitOrLoss}
                    </p>
                  </div>

                  <div className="rounded-lg bg-white p-3">
                    <span className="block text-[11px] font-semibold text-[#0D7A5F]">
                      {tr('ai_section_timeframe')}
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-[#3D4A45]">
                      {aiResult.timeframeCheck}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-white p-3">
                  <span className="block text-[11px] font-semibold text-[#0D7A5F]">
                    {tr('ai_section_outlook')}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-[#3D4A45]">
                    {aiResult.outlookReason}
                  </p>
                </div>

                <p className="text-[11px] text-[#64706B]">
                  {aiResult.disclaimer}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
