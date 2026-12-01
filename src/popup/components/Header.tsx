import { ArrowLeft, Settings, Shield } from 'lucide-react';

export type PopupView = 'main' | 'details' | 'settings';

interface HeaderProps {
  view: PopupView;
  modelName?: string;
  onNavigate: (view: PopupView) => void;
}

export function Header({ view, modelName, onNavigate }: HeaderProps) {
  const isSubView = view !== 'main';

  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <div className="flex items-center gap-2.5 min-w-0">
        {isSubView ? (
          <button
            type="button"
            onClick={() => onNavigate('main')}
            aria-label="Zurück zur Hauptansicht"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-center w-7 h-7 rounded-md bg-slate-900 text-sky-400 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-1 dark:ring-sky-500/30 shrink-0">
            <Shield className="w-4 h-4" />
          </div>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
              {view === 'settings'
                ? 'LLM-Einstellungen'
                : view === 'details'
                  ? 'Analyse-Details'
                  : 'BaitAudit'}
            </h1>
            {view === 'main' && modelName ? (
              <span
                title={`Aktives Modell: ${modelName}`}
                className="inline-block max-w-[130px] truncate px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
              >
                {modelName}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onNavigate(view === 'settings' ? 'main' : 'settings')}
        aria-label={view === 'settings' ? 'Einstellungen schließen' : 'Einstellungen öffnen'}
        aria-pressed={view === 'settings'}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
          view === 'settings'
            ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800'
        }`}
      >
        <Settings className="w-4 h-4" />
      </button>
    </header>
  );
}

