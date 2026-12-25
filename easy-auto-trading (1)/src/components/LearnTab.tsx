import { useState } from 'react';
import { ArrowRight, ShieldCheck, Target, Building2 } from 'lucide-react';

interface LearnTabProps {
  tr: (key: string) => string;
  onGoToTrade: () => void;
}

const SAMPLE_BUDGETS = [100, 500, 1000, 10000, 100000];

function formatInr(amount: number, decimals = 2): string {
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

const BROKERS = [
  {
    name: 'Zerodha Kite Connect',
    protocol: 'REST & WebSocket API',
    exchange: 'NSE / BSE Equity',
  },
  {
    name: 'Angel One SmartAPI',
    protocol: 'REST & SmartStream',
    exchange: 'NSE / BSE Equity',
  },
  {
    name: 'Upstox Developer API',
    protocol: 'OAuth 2.0 & Market Feed',
    exchange: 'NSE / BSE Equity',
  },
];

export function LearnTab({ tr, onGoToTrade }: LearnTabProps) {
  const [sampleCapital, setSampleCapital] = useState<number>(500);

  const maxLoss = sampleCapital * 0.02;
  const targetGain = sampleCapital * 0.04;
  const safeRemaining = sampleCapital - maxLoss;

  const modules = [
    { title: tr('learn_1_t'), body: tr('learn_1_d') },
    { title: tr('learn_2_t'), body: tr('learn_2_d') },
    { title: tr('learn_3_t'), body: tr('learn_3_d') },
  ];

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-[#111917] [text-wrap:balance]">
            {tr('learn_title')}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#52605B]">
            {tr('learn_intro')}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToTrade}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#0D7A5F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#095945] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7A5F] whitespace-nowrap shrink-0 cursor-pointer sm:self-auto"
        >
          {tr('start_practicing')}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 3 Beginner Modules */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {modules.map((mod) => (
          <article
            key={mod.title}
            className="flex flex-col justify-between rounded-xl border border-[#E2E8E5] bg-white p-5"
          >
            <div>
              <h2 className="text-base font-semibold leading-snug text-[#0D7A5F]">
                {mod.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#3D4A45]">
                {mod.body}
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* Interactive 2% Stop-Loss / 4% Profit Target Calculator */}
      <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-base font-semibold text-[#111917]">
              {tr('calc_title')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#52605B]">
              {tr('calc_subtitle')}
            </p>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg bg-[#F1F5F3] p-1 lg:self-auto"
            role="group"
            aria-label={tr('calc_capital')}
          >
            {SAMPLE_BUDGETS.map((amt) => {
              const active = sampleCapital === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSampleCapital(amt)}
                  className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0D7A5F] text-white'
                      : 'text-[#3D4A45] hover:text-[#111917]'
                  }`}
                >
                  ₹{formatInr(amt, 0)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#EBF0EE] pt-5 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{tr('calc_max_loss')}</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#DC2626]">
              -₹{formatInr(maxLoss)}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
              <Target className="h-3.5 w-3.5 shrink-0" />
              <span>{tr('calc_target_gain')}</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#15803D]">
              +₹{formatInr(targetGain)}
            </p>
          </div>

          <div>
            <span className="text-xs font-medium text-[#52605B]">
              {tr('calc_safe_balance')}
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111917]">
              ₹{formatInr(safeRemaining)}
            </p>
          </div>
        </div>
      </section>

      {/* SEBI-Registered Broker Architecture */}
      <section className="rounded-xl border border-[#E2E8E5] bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E9F5F1] text-[#0D7A5F]">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#111917]">
              {tr('broker_arch_title')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#52605B]">
              {tr('broker_arch_desc')}
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-[#F0F3F1] border-t border-[#EBF0EE]">
          {BROKERS.map((broker) => (
            <div
              key={broker.name}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-sm font-semibold text-[#111917]">
                {broker.name}
              </span>
              <span className="text-xs text-[#52605B]">
                {broker.protocol} · {broker.exchange}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
