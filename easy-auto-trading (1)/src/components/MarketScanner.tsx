import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Search,
  X,
  BarChart3,
} from 'lucide-react';
import type {
  ActivePosition,
  AppLang,
  StockItem,
  TradingMode,
  TradingSettings,
} from '../types/trading';
import { ALL_SECTOR_NAMES, isNifty50Stock } from '../data/stocks';
import { evaluateMomentumSignal } from '../utils/tradingStrategy';
import { Sparkline } from './Sparkline';
import { StockChartModal, type DailyVoiceSnapshot } from './StockChartModal';

interface MarketScannerProps {
  stocks: StockItem[];
  activePositions: ActivePosition[];
  activeSymbols: Set<string>;
  lang: AppLang;
  dailySnapshot: DailyVoiceSnapshot;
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
  tr: (key: string) => string;
}

type SignalFilter = 'all' | 'safe' | 'avoid';

function formatPrice(value: number): string {
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function MarketScanner({
  stocks,
  activePositions,
  activeSymbols,
  lang,
  dailySnapshot,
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
  tr,
}: MarketScannerProps) {
  const [filter, setFilter] = useState<SignalFilter>('all');
  const [selectedSector, setSelectedSector] = useState<string>('ALL');
  const [under500Only, setUnder500Only] = useState<boolean>(false);
  const [nifty50OnlyFilter, setNifty50OnlyFilter] = useState<boolean>(false);
  const [orbSignalOnly, setOrbSignalOnly] = useState<boolean>(false);
  const [query, setQuery] = useState('');
  const [selectedChartSymbol, setSelectedChartSymbol] = useState<string | null>(
    null
  );
  const [busySymbol, setBusySymbol] = useState<string | null>(null);

  const activeChartStock = selectedChartSymbol
    ? stocks.find((s) => s.symbol === selectedChartSymbol) ?? null
    : null;
  const activeChartPosition = selectedChartSymbol
    ? activePositions.find((p) => p.symbol === selectedChartSymbol) ?? null
    : null;

  const sectorStocks =
    selectedSector === 'ALL'
      ? stocks
      : stocks.filter((s) => s.sector === selectedSector);

  const priceFilteredSectorStocks = sectorStocks.filter((s) => {
    if (under500Only && s.price > 500) return false;
    if (nifty50OnlyFilter && (!isNifty50Stock(s.symbol) || s.price > 2000)) {
      return false;
    }
    if (orbSignalOnly) {
      const sig = evaluateMomentumSignal(s, settings);
      if (!sig.passesOrb || !sig.passesVolume || !sig.passesMa) return false;
    }
    return true;
  });

  const safeCount = priceFilteredSectorStocks.filter((s) => s.isSafeToBuy).length;
  const avoidCount = priceFilteredSectorStocks.length - safeCount;

  const normalizedQuery = query.trim().toLowerCase();

  const filteredStocks = priceFilteredSectorStocks.filter((stock) => {
    if (filter === 'safe' && !stock.isSafeToBuy) return false;
    if (filter === 'avoid' && stock.isSafeToBuy) return false;
    if (!normalizedQuery) return true;
    return (
      stock.symbol.toLowerCase().includes(normalizedQuery) ||
      stock.name.toLowerCase().includes(normalizedQuery) ||
      stock.sector.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <section className="rounded-xl border border-[#E2E8E5] bg-white">
      <div className="space-y-3 border-b border-[#EBF0EE] px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111917]">
              {tr('ai_scanner')}
            </h2>
            <p className="mt-0.5 text-xs text-[#64706B]">
              {tr('sector_subtitle_10')} · {tr('chart_tap_hint')}
            </p>
          </div>

          {/* Interactive Signal Filter Controls (unchanged safety indicators) */}
          <div
            className="inline-flex items-center gap-1 self-start rounded-lg bg-[#F1F5F3] p-1 sm:self-auto"
            role="tablist"
            aria-label="Filter stocks by scanner signal"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-[#111917] shadow-xs'
                  : 'text-[#52605B] hover:text-[#111917]'
              }`}
            >
              {tr('filter_all')} ({priceFilteredSectorStocks.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'safe'}
              onClick={() => setFilter('safe')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'safe'
                  ? 'bg-white text-[#15803D] shadow-xs'
                  : 'text-[#52605B] hover:text-[#111917]'
              }`}
            >
              {tr('safe_buy')} ({safeCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'avoid'}
              onClick={() => setFilter('avoid')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'avoid'
                  ? 'bg-white text-[#DC2626] shadow-xs'
                  : 'text-[#52605B] hover:text-[#111917]'
              }`}
            >
              {tr('avoid')} ({avoidCount})
            </button>
          </div>
        </div>

        {/* 10 Key Sector Filter Row */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by industry sector"
        >
          <button
            type="button"
            onClick={() => setSelectedSector('ALL')}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSector === 'ALL'
                ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                : 'border-[#E2E8E5] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F]/40'
            }`}
          >
            {tr('all_sectors')}
          </button>
          {ALL_SECTOR_NAMES.map((sector) => {
            const active = selectedSector === sector;
            return (
              <button
                key={sector}
                type="button"
                onClick={() => setSelectedSector(sector)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                    : 'border-[#E2E8E5] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F]/40'
                }`}
              >
                {sector}
              </button>
            );
          })}
        </div>

        {/* Live Search Bar + Quick Filters (Nifty 50 <= ₹2000, ORB + 1.5x Vol, Under ₹500) */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7E8C86]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('scanner_search_placeholder')}
              aria-label={tr('scanner_search_placeholder')}
              className="h-9 w-full rounded-lg border border-[#E2E8E5] bg-[#F8FAF9] pr-8 pl-8.5 text-xs text-[#111917] placeholder:text-[#7E8C86] focus:border-[#0D7A5F] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#64706B] hover:text-[#111917] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setNifty50OnlyFilter((prev) => !prev)}
              className={`h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                nifty50OnlyFilter
                  ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                  : 'border-[#E2E8E5] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F]/50 hover:text-[#0D7A5F]'
              }`}
            >
              {tr('scanner_nifty50_btn')}
            </button>
            <button
              type="button"
              onClick={() => setOrbSignalOnly((prev) => !prev)}
              className={`h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                orbSignalOnly
                  ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                  : 'border-[#E2E8E5] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F]/50 hover:text-[#0D7A5F]'
              }`}
            >
              {tr('scanner_orb_signal_btn')}
            </button>
            <button
              type="button"
              onClick={() => setUnder500Only((prev) => !prev)}
              className={`h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                under500Only
                  ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                  : 'border-[#E2E8E5] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F]/50 hover:text-[#0D7A5F]'
              }`}
            >
              {tr('affordable_filter_btn')}
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Data Table with Sticky Header */}
      <div className="max-h-[520px] overflow-x-auto overflow-y-auto">
        {filteredStocks.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#64706B]">
            {tr('scanner_no_match')}
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="border-b border-[#EBF0EE] text-xs font-medium text-[#64706B]">
                <th className="py-2.5 pl-5 pr-3">{tr('col_stock')}</th>
                <th className="px-3 py-2.5 text-right">{tr('col_price')}</th>
                <th className="hidden px-3 py-2.5 sm:table-cell">
                  {tr('col_trend')}
                </th>
                <th className="hidden px-3 py-2.5 md:table-cell">
                  {tr('col_momentum')}
                </th>
                <th className="px-3 py-2.5 text-right">{tr('col_signal')}</th>
                <th className="py-2.5 pl-2 pr-5 text-right">{tr('col_action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F3F1] text-sm">
              {filteredStocks.map((stock) => {
                const delta = stock.price - stock.prevPrice;
                const deltaPct =
                  stock.prevPrice > 0 ? (delta / stock.prevPrice) * 100 : 0;
                const isUp = delta >= 0;
                const heldPosition =
                  activePositions.find((p) => p.symbol === stock.symbol) ?? null;
                const isHeld = activeSymbols.has(stock.symbol) || Boolean(heldPosition);
                const sig = evaluateMomentumSignal(stock, settings);
                const isNifty50 = stock.isNifty50 ?? isNifty50Stock(stock.symbol);

                return (
                  <tr
                    key={stock.symbol}
                    onClick={() => setSelectedChartSymbol(stock.symbol)}
                    className={`cursor-pointer transition-colors ${
                      isHeld
                        ? 'bg-[#FFFDF5] hover:bg-[#FEF8E4]'
                        : 'hover:bg-[#F4F8F6]'
                    }`}
                  >
                    <td className="py-2.5 pl-5 pr-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-sm font-semibold text-[#111917] hover:text-[#0D7A5F]">
                          {stock.symbol}
                        </span>
                        {isNifty50 && (
                          <span className="rounded bg-[#E9F5F1] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0D7A5F]">
                            N50
                          </span>
                        )}
                        {sig.passesOrb && sig.passesVolume && sig.passesMa && (
                          <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                            {tr('signal_orb_badge')} · {sig.volumeRatio.toFixed(1)}x
                          </span>
                        )}
                        <BarChart3
                          className="h-3.5 w-3.5 shrink-0 text-[#0D7A5F]/75 sm:hidden"
                          aria-hidden="true"
                        />
                        {isHeld && (
                          <span className="text-xs font-semibold text-[#8C6200]">
                            · {tr('holding_tag')}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#64706B]">
                        {stock.name} · {stock.sector}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right">
                      <div className="font-mono text-sm font-semibold tabular-nums text-[#111917]">
                        ₹{formatPrice(stock.price)}
                      </div>
                      <div
                        className={`font-mono text-xs tabular-nums ${
                          isUp ? 'text-[#15803D]' : 'text-[#DC2626]'
                        }`}
                      >
                        {isUp ? '+' : ''}
                        {deltaPct.toFixed(2)}%
                      </div>
                    </td>

                    <td className="hidden px-3 py-2.5 sm:table-cell">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedChartSymbol(stock.symbol);
                        }}
                        aria-label={`${stock.symbol} ${tr('chart_open_btn')}`}
                        title={tr('chart_tap_hint')}
                        className="inline-flex items-center gap-1 rounded-md border border-transparent px-1.5 py-1 transition-colors hover:border-[#0D7A5F]/35 hover:bg-[#EFF8F5] cursor-pointer"
                      >
                        <Sparkline values={stock.history} positive={isUp} />
                      </button>
                    </td>

                    <td className="hidden px-3 py-2.5 md:table-cell">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E8EEEC] sm:w-20">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              stock.isSafeToBuy ? 'bg-[#0D7A5F]' : 'bg-[#D97706]'
                            }`}
                            style={{
                              width: `${Math.round(stock.momentumScore)}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#3D4A45]">
                          {Math.round(stock.momentumScore)}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right">
                      <span
                        className={`inline-flex items-center justify-end gap-1 text-xs font-semibold whitespace-nowrap ${
                          stock.isSafeToBuy
                            ? 'text-[#15803D]'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        {stock.isSafeToBuy ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {stock.isSafeToBuy ? tr('safe_buy') : tr('avoid')}
                      </span>
                    </td>

                    <td className="py-2.5 pl-2 pr-5 text-right">
                      {heldPosition ? (
                        <button
                          type="button"
                          disabled={busySymbol === stock.symbol}
                          onClick={async (e) => {
                            e.stopPropagation();
                            setBusySymbol(stock.symbol);
                            try {
                              await onManualSell(heldPosition);
                            } finally {
                              setBusySymbol(null);
                            }
                          }}
                          className="inline-flex h-7 items-center justify-center rounded-md bg-[#DC2626] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          {tr('sell_now_btn')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busySymbol === stock.symbol}
                          onClick={async (e) => {
                            e.stopPropagation();
                            setBusySymbol(stock.symbol);
                            try {
                              await onManualBuy(stock, defaultTradeAmount, true);
                            } finally {
                              setBusySymbol(null);
                            }
                          }}
                          className={`inline-flex h-7 items-center justify-center rounded-md px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                            stock.isSafeToBuy
                              ? 'bg-[#0D7A5F] text-white hover:bg-[#095945]'
                              : 'border border-[#D5DFDB] bg-[#F8FAF9] text-[#3D4A45] hover:border-[#0D7A5F] hover:text-[#0D7A5F]'
                          }`}
                        >
                          {tr('buy_now_btn')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Interactive 1D / 1W / 1M / 3M / 6M / 1Y Stock Chart Modal with AI Voice Auto-Read & Manual/Auto Buy-Sell */}
      {activeChartStock && (
        <StockChartModal
          stock={activeChartStock}
          lang={lang}
          dailySnapshot={dailySnapshot}
          activePosition={activeChartPosition}
          defaultTradeAmount={defaultTradeAmount}
          availableBalance={availableBalance}
          tradingMode={tradingMode}
          brokerConnected={brokerConnected}
          liveConfirmed={liveConfirmed}
          onSetLiveConfirmed={onSetLiveConfirmed}
          settings={settings}
          isBotRunning={isBotRunning}
          onToggleBot={onToggleBot}
          onManualBuy={onManualBuy}
          onManualSell={onManualSell}
          onClose={() => setSelectedChartSymbol(null)}
          tr={tr}
        />
      )}
    </section>
  );
}
