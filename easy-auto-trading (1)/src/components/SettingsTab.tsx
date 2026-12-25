import { useState, useEffect, type FormEvent } from 'react';
import {
  Sliders,
  ShieldAlert,
  ShieldCheck,
  Layers,
  Building2,
  Check,
  RotateCcw,
  Coins,
  TrendingUp,
  AlertTriangle,
  Play,
} from 'lucide-react';
import {
  DEFAULT_TRADING_SETTINGS,
  type StockItem,
  type TradingSettings,
} from '../types/trading';
import {
  TRAILING_GAP_OPTIONS,
  runMomentumBacktest,
  type BacktestSummary,
} from '../utils/tradingStrategy';
import { CleanNumberInput } from './CleanNumberInput';

interface SettingsTabProps {
  settings: TradingSettings;
  stocks: StockItem[];
  totalBudget: number;
  onSaveSettings: (next: TradingSettings) => void;
  tr: (key: string) => string;
}

export function SettingsTab({
  settings,
  stocks,
  totalBudget,
  onSaveSettings,
  tr,
}: SettingsTabProps) {
  const [draft, setDraft] = useState<TradingSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [backtestResult, setBacktestResult] = useState<BacktestSummary | null>(
    null
  );

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const sanitized: TradingSettings = {
      ...draft,
      stopLossPercent: Math.min(
        95,
        Math.max(0.25, Number(draft.stopLossPercent) || 2)
      ),
      takeProfitPercent: Math.min(
        10000,
        Math.max(0.5, Number(draft.takeProfitPercent) || 4)
      ),
      trailingGapPercent: Math.min(
        5,
        Math.max(
          0.25,
          Math.round((Number(draft.trailingGapPercent) || 1) * 100) / 100
        )
      ),
      stopLossDurationSec: Math.min(
        300,
        Math.max(0, Math.round(Number(draft.stopLossDurationSec) || 0))
      ),
      takeProfitDurationMin: Math.min(
        360,
        Math.max(5, Math.round(Number(draft.takeProfitDurationMin) || 60))
      ),
      marketCheckIntervalMin: Math.min(
        60,
        Math.max(0, Math.round((Number(draft.marketCheckIntervalMin) || 0) * 2) / 2)
      ),
      marketProtectionPercent: Math.min(
        5,
        Math.max(
          0.5,
          Math.round((Number(draft.marketProtectionPercent) || 1) * 2) / 2
        )
      ),
      tradeFeePerTrade: Math.min(
        500,
        Math.max(0, Math.round(Number(draft.tradeFeePerTrade) || 0))
      ),
      dailyProfitTargetType:
        draft.dailyProfitTargetType === 'percent' ? 'percent' : 'amount',
      dailyProfitTargetAmount: Math.min(
        100000000,
        Math.max(100, Math.round(Number(draft.dailyProfitTargetAmount) || 5000))
      ),
      dailyProfitTargetPercent: Math.min(
        100000,
        Math.max(0.5, Math.round((Number(draft.dailyProfitTargetPercent) || 10) * 100) / 100)
      ),
      dailyLossLimitAmount: Math.min(
        1000000,
        Math.max(50, Math.round(Number(draft.dailyLossLimitAmount) || 500))
      ),
      maxTradesPerDay: Math.min(
        200,
        Math.max(1, Math.round(Number(draft.maxTradesPerDay) || 10))
      ),
      maxSimultaneousTrades: Math.min(
        5,
        Math.max(1, Math.round(Number(draft.maxSimultaneousTrades) || 1))
      ),
      volumeSpikeMultiplier: Math.min(
        3,
        Math.max(
          1,
          Math.round((Number(draft.volumeSpikeMultiplier) || 1.5) * 10) / 10
        )
      ),
      maxStockPriceCap: Math.min(
        50000,
        Math.max(0, Math.round(Number(draft.maxStockPriceCap) || 0))
      ),
    };
    onSaveSettings(sanitized);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_TRADING_SETTINGS);
    onSaveSettings(DEFAULT_TRADING_SETTINGS);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-[#111917] [text-wrap:balance]">
            {tr('settings_title')}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-[#52605B]">
            {tr('settings_subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#D5DFDB] bg-white px-3.5 py-2 text-xs font-semibold text-[#52605B] transition-colors hover:border-[#0D7A5F] hover:text-[#0D7A5F] whitespace-nowrap shrink-0 cursor-pointer sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {tr('settings_reset_defaults')}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Stop Loss / Take Profit Durations & Percentages */}
          <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6 lg:col-span-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
                <Sliders className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-[#111917]">
                {tr('settings_sl_tp_section')}
              </h2>
            </div>

            <div className="mt-5 space-y-5 border-t border-[#EBF0EE] pt-5">
              {/* Stop Loss % & Take Profit % */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sl-percent"
                    className="block text-xs font-semibold text-[#111917]"
                  >
                    {tr('settings_sl_pct')}
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <CleanNumberInput
                      id="sl-percent"
                      allowDecimal
                      value={draft.stopLossPercent}
                      onValueChange={(next) =>
                        setDraft((prev) => ({
                          ...prev,
                          stopLossPercent: next,
                        }))
                      }
                      className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 font-mono text-sm font-semibold tabular-nums text-[#DC2626] focus:border-[#0D7A5F] focus:bg-white focus:outline-none"
                    />
                    <span className="font-mono text-xs font-semibold text-[#64706B]">
                      %
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tp-percent"
                    className="block text-xs font-semibold text-[#111917]"
                  >
                    {tr('settings_tp_pct')}
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <CleanNumberInput
                      id="tp-percent"
                      allowDecimal
                      value={draft.takeProfitPercent}
                      onValueChange={(next) =>
                        setDraft((prev) => ({
                          ...prev,
                          takeProfitPercent: next,
                        }))
                      }
                      className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 font-mono text-sm font-semibold tabular-nums text-[#15803D] focus:border-[#0D7A5F] focus:bg-white focus:outline-none"
                    />
                    <span className="font-mono text-xs font-semibold text-[#64706B]">
                      %
                    </span>
                  </div>
                </div>
              </div>

              {/* Trailing Gap Selector (0.25%, 0.5%, 0.75%, 1%) */}
              <div className="border-t border-[#EBF0EE] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111917]">
                    {tr('trailing_gap_label')}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                    -{draft.trailingGapPercent}%
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {TRAILING_GAP_OPTIONS.map((gap) => {
                    const active =
                      Math.abs((draft.trailingGapPercent ?? 1) - gap) < 0.01;
                    return (
                      <button
                        key={gap}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            trailingGapPercent: gap,
                          }))
                        }
                        className={`h-9 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                            : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#111917] hover:border-[#0D7A5F]/50'
                        }`}
                      >
                        {gap}%
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64706B]">
                  {tr('trailing_gap_hint')}
                </p>
              </div>

              {/* Stop Loss Duration (seconds) */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="sl-duration"
                    className="text-xs font-semibold text-[#111917]"
                  >
                    {tr('settings_sl_duration')}
                  </label>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                    {draft.stopLossDurationSec}s
                  </span>
                </div>
                <input
                  id="sl-duration"
                  type="range"
                  min={0}
                  max={120}
                  step={5}
                  value={draft.stopLossDurationSec}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      stopLossDurationSec: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full accent-[#0D7A5F]"
                />
                <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-[#64706B]">
                  <span>0s</span>
                  <span>30s</span>
                  <span>60s</span>
                  <span>120s</span>
                </div>
                <p className="mt-1.5 text-xs text-[#64706B]">
                  {tr('settings_sl_duration_hint')}
                </p>
              </div>

              {/* Take Profit Hold Duration (minutes) */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="tp-duration"
                    className="text-xs font-semibold text-[#111917]"
                  >
                    {tr('settings_tp_duration')}
                  </label>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                    {draft.takeProfitDurationMin} min
                  </span>
                </div>
                <input
                  id="tp-duration"
                  type="range"
                  min={5}
                  max={360}
                  step={5}
                  value={draft.takeProfitDurationMin}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      takeProfitDurationMin: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full accent-[#0D7A5F]"
                />
                <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-[#64706B]">
                  <span>5m</span>
                  <span>60m</span>
                  <span>180m</span>
                  <span>360m</span>
                </div>
                <p className="mt-1.5 text-xs text-[#64706B]">
                  {tr('settings_tp_duration_hint')}
                </p>
              </div>

              {/* Market Check Cooldown Interval (minutes) */}
              <div className="border-t border-[#EBF0EE] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="market-check-interval"
                    className="text-xs font-semibold text-[#111917]"
                  >
                    {tr('settings_check_interval')}
                  </label>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                    {draft.marketCheckIntervalMin === 0
                      ? tr('settings_interval_instant')
                      : `${draft.marketCheckIntervalMin} min`}
                  </span>
                </div>
                <input
                  id="market-check-interval"
                  type="range"
                  min={0}
                  max={60}
                  step={0.5}
                  value={draft.marketCheckIntervalMin}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      marketCheckIntervalMin: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full accent-[#0D7A5F]"
                />
                <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-[#64706B]">
                  <span>0m</span>
                  <span>2.5m</span>
                  <span>15m</span>
                  <span>30m</span>
                  <span>60m</span>
                </div>
                <p className="mt-1.5 text-xs text-[#64706B]">
                  {tr('settings_check_interval_hint')}
                </p>
              </div>
            </div>
          </section>

          {/* Right Column: Daily Trading Limit, Multi-Trade & Static IP */}
          <div className="space-y-6 lg:col-span-6">
            {/* Risk Management: Daily Limit & Multi-Trade */}
            <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <h2 className="text-base font-semibold text-[#111917]">
                  {tr('daily_limit_label')} &amp; {tr('multi_trade_label')}
                </h2>
              </div>

              <div className="mt-5 space-y-5 border-t border-[#EBF0EE] pt-5">
                {/* Daily Trading Loss Limit */}
                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-start justify-between gap-3">
                    <div>
                      <span className="block text-xs font-semibold text-[#111917]">
                        {tr('daily_limit_label')}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#64706B]">
                        {tr('daily_limit_desc')}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.dailyLossLimitEnabled}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          dailyLossLimitEnabled: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                    />
                  </label>

                  <div className="relative max-w-xs">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs font-semibold text-[#64706B]">
                      ₹
                    </span>
                    <CleanNumberInput
                      disabled={!draft.dailyLossLimitEnabled}
                      value={draft.dailyLossLimitAmount}
                      onValueChange={(next) =>
                        setDraft((prev) => ({
                          ...prev,
                          dailyLossLimitAmount: next,
                        }))
                      }
                      className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] pr-3 pl-7 font-mono text-sm font-semibold tabular-nums text-[#111917] focus:border-[#0D7A5F] focus:bg-white focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Profit Target Limit: ₹ Amount (5,000 / 10,000 / 20,000+) OR Manual Percentage (%) */}
                <div className="space-y-3 border-t border-[#EBF0EE] pt-4">
                  <label className="flex cursor-pointer items-start justify-between gap-3">
                    <div>
                      <span className="block text-xs font-semibold text-[#111917]">
                        {tr('daily_profit_target_label')}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#64706B]">
                        {tr('daily_profit_target_desc')}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.dailyProfitTargetEnabled}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          dailyProfitTargetEnabled: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                    />
                  </label>

                  {/* Switcher between % Percentage and ₹ Amount */}
                  <div className="inline-flex rounded-lg bg-[#F1F5F3] p-1">
                    <button
                      type="button"
                      disabled={!draft.dailyProfitTargetEnabled}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          dailyProfitTargetType: 'percent',
                        }))
                      }
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                        draft.dailyProfitTargetType === 'percent'
                          ? 'bg-[#0D7A5F] text-white shadow-xs'
                          : 'text-[#3D4A45] hover:text-[#111917]'
                      }`}
                    >
                      {tr('daily_target_mode_percent')}
                    </button>
                    <button
                      type="button"
                      disabled={!draft.dailyProfitTargetEnabled}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          dailyProfitTargetType: 'amount',
                        }))
                      }
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                        draft.dailyProfitTargetType !== 'percent'
                          ? 'bg-[#0D7A5F] text-white shadow-xs'
                          : 'text-[#3D4A45] hover:text-[#111917]'
                      }`}
                    >
                      {tr('daily_target_mode_amount')}
                    </button>
                  </div>

                  {draft.dailyProfitTargetType === 'percent' ? (
                    <div className="space-y-2">
                      <div className="flex max-w-xs items-center gap-2">
                        <CleanNumberInput
                          allowDecimal
                          disabled={!draft.dailyProfitTargetEnabled}
                          value={draft.dailyProfitTargetPercent}
                          onValueChange={(next) =>
                            setDraft((prev) => ({
                              ...prev,
                              dailyProfitTargetPercent: next,
                            }))
                          }
                          className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 font-mono text-sm font-semibold tabular-nums text-[#15803D] focus:border-[#0D7A5F] focus:bg-white focus:outline-none disabled:opacity-50"
                        />
                        <span className="font-mono text-xs font-semibold text-[#64706B]">
                          %
                        </span>
                      </div>
                      <p className="text-xs text-[#64706B]">
                        {tr('daily_target_percent_hint')}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="grid max-w-sm grid-cols-4 gap-2">
                        {[2000, 5000, 10000, 20000].map((amt) => {
                          const active =
                            Math.round(draft.dailyProfitTargetAmount ?? 5000) ===
                            amt;
                          return (
                            <button
                              key={amt}
                              type="button"
                              disabled={!draft.dailyProfitTargetEnabled}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  dailyProfitTargetAmount: amt,
                                }))
                              }
                              className={`h-8 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer disabled:opacity-45 ${
                                active
                                  ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                                  : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#111917] hover:border-[#0D7A5F]/50'
                              }`}
                            >
                              ₹{amt.toLocaleString('en-IN')}
                            </button>
                          );
                        })}
                      </div>

                      <div className="relative max-w-xs">
                        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs font-semibold text-[#64706B]">
                          ₹
                        </span>
                        <CleanNumberInput
                          disabled={!draft.dailyProfitTargetEnabled}
                          value={draft.dailyProfitTargetAmount ?? 5000}
                          onValueChange={(next) =>
                            setDraft((prev) => ({
                              ...prev,
                              dailyProfitTargetAmount: next,
                            }))
                          }
                          className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] pr-3 pl-7 font-mono text-sm font-semibold tabular-nums text-[#15803D] focus:border-[#0D7A5F] focus:bg-white focus:outline-none disabled:opacity-50"
                        />
                      </div>
                      <p className="text-xs text-[#64706B]">
                        {tr('daily_target_amount_hint')}
                      </p>
                    </div>
                  )}
                </div>

                {/* Daily Max Trades Per Day */}
                <div className="space-y-2.5 border-t border-[#EBF0EE] pt-4">
                  <label className="flex cursor-pointer items-start justify-between gap-3">
                    <div>
                      <span className="block text-xs font-semibold text-[#111917]">
                        {tr('daily_max_trades_label')}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#64706B]">
                        {tr('daily_max_trades_desc')}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.dailyMaxTradesEnabled}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          dailyMaxTradesEnabled: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                    />
                  </label>

                  <div className="max-w-xs">
                    <CleanNumberInput
                      disabled={!draft.dailyMaxTradesEnabled}
                      value={draft.maxTradesPerDay}
                      onValueChange={(next) =>
                        setDraft((prev) => ({
                          ...prev,
                          maxTradesPerDay: next,
                        }))
                      }
                      className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 font-mono text-sm font-semibold tabular-nums text-[#111917] focus:border-[#0D7A5F] focus:bg-white focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Multi-Trade Toggle & Max Simultaneous Positions */}
                <div className="space-y-3 border-t border-[#EBF0EE] pt-4">
                  <label className="flex cursor-pointer items-start justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#0D7A5F]" />
                      <div>
                        <span className="block text-xs font-semibold text-[#111917]">
                          {tr('multi_trade_label')}
                        </span>
                        <span className="mt-0.5 block text-xs text-[#64706B]">
                          {tr('multi_trade_desc')}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.multiTradeEnabled}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          multiTradeEnabled: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                    />
                  </label>

                  <div>
                    <span className="block text-xs font-medium text-[#52605B]">
                      {tr('max_positions_label')}
                    </span>
                    <div className="mt-2 grid grid-cols-5 gap-2">
                      {[1, 2, 3, 4, 5].map((count) => {
                        const active =
                          (draft.multiTradeEnabled
                            ? draft.maxSimultaneousTrades
                            : 1) === count;
                        return (
                          <button
                            key={count}
                            type="button"
                            disabled={!draft.multiTradeEnabled && count > 1}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                maxSimultaneousTrades: count,
                              }))
                            }
                            className={`h-9 rounded-lg border font-mono text-sm font-bold tabular-nums transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                              active
                                ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                                : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#111917] hover:border-[#0D7A5F]/50'
                            }`}
                          >
                            {count}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Trade Cost (₹20/trade) & Realistic Demo Simulation */}
            <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
                  <Coins className="h-4 w-4" />
                </div>
                <h2 className="text-base font-semibold text-[#111917]">
                  {tr('trade_fee_section')}
                </h2>
              </div>

              <div className="mt-5 space-y-4 border-t border-[#EBF0EE] pt-5">
                <div>
                  <label
                    htmlFor="trade-fee-input"
                    className="block text-xs font-semibold text-[#111917]"
                  >
                    {tr('trade_fee_label')}
                  </label>
                  <div className="relative mt-1.5 max-w-xs">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs font-semibold text-[#64706B]">
                      ₹
                    </span>
                    <CleanNumberInput
                      id="trade-fee-input"
                      value={draft.tradeFeePerTrade}
                      onValueChange={(next) =>
                        setDraft((prev) => ({
                          ...prev,
                          tradeFeePerTrade: next,
                        }))
                      }
                      className="h-10 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] pr-3 pl-7 font-mono text-sm font-semibold tabular-nums text-[#111917] focus:border-[#0D7A5F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64706B]">
                    {tr('trade_fee_hint')}
                  </p>
                </div>

                <label className="flex cursor-pointer items-start justify-between gap-3 border-t border-[#EBF0EE] pt-4">
                  <div>
                    <span className="block text-xs font-semibold text-[#111917]">
                      {tr('skip_fee_guard_label')}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[#64706B]">
                      {tr('skip_fee_guard_hint')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.skipUnprofitableFeeTrades}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        skipUnprofitableFeeTrades: e.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                  />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-3 border-t border-[#EBF0EE] pt-4">
                  <div>
                    <span className="block text-xs font-semibold text-[#111917]">
                      {tr('realistic_demo_label')}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[#64706B]">
                      {tr('realistic_demo_hint')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.realisticDemoExecution}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        realisticDemoExecution: e.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                  />
                </label>
              </div>
            </section>

            {/* Market Protection (Order Slippage & Spike Guard) */}
            <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-semibold text-[#111917]">
                    {tr('market_protection_title')}
                  </h2>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
                    draft.marketProtectionEnabled
                      ? 'bg-[#E9F5F1] text-[#0D7A5F]'
                      : 'bg-[#F1F4F2] text-[#64706B]'
                  }`}
                >
                  {draft.marketProtectionEnabled
                    ? tr('market_protection_active_badge')
                    : tr('market_protection_off_badge')}
                </span>
              </div>

              <div className="mt-5 space-y-4 border-t border-[#EBF0EE] pt-5">
                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <div>
                    <span className="block text-xs font-semibold text-[#111917]">
                      {tr('market_protection_title')}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[#64706B]">
                      {tr('market_protection_desc')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.marketProtectionEnabled}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        marketProtectionEnabled: e.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                  />
                </label>

                <div
                  className={
                    draft.marketProtectionEnabled
                      ? 'space-y-3'
                      : 'pointer-events-none space-y-3 opacity-45'
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="market-protection-pct"
                      className="text-xs font-semibold text-[#111917]"
                    >
                      {tr('market_protection_band_label')}
                    </label>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                      ±{draft.marketProtectionPercent}%
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {[0.5, 1, 2, 3, 5].map((pct) => {
                      const active =
                        Math.abs(draft.marketProtectionPercent - pct) < 0.01;
                      return (
                        <button
                          key={pct}
                          type="button"
                          disabled={!draft.marketProtectionEnabled}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              marketProtectionPercent: pct,
                            }))
                          }
                          className={`h-9 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            active
                              ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                              : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#111917] hover:border-[#0D7A5F]/50'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>

                  <input
                    id="market-protection-pct"
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.5}
                    disabled={!draft.marketProtectionEnabled}
                    value={draft.marketProtectionPercent}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        marketProtectionPercent: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#0D7A5F]"
                  />

                  <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-[#EBF0EE] bg-[#F8FAF9] px-3 py-2.5">
                    <div>
                      <span className="block text-[11px] font-medium text-[#64706B]">
                        {tr('market_protection_buy_cap')}
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                        LTP +{draft.marketProtectionPercent}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-[#64706B]">
                        {tr('market_protection_sell_floor')}
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#DC2626]">
                        LTP -{draft.marketProtectionPercent}%
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#64706B]">
                    {tr('market_protection_band_hint')}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Two-Part Momentum Signal (ORB 15m + Volume >= 1.5x + Moving Average + Nifty 50 <= ₹2000) & Backtester */}
        <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#111917]">
                  {tr('momentum_section_title')}
                </h2>
                <p className="text-xs text-[#64706B]">
                  {tr('momentum_enable_desc')}
                </p>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 py-1.5 text-xs font-semibold text-[#111917]">
              <input
                type="checkbox"
                checked={draft.momentumSignalEnabled}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    momentumSignalEnabled: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#0D7A5F]"
              />
              <span>{tr('momentum_enable_label')}</span>
            </label>
          </div>

          <div
            className={
              draft.momentumSignalEnabled
                ? 'mt-5 grid grid-cols-1 gap-5 border-t border-[#EBF0EE] pt-5 lg:grid-cols-2'
                : 'pointer-events-none mt-5 grid grid-cols-1 gap-5 border-t border-[#EBF0EE] pt-5 opacity-45 lg:grid-cols-2'
            }
          >
            {/* Left: Entry Signal Conditions (15m ORB + 1.5x Volume + Moving Average) */}
            <div className="space-y-4">
              <label className="flex cursor-pointer items-start justify-between gap-3">
                <div>
                  <span className="block text-xs font-semibold text-[#111917]">
                    {tr('momentum_orb_label')}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#64706B]">
                    {tr('momentum_orb_hint')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draft.orbBreakoutEnabled}
                  disabled={!draft.momentumSignalEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      orbBreakoutEnabled: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                />
              </label>

              <div className="border-t border-[#EBF0EE] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111917]">
                    {tr('momentum_vol_label')}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                    ≥ {draft.volumeSpikeMultiplier}x
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[1.2, 1.5, 2.0].map((mult) => {
                    const active =
                      Math.abs((draft.volumeSpikeMultiplier ?? 1.5) - mult) <
                      0.05;
                    return (
                      <button
                        key={mult}
                        type="button"
                        disabled={!draft.momentumSignalEnabled}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            volumeSpikeMultiplier: mult,
                          }))
                        }
                        className={`h-9 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                            : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#111917] hover:border-[#0D7A5F]/50'
                        }`}
                      >
                        {mult}x
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64706B]">
                  {tr('momentum_vol_hint')}
                </p>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-3 border-t border-[#EBF0EE] pt-4">
                <div>
                  <span className="block text-xs font-semibold text-[#111917]">
                    {tr('momentum_ma_label')}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#64706B]">
                    {tr('momentum_ma_hint')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draft.movingAverageFilterEnabled}
                  disabled={!draft.momentumSignalEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      movingAverageFilterEnabled: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                />
              </label>
            </div>

            {/* Right: Stock Universe (Nifty 50 Only + Max Share Price Cap <= ₹2,000) */}
            <div className="space-y-4">
              <label className="flex cursor-pointer items-start justify-between gap-3">
                <div>
                  <span className="block text-xs font-semibold text-[#111917]">
                    {tr('momentum_nifty50_label')}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#64706B]">
                    {tr('momentum_nifty50_hint')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draft.nifty50Only}
                  disabled={!draft.momentumSignalEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      nifty50Only: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-[#0D7A5F]"
                />
              </label>

              <div className="border-t border-[#EBF0EE] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111917]">
                    {tr('momentum_price_cap_label')}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#0D7A5F]">
                    {draft.maxStockPriceCap > 0
                      ? `≤ ₹${draft.maxStockPriceCap}`
                      : 'No Cap'}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[500, 1000, 2000, 5000].map((cap) => {
                    const active = draft.maxStockPriceCap === cap;
                    return (
                      <button
                        key={cap}
                        type="button"
                        disabled={!draft.momentumSignalEnabled}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            maxStockPriceCap: cap,
                          }))
                        }
                        className={`h-9 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0D7A5F] bg-[#0D7A5F] text-white'
                            : 'border-[#D5DFDB] bg-[#F8FAF9] text-[#111917] hover:border-[#0D7A5F]/50'
                        }`}
                      >
                        ≤ ₹{cap}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64706B]">
                  {tr('momentum_price_cap_hint')}
                </p>
              </div>
            </div>
          </div>

          {/* Non-Financial-Advice Caution + Interactive 60-Day Backtester */}
          <div className="mt-5 space-y-3 border-t border-[#EBF0EE] pt-5">
            <div className="flex flex-col gap-3 rounded-lg border border-[#E5DEC9] bg-[#FFFDF7] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#4E3E12]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <div>
                  <strong className="block text-[#78350F]">
                    {tr('momentum_caution_title')}
                  </strong>
                  <span>{tr('momentum_caution_body')}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setBacktestResult(
                    runMomentumBacktest(stocks, draft, totalBudget, 60)
                  )
                }
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#0D7A5F] bg-[#EFF8F5] px-3.5 text-xs font-bold text-[#0D7A5F] transition-colors hover:bg-[#0D7A5F] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {tr('backtest_btn')}
              </button>
            </div>

            {backtestResult && (
              <div className="rounded-lg border border-[#DCE6E1] bg-[#F8FAF9] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111917]">
                    {tr('backtest_summary_title')}
                  </span>
                  <span className="font-mono text-[11px] text-[#52605B]">
                    {backtestResult.testedStocksCount} stocks ·{' '}
                    {backtestResult.tradingDays} days
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-md border border-[#E5ECE9] bg-white p-2.5">
                    <span className="block text-[11px] text-[#64706B]">
                      {tr('backtest_trades_label')}
                    </span>
                    <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-[#111917]">
                      {backtestResult.totalTrades} ({backtestResult.wins}W /{' '}
                      {backtestResult.losses}L)
                    </span>
                  </div>
                  <div className="rounded-md border border-[#E5ECE9] bg-white p-2.5">
                    <span className="block text-[11px] text-[#64706B]">
                      {tr('backtest_winrate_label')}
                    </span>
                    <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-[#0D7A5F]">
                      {backtestResult.winRate}%
                    </span>
                  </div>
                  <div className="rounded-md border border-[#E5ECE9] bg-white p-2.5">
                    <span className="block text-[11px] text-[#64706B]">
                      {tr('backtest_netpnl_label')}
                    </span>
                    <span
                      className={`mt-0.5 block font-mono text-sm font-bold tabular-nums ${
                        backtestResult.netPnl >= 0
                          ? 'text-[#15803D]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      {backtestResult.netPnl >= 0 ? '+' : '-'}₹
                      {Math.abs(backtestResult.netPnl).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="rounded-md border border-[#E5ECE9] bg-white p-2.5">
                    <span className="block text-[11px] text-[#64706B]">
                      {tr('backtest_drawdown_label')}
                    </span>
                    <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-[#DC2626]">
                      -₹
                      {backtestResult.maxDrawdown.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] text-[#64706B]">
                  {tr('backtest_note')}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Save Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8E5] bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-[#15803D]">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4" />
                {tr('settings_saved_msg')}
              </span>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0D7A5F] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#095945] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="h-4 w-4" />
            {tr('settings_save_btn')}
          </button>
        </div>
      </form>

      {/* About Section (Company Details) */}
      <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#111917]">
              {tr('about_section_title')}
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-[#0D7A5F]">
              {tr('about_company_name')}
            </p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#3D4A45]">
              {tr('about_company_desc')}
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-[#EBF0EE] pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-medium text-[#64706B]">
              {tr('about_hq_label')}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#111917]">
              {tr('about_hq_val')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64706B]">
              {tr('about_coverage_label')}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#111917]">
              {tr('about_coverage_val')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64706B]">
              {tr('about_compliance_label')}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#111917]">
              {tr('about_compliance_val')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64706B]">
              {tr('about_support_label')}
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-[#0D7A5F]">
              {tr('about_support_val')}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
