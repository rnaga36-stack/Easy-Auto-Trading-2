import { CheckCircle2, ShieldAlert, Clock } from 'lucide-react';
import type { TradeRecord } from '../types/trading';

interface TradeHistoryProps {
  history: TradeRecord[];
  tr: (key: string) => string;
}

export function TradeHistory({ history, tr }: TradeHistoryProps) {
  const winningTrades = history.filter((t) => t.pnl >= 0).length;
  const winRate =
    history.length > 0 ? Math.round((winningTrades / history.length) * 100) : 0;

  return (
    <section className="rounded-xl border border-[#E2E8E5] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EBF0EE] px-5 py-4">
        <h2 className="text-base font-semibold text-[#111917]">
          {tr('history_title')}
        </h2>

        {history.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-[#52605B]">
            <span className="font-mono font-semibold tabular-nums text-[#111917]">
              {history.length}
            </span>
            <span>{tr('trades_count')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr('win_rate')}:</span>
            <span className="font-mono font-semibold tabular-nums text-[#0D7A5F]">
              {winRate}%
            </span>
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F1F5F3] text-[#64706B]">
            <Clock className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#111917]">
            {tr('no_history')}
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#64706B]">
            {tr('no_history_hint')}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F0F3F1]">
          {history.map((rec) => {
            const isProfit = rec.pnl >= 0;
            return (
              <div
                key={rec.id}
                className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[#F8FAF9] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 shrink-0 ${
                      isProfit ? 'text-[#15803D]' : 'text-[#D97706]'
                    }`}
                  >
                    {isProfit ? (
                      <CheckCircle2 className="h-4.5 w-4.5" />
                    ) : (
                      <ShieldAlert className="h-4.5 w-4.5" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono text-sm font-semibold text-[#111917]">
                        {rec.symbol}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#64706B]">
                        ₹{rec.buyPrice.toFixed(2)} → ₹{rec.sellPrice.toFixed(2)}
                      </span>
                      <span aria-hidden="true" className="text-[#C1CCC7]">
                        ·
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#64706B]">
                        {rec.timeText}
                      </span>
                      {typeof rec.feeAmount === 'number' && rec.feeAmount > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#C1CCC7]">
                            ·
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[#64706B]">
                            {tr('trade_fee_deducted_label')} -₹
                            {rec.feeAmount.toFixed(0)}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#52605B]">
                      {tr(`reason_${rec.exitReasonKey}`)}
                    </p>
                  </div>
                </div>

                <div className="pl-7 text-left sm:pl-0 sm:text-right">
                  <div
                    className={`font-mono text-sm font-bold tabular-nums ${
                      isProfit ? 'text-[#15803D]' : 'text-[#DC2626]'
                    }`}
                  >
                    {isProfit ? '+' : '-'}₹
                    {Math.abs(rec.pnl).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                  <div
                    className={`font-mono text-xs tabular-nums ${
                      isProfit ? 'text-[#15803D]' : 'text-[#DC2626]'
                    }`}
                  >
                    {isProfit ? '+' : ''}
                    {rec.pnlPercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
