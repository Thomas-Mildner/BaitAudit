import { ChevronRight, OctagonAlert, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AuditResult, AuditStatus } from '../../types/audit';

interface ResultSummaryCardProps {
  result: AuditResult;
  onOpenDetails: () => void;
}

const STATUS_META: Record<
  AuditStatus,
  {
    label: string;
    badgeText: string;
    Icon: typeof ShieldCheck;
    cardBorder: string;
    badgeClasses: string;
    barColor: string;
    iconColor: string;
  }
> = {
  safe: {
    label: 'Unauffällig (Safe)',
    badgeText: 'Grün · Keine eindeutigen Hinweise',
    Icon: ShieldCheck,
    cardBorder: 'border-emerald-300 dark:border-emerald-500/40',
    badgeClasses:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30',
    barColor: 'bg-emerald-500',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  suspicious: {
    label: 'Verdächtig (Suspicious)',
    badgeText: 'Gelb · Vorsicht',
    Icon: ShieldAlert,
    cardBorder: 'border-amber-300 dark:border-amber-500/40',
    badgeClasses:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30',
    barColor: 'bg-amber-500',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  phishing: {
    label: 'Phishing-Risiko!',
    badgeText: 'Rot · Hohes Risiko',
    Icon: OctagonAlert,
    cardBorder: 'border-rose-300 dark:border-rose-500/50',
    badgeClasses:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    barColor: 'bg-rose-600 dark:bg-rose-500',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
};

export function TrafficLightDots({ status }: { status: AuditStatus }) {
  return (
    <div
      aria-hidden="true"
      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-900 dark:bg-zinc-950 border border-slate-800 dark:border-zinc-800"
    >
      <span
        className={`w-2.5 h-2.5 rounded-full transition-opacity ${
          status === 'phishing'
            ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
            : 'bg-rose-950/60 opacity-40'
        }`}
      />
      <span
        className={`w-2.5 h-2.5 rounded-full transition-opacity ${
          status === 'suspicious'
            ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
            : 'bg-amber-950/60 opacity-40'
        }`}
      />
      <span
        className={`w-2.5 h-2.5 rounded-full transition-opacity ${
          status === 'safe'
            ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
            : 'bg-emerald-950/60 opacity-40'
        }`}
      />
    </div>
  );
}

export function ResultSummaryCard({ result, onOpenDetails }: ResultSummaryCardProps) {
  const meta = STATUS_META[result.status];
  const StatusIcon = meta.Icon;
  const indicatorCount = result.indicators.length + (result.localIndicators?.length ?? 0);

  return (
    <section
      aria-live="polite"
      className={`rounded-lg border ${meta.cardBorder} bg-white dark:bg-zinc-900 p-3.5 space-y-3`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <StatusIcon className={`w-5 h-5 shrink-0 ${meta.iconColor}`} />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 leading-tight">
              {meta.label}
            </h2>
            <span
              className={`mt-1 inline-block text-[11px] font-medium px-1.5 py-0.5 rounded border ${meta.badgeClasses}`}
            >
              {meta.badgeText}
            </span>
          </div>
        </div>

        <TrafficLightDots status={result.status} />
      </div>

      {/* Risk score meter */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-zinc-400 font-medium">Risk-Score</span>
          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
            {result.riskScore} / 100
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={result.riskScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Phishing-Risiko-Score"
          className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${meta.barColor}`}
            style={{ width: `${Math.max(4, result.riskScore)}%` }}
          />
        </div>
      </div>

      {/* Short 1-sentence conclusion */}
      <p className="text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
        {result.summary}
      </p>

      {/* Extra-click button to view details */}
      <button
        type="button"
        onClick={onOpenDetails}
        className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 dark:bg-zinc-800/70 dark:hover:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700/80 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <span>
          Details anzeigen
          {indicatorCount > 0
            ? ` (${indicatorCount} ${indicatorCount === 1 ? 'Hinweis' : 'Hinweise'})`
            : ''}
        </span>
        <ChevronRight className="w-4 h-4 text-slate-400 dark:text-zinc-400" />
      </button>
    </section>
  );
}

