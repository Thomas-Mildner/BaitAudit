import { AlertTriangle, CheckCircle2, Cpu, FileSearch } from 'lucide-react';
import type { AuditResult } from '../../types/audit';
import { TrafficLightDots } from './ResultSummaryCard';

interface DetailsViewProps {
  result: AuditResult;
  onBack: () => void;
}

export function DetailsView({ result, onBack }: DetailsViewProps) {
  const statusHeadline =
    result.status === 'safe'
      ? 'Unauffällig – Keine eindeutigen Phishing-Merkmale'
      : result.status === 'suspicious'
        ? 'Verdächtig – Vorsicht geboten'
        : 'Phishing – Hohes Risiko';

  const formattedTime = new Date(result.analyzedAt).toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-3">
      {/* Compact Header Summary */}
      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
            {statusHeadline}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400 mt-0.5">
            Risk-Score: {result.riskScore}/100 · {formattedTime} Uhr
          </p>
        </div>
        <TrafficLightDots status={result.status} />
      </section>

      {/* Red Flags / Indicators */}
      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
            Gefundene Indikatoren ({result.indicators.length})
          </h2>
        </div>

        {result.indicators.length > 0 ? (
          <ul role="list" className="space-y-1.5 pt-0.5">
            {result.indicators.map((indicator, idx) => (
              <li
                key={`${idx}-${indicator.slice(0, 20)}`}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-zinc-300"
              >
                <span
                  aria-hidden="true"
                  className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                    result.status === 'phishing'
                      ? 'bg-rose-500'
                      : result.status === 'suspicious'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                />
                <span>{indicator}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 py-1">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Keine verdächtigen Red Flags im DOM identifiziert.</span>
          </div>
        )}
      </section>

      {result.localIndicators && result.localIndicators.length > 0 ? (
        <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5">
            <FileSearch className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
              Lokale Hinweise ({result.localIndicators.length})
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-400">
            Einzelne Hinweise können harmlos sein.
          </p>
          <ul role="list" className="space-y-1.5">
            {result.localIndicators.map((indicator, idx) => (
              <li
                key={`${idx}-${indicator.slice(0, 20)}`}
                className="text-xs leading-relaxed text-slate-700 dark:text-zinc-300 break-words"
              >
                {indicator}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Full Technical Reasoning */}
      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <FileSearch className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
            Begründung des LLMs
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-700 dark:text-zinc-300 whitespace-pre-line">
          {result.reasoning}
        </p>
      </section>

      {/* Inspected Signals Metadata */}
      <section className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-100/70 dark:bg-zinc-900/60 px-3 py-2 text-[11px] text-slate-500 dark:text-zinc-400 space-y-1">
        {result.signalStats ? (
          <div className="flex items-center justify-between tabular-nums">
            <span>Geprüfte DOM-Signale:</span>
            <span className="font-mono">
              {result.signalStats.forms} Forms · {result.signalStats.links} Links ·{' '}
              {result.signalStats.scripts} Scripts
            </span>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1">
            <Cpu className="w-3 h-3" />
            Modell:
          </span>
          <span className="font-mono truncate max-w-[210px]">{result.modelUsed}</span>
        </div>
      </section>

      <button
        type="button"
        onClick={onBack}
        className="w-full py-2 px-3 rounded-md text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        Zurück zur Übersicht
      </button>
    </div>
  );
}

