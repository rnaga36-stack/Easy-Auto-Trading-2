import { ShieldCheck, Target, LogOut, Radar, TrendingUp } from 'lucide-react';
import type { ActivePosition } from '../types/trading';
import { getTrailingStopPrice } from '../utils/tradingStrategy';

interface PositionCardProps {
  positions: ActivePosition[];
  maxSlots: number;
  stopLossPercent: number;
  takeProfitPercent: number;
  trailingGapPercent?: number;
  isBotRunning: boolean;
  onManualExit: (position: ActivePosition) => void;
  tr: (key: string) => string;
}

export function PositionCard({
  positions,
  maxSlots,
  stopLossPercent,
  takeProfitPercent,
  trailingGapPercent = 1.0,
  isBotRunning,
  onManualExit,
  tr,
}: PositionCardProps) {
  if (positions.length === 0) {
    return (
      <section className="rounded-xl border border-[#E2E8E5] bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F3] text-[#0D7A5F]">
            <Radar className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#111917]">
              {tr('no_active_trade_title')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#52605B]">
              {tr('no_active_trade_desc')}
            </p>
            {isBotRunning && (
              <p className="mt-2.5 text-xs font-medium text-[#0D7A5F]">
                {tr('status_scanning')}
              </p>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-3">
      {maxSlots > 1 && (
        <div className="flex items-center justify-between px-1 text-xs font-medium text-[#52605B]">
          <span>{tr('active_positions_count')}</span>
          <span className="font-mono font-semibold tabular-nums text-[#0D7A5F]">
            {positions.length} / {maxSlots}
          </span>
        </div>
      )}

      {positions.map((position) => {
        const pnlAmount =
          position.investedAmount *
          ((position.currentPrice - position.buyPrice) / position.buyPrice);
        const pnlPercent =
          ((position.currentPrice - position.buyPrice) / position.buyPrice) *
          100;
        const isProfit = pnlAmount >= 0;

        const isTrailingActive =
          typeof position.peakPrice === 'number' && position.peakPrice > 0;
        const trailingExitPrice = isTrailingActive
          ? getTrailingStopPrice(position.peakPrice!, trailingGapPercent)
          : null;

        const upperBound = isTrailingActive
          ? Math.max(position.targetPrice, position.peakPrice!)
          : position.targetPrice;
        const corridorSpan = upperBound - position.stopLossPrice;
        const rawPercent =
          corridorSpan > 0
            ? ((position.currentPrice - position.stopLossPrice) / corridorSpan) *
              100
            : 33.3;
        const clampedMarker = Math.max(0, Math.min(100, rawPercent));
        const entryPercent =
          corridorSpan > 0
            ? ((position.buyPrice - position.stopLossPrice) / corridorSpan) * 100
            : 33.3;

        return (
          <section
            key={position.id}
            className={`rounded-xl border p-5 ${
              isTrailingActive
                ? 'border-[#86EFAC] bg-[#F4FDF7]'
                : 'border-[#D8C798] bg-[#FFFDF7]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p
                  className={`text-xs font-medium ${
                    isTrailingActive ? 'text-[#15803D]' : 'text-[#8C6200]'
                  }`}
                >
                  {isTrailingActive
                    ? tr('trailing_active_badge')
                    : `${tr('active_trade')} · ${
                        position.isManual ? tr('pos_tag_manual') : tr('pos_tag_auto')
                      } · ${position.openedAt}`}
                </p>
                {position.autoProtect === false && (
                  <p className="mt-0.5 text-[11px] font-medium text-[#64706B]">
                    {tr('pos_manual_exit_only')}
                  </p>
                )}
                <div className="mt-0.5 flex items-baseline gap-2">
                  <h2 className="font-mono text-lg font-bold tracking-tight text-[#111917]">
                    {position.symbol}
                  </h2>
                  <span className="text-xs text-[#52605B]">{position.name}</span>
                </div>
              </div>

              <div className="text-right">
                <div
                  className={`font-mono text-xl font-bold tabular-nums ${
                    isProfit ? 'text-[#15803D]' : 'text-[#DC2626]'
                  }`}
                >
                  {isProfit ? '+' : '-'}₹
                  {Math.abs(pnlAmount).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    isProfit ? 'text-[#15803D]' : 'text-[#DC2626]'
                  }`}
                >
                  {isProfit ? '+' : ''}
                  {pnlPercent.toFixed(2)}%
                </div>
              </div>
            </div>

            {/* Price & Invested Metrics */}
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#EFE5C6] pt-3.5 text-xs">
              <div>
                <span className="block text-[#64706B]">{tr('buy_price')}</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold tabular-nums text-[#111917]">
                  ₹
                  {position.buyPrice.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div>
                <span className="block text-[#64706B]">{tr('live_price')}</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold tabular-nums text-[#111917]">
                  ₹
                  {position.currentPrice.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[#64706B]">
                  {tr('invested_label')}
                </span>
                <span className="mt-0.5 block font-mono text-sm font-semibold tabular-nums text-[#111917]">
                  ₹
                  {position.investedAmount.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>

            {/* Live Peak Price & Trailing Exit Bar (shown once +4% target is crossed) */}
            {isTrailingActive && trailingExitPrice !== null && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#BBF7D0] bg-white px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-[#15803D]">
                  <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                  <span>{tr('peak_price_label')}:</span>
                  <span className="font-mono font-bold tabular-nums">
                    ₹{position.peakPrice!.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-[#0D7A5F]">
                  <span>
                    {tr('trailing_exit_label')} (-{trailingGapPercent}%):
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    ₹{trailingExitPrice.toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {/* Visual Stop-Loss <-> Buy <-> Take-Profit Corridor */}
            <div className="mt-4 border-t border-[#EFE5C6] pt-3.5">
              <div className="relative h-2.5 w-full rounded-full bg-[#EFE9D8]">
                <div
                  className="absolute inset-y-0 left-0 rounded-l-full bg-[#DC2626]/20"
                  style={{ width: `${entryPercent}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0 rounded-r-full bg-[#15803D]/20"
                  style={{ width: `${100 - entryPercent}%` }}
                />
                <div
                  className="absolute -top-0.5 h-3.5 w-0.5 bg-[#52605B]"
                  style={{ left: `${entryPercent}%` }}
                  title={tr('buy_price')}
                />
                <div
                  className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm transition-transform duration-200 ${
                    isProfit ? 'bg-[#15803D]' : 'bg-[#DC2626]'
                  }`}
                  style={{ left: `${clampedMarker}%` }}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-[#DC2626]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>SL ({stopLossPercent}%):</span>
                  <span className="font-mono font-semibold tabular-nums">
                    ₹{position.stopLossPrice.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-[#15803D]">
                  <Target className="h-3.5 w-3.5 shrink-0" />
                  <span>TP ({takeProfitPercent}%+):</span>
                  <span className="font-mono font-semibold tabular-nums">
                    ₹{position.targetPrice.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end border-t border-[#EFE5C6] pt-3">
              <button
                type="button"
                onClick={() => onManualExit(position)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8C798] bg-white px-3 py-1.5 text-xs font-semibold text-[#5C460E] transition-colors hover:bg-[#FAF4E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7A5F] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {tr('exit_now')}
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
