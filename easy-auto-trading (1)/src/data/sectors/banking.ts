import type { StockItem } from '../../types/trading.ts';
import { isNifty50Stock } from './nifty50.ts';

export function buildStockHistory(prev: number, current: number): number[] {
  const step = (current - prev) / 5;
  return [
    Math.round((prev - step * 1.4) * 100) / 100,
    Math.round((prev - step * 0.6) * 100) / 100,
    prev,
    Math.round((prev + step * 1.8) * 100) / 100,
    Math.round((prev + step * 3.6) * 100) / 100,
    current,
  ];
}

export function createStockItem(
  symbol: string,
  name: string,
  sector: string,
  price: number,
  prevPrice: number,
  momentumScore: number
): StockItem {
  const history = buildStockHistory(prevPrice, price);
  const ma =
    Math.round(
      (history.reduce((sum, v) => sum + v, 0) / history.length) * 100
    ) / 100;
  // First 15-minute high: strong momentum stocks start breaking out above ORB high
  const orbOffsetPct = momentumScore >= 72 ? -0.35 : 0.45;
  const openingRangeHigh =
    Math.round(Math.max(prevPrice, price * (1 + orbOffsetPct / 100)) * 100) / 100;
  const avgVolume = 100000;
  const volumeRatio =
    momentumScore >= 75
      ? Math.round((1.55 + (momentumScore - 75) * 0.03) * 100) / 100
      : Math.round((0.85 + Math.max(0, momentumScore - 45) * 0.02) * 100) / 100;
  const volume = Math.round(avgVolume * volumeRatio);
  const nifty50 = isNifty50Stock(symbol);
  const signalMatchesOrbVolume =
    price > openingRangeHigh && volumeRatio >= 1.5 && price > ma;

  return {
    symbol,
    name,
    sector,
    price,
    prevPrice,
    momentumScore,
    isSafeToBuy: momentumScore >= 65,
    history,
    openingRangeHigh,
    movingAverage: ma,
    volume,
    avgVolume,
    volumeRatio,
    isNifty50: nifty50,
    signalMatchesOrbVolume,
  };
}

export const BANKING_STOCKS: StockItem[] = [
  createStockItem('HDFCBANK', 'HDFC Bank Ltd', 'Banking', 1742.5, 1731.2, 81),
  createStockItem('ICICIBANK', 'ICICI Bank Ltd', 'Banking', 1298.4, 1289.0, 84),
  createStockItem('SBIN', 'State Bank of India', 'Banking', 832.6, 825.4, 86),
  createStockItem('AXISBANK', 'Axis Bank Ltd', 'Banking', 1164.2, 1170.5, 48),
  createStockItem('KOTAKBANK', 'Kotak Mahindra Bank Ltd', 'Banking', 1785.0, 1774.5, 73),
  createStockItem('INDUSINDBK', 'IndusInd Bank Ltd', 'Banking', 1048.6, 1041.0, 69),
  createStockItem('BANKBARODA', 'Bank of Baroda', 'Banking', 246.8, 243.9, 77),
  createStockItem('PNB', 'Punjab National Bank', 'Banking', 108.4, 106.9, 74),
  createStockItem('CANBK', 'Canara Bank', 'Banking', 105.6, 104.2, 72),
  createStockItem('UNIONBANK', 'Union Bank of India', 'Banking', 126.4, 124.8, 70),
  createStockItem('FEDERALBNK', 'Federal Bank Ltd', 'Banking', 204.5, 201.9, 79),
  createStockItem('IDFCFIRSTB', 'IDFC First Bank Ltd', 'Banking', 68.9, 69.5, 56),
  createStockItem('AUBANK', 'AU Small Finance Bank', 'Banking', 612.4, 606.8, 71),
  createStockItem('INDIANB', 'Indian Bank', 'Banking', 548.2, 541.5, 76),
  // 30 Affordable & Trusted Banking Stocks / ETFs
  createStockItem('BANKINDIA', 'Bank of India', 'Banking', 114.6, 112.9, 75),
  createStockItem('MAHABANK', 'Bank of Maharashtra', 'Banking', 56.8, 55.9, 78),
  createStockItem('CENTRALBK', 'Central Bank of India', 'Banking', 58.4, 57.6, 70),
  createStockItem('IOB', 'Indian Overseas Bank', 'Banking', 54.2, 53.5, 69),
  createStockItem('UCOBANK', 'UCO Bank', 'Banking', 47.6, 46.9, 68),
  createStockItem('PSB', 'Punjab & Sind Bank', 'Banking', 52.3, 51.7, 66),
  createStockItem('J&KBANK', 'Jammu & Kashmir Bank', 'Banking', 104.5, 102.8, 76),
  createStockItem('KARURVYSYA', 'Karur Vysya Bank Ltd', 'Banking', 224.8, 221.2, 82),
  createStockItem('CUB', 'City Union Bank Ltd', 'Banking', 176.4, 174.1, 74),
  createStockItem('SOUTHBANK', 'South Indian Bank Ltd', 'Banking', 25.8, 25.4, 71),
  createStockItem('RBLBANK', 'RBL Bank Ltd', 'Banking', 174.2, 175.8, 54),
  createStockItem('BANDHANBNK', 'Bandhan Bank Ltd', 'Banking', 168.5, 166.9, 67),
  createStockItem('EQUITASBNK', 'Equitas Small Finance Bank', 'Banking', 69.4, 68.5, 72),
  createStockItem('UJJIVANSFB', 'Ujjivan Small Finance Bank', 'Banking', 38.6, 38.1, 73),
  createStockItem('DCBBANK', 'DCB Bank Ltd', 'Banking', 124.2, 122.6, 74),
  createStockItem('CSBBANK', 'CSB Bank Ltd', 'Banking', 318.5, 314.0, 75),
  createStockItem('KTKBANK', 'Karnataka Bank Ltd', 'Banking', 214.6, 211.8, 73),
  createStockItem('TMB', 'Tamilnad Mercantile Bank', 'Banking', 446.8, 442.0, 72),
  createStockItem('YESBANK', 'Yes Bank Ltd', 'Banking', 20.6, 20.4, 61),
  createStockItem('IDBI', 'IDBI Bank Ltd', 'Banking', 84.5, 83.2, 74),
  createStockItem('SURYODAY', 'Suryoday Small Finance Bank', 'Banking', 152.4, 150.2, 68),
  createStockItem('UTKARSHBNK', 'Utkarsh Small Finance Bank', 'Banking', 42.8, 42.2, 69),
  createStockItem('ESAFSFB', 'ESAF Small Finance Bank', 'Banking', 44.5, 44.9, 57),
  createStockItem('FINOPB', 'Fino Payments Bank Ltd', 'Banking', 342.6, 338.0, 73),
  createStockItem('JSFB', 'Jana Small Finance Bank', 'Banking', 462.0, 456.5, 71),
  createStockItem('CAPITALSFB', 'Capital Small Finance Bank', 'Banking', 298.4, 294.8, 69),
  createStockItem('DHANBANK', 'Dhanlaxmi Bank Ltd', 'Banking', 36.4, 35.9, 66),
  createStockItem('BANKBEES', 'Nippon India Nifty Bank ETF', 'Banking', 524.8, 520.5, 80),
  createStockItem('PSUBNKBEES', 'Nippon India PSU Bank ETF', 'Banking', 76.4, 75.5, 77),
  createStockItem('PVTBANIETF', 'ICICI Pru Private Bank ETF', 'Banking', 26.9, 26.6, 78),
];
