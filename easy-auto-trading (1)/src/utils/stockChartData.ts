import type { StockItem } from '../types/trading';

export type ChartTimeframe = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y';

export const CHART_TIMEFRAMES: ChartTimeframe[] = [
  '1D',
  '1W',
  '1M',
  '3M',
  '6M',
  '1Y',
];

export interface ChartPoint {
  label: string;
  price: number;
}

export interface TimeframeSummary {
  timeframe: ChartTimeframe;
  openPrice: number;
  closePrice: number;
  highPrice: number;
  highLabel: string;
  lowPrice: number;
  lowLabel: string;
  changeAmount: number;
  changePercent: number;
  rallyFromLowPct: number;
  dropFromHighPct: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatDateLabel(date: Date, includeYear = false): string {
  const day = String(date.getDate()).padStart(2, '0');
  const mon = MONTH_SHORT[date.getMonth()];
  if (includeYear) {
    return `${day} ${mon} ${String(date.getFullYear()).slice(-2)}`;
  }
  return `${day} ${mon}`;
}

export function buildTimeframeSeries(
  stock: StockItem,
  timeframe: ChartTimeframe
): ChartPoint[] {
  const rand = createPrng(hashSeed(`${stock.symbol}:${timeframe}`));
  const now = new Date();
  const anchorEnd = stock.price;

  if (timeframe === '1D') {
    const count = 26;
    const labels: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const totalMinutes = 9 * 60 + 15 + i * 15;
      const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
      const mm = String(totalMinutes % 60).padStart(2, '0');
      labels.push(`${hh}:${mm}`);
    }

    const baseOpen =
      stock.prevPrice > 0 ? stock.prevPrice : stock.price * 0.995;
    const prices: number[] = [];
    let current = baseOpen;
    const liveTail = stock.history.slice(-8);
    const simulatedPrefixCount = Math.max(2, count - liveTail.length);

    for (let i = 0; i < simulatedPrefixCount; i += 1) {
      const target = liveTail[0] ?? anchorEnd;
      const drift =
        (target - current) / Math.max(1, simulatedPrefixCount - i);
      const noise = current * (rand() - 0.5) * 0.0045;
      current = Math.max(1, round2(current + drift + noise));
      prices.push(current);
    }
    for (const p of liveTail) {
      prices.push(round2(p));
    }
    prices[prices.length - 1] = round2(anchorEnd);

    return labels.map((label, idx) => ({
      label,
      price: prices[Math.min(idx, prices.length - 1)],
    }));
  }

  const configMap: Record<
    Exclude<ChartTimeframe, '1D'>,
    { count: number; totalDays: number; volatility: number; annualDrift: number }
  > = {
    '1W': { count: 25, totalDays: 7, volatility: 0.0075, annualDrift: 0.014 },
    '1M': { count: 24, totalDays: 30, volatility: 0.012, annualDrift: 0.038 },
    '3M': { count: 36, totalDays: 90, volatility: 0.016, annualDrift: 0.075 },
    '6M': { count: 44, totalDays: 180, volatility: 0.019, annualDrift: 0.125 },
    '1Y': { count: 52, totalDays: 365, volatility: 0.023, annualDrift: 0.185 },
  };

  const cfg = configMap[timeframe];
  const trendBias = (rand() - 0.32) * cfg.annualDrift;
  const startPrice = Math.max(1, anchorEnd / (1 + trendBias));

  const rawSteps: number[] = [0];
  let walk = 0;
  for (let i = 1; i < cfg.count; i += 1) {
    walk += (rand() - 0.49) * cfg.volatility;
    rawSteps.push(walk);
  }
  const endWalk = rawSteps[rawSteps.length - 1];

  const points: ChartPoint[] = [];
  for (let i = 0; i < cfg.count; i += 1) {
    const t = i / (cfg.count - 1);
    const bridgeNoise = rawSteps[i] - t * endWalk;
    const interpolated = startPrice + (anchorEnd - startPrice) * t;
    const value =
      i === cfg.count - 1
        ? anchorEnd
        : Math.max(1, round2(interpolated * (1 + bridgeNoise)));

    const pointDate = new Date(
      now.getTime() - (1 - t) * cfg.totalDays * 24 * 60 * 60 * 1000
    );

    let label: string;
    if (timeframe === '1W') {
      const hh = 9 + Math.floor(((i % 5) / 5) * 6);
      label = `${formatDateLabel(pointDate)} ${String(hh).padStart(2, '0')}:30`;
    } else if (timeframe === '1Y') {
      label = formatDateLabel(pointDate, true);
    } else {
      label = formatDateLabel(pointDate, false);
    }

    points.push({ label, price: value });
  }

  return points;
}

export function summarizeAllTimeframes(stock: StockItem): TimeframeSummary[] {
  return CHART_TIMEFRAMES.map((tf) => {
    const series = buildTimeframeSeries(stock, tf);
    const openPrice = series[0]?.price ?? stock.price;
    const closePrice = series[series.length - 1]?.price ?? stock.price;

    let highPoint = series[0] ?? { label: '', price: stock.price };
    let lowPoint = series[0] ?? { label: '', price: stock.price };
    for (const pt of series) {
      if (pt.price > highPoint.price) highPoint = pt;
      if (pt.price < lowPoint.price) lowPoint = pt;
    }

    const changeAmount = round2(closePrice - openPrice);
    const changePercent =
      openPrice > 0 ? round2((changeAmount / openPrice) * 100) : 0;
    const rallyFromLowPct =
      lowPoint.price > 0
        ? round2(((closePrice - lowPoint.price) / lowPoint.price) * 100)
        : 0;
    const dropFromHighPct =
      highPoint.price > 0
        ? round2(((closePrice - highPoint.price) / highPoint.price) * 100)
        : 0;

    return {
      timeframe: tf,
      openPrice,
      closePrice,
      highPrice: highPoint.price,
      highLabel: highPoint.label,
      lowPrice: lowPoint.price,
      lowLabel: lowPoint.label,
      changeAmount,
      changePercent,
      rallyFromLowPct,
      dropFromHighPct,
    };
  });
}
