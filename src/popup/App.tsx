import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RefreshCw,
  ScanSearch,
  Settings2,
} from 'lucide-react';
import {
  extractDomSignals,
  isAnalyzableTabUrl,
  sanitizeUrlForPrivacy,
} from '../extractor/extractDomSignals';
import type {
  AuditResult,
  BackgroundResponse,
  ExtractedPageSignals,
  LLMSettings,
} from '../types/audit';
import {
  DEFAULT_LLM_SETTINGS,
  isSettingsConfigured,
  loadCachedAuditResult,
  loadLLMSettings,
  saveLLMSettings,
} from '../utils/storage';
import { DetailsView } from './components/DetailsView';
import { Header, type PopupView } from './components/Header';
import { ResultSummaryCard } from './components/ResultSummaryCard';
import { SettingsView } from './components/SettingsView';
import { TargetUrlCard } from './components/TargetUrlCard';

type ScanPhase = 'idle' | 'extracting' | 'analyzing';

export function App() {
  const [view, setView] = useState<PopupView>('main');
  const [settings, setSettings] = useState<LLMSettings>(DEFAULT_LLM_SETTINGS);
  const [isInitializing, setIsInitializing] = useState(true);

  const [activeTab, setActiveTab] = useState<{ id?: number; url: string }>({ url: '' });
  const [scanPhase, setScanPhase] = useState<ScanPhase>('idle');
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [errorState, setErrorState] = useState<{
    message: string;
    suggestSettings?: boolean;
  } | null>(null);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        const loadedSettings = await loadLLMSettings();
        let tabId: number | undefined;
        let tabUrl = '';

        if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          tabId = tab?.id;
          tabUrl = tab?.url || tab?.pendingUrl || '';
        }

        const cached = tabUrl
          ? await loadCachedAuditResult(sanitizeUrlForPrivacy(tabUrl))
          : null;

        if (!mounted) return;
        setSettings(loadedSettings);
        setActiveTab({ id: tabId, url: tabUrl });
        if (cached) {
          setAuditResult(cached);
        }
      } finally {
        if (mounted) {
          setIsInitializing(false);
        }
      }
    }

    void bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveSettings = useCallback(async (nextSettings: LLMSettings) => {
    const normalized = await saveLLMSettings(nextSettings);
    setSettings(normalized);
    setErrorState(null);
  }, []);

  const handleRunAudit = useCallback(async () => {
    setErrorState(null);

    if (!isSettingsConfigured(settings)) {
      setErrorState({
        message: 'Bitte hinterlege zuerst LLM Base URL und Modell in den Einstellungen.',
        suggestSettings: true,
      });
      return;
    }

    const urlCheck = isAnalyzableTabUrl(activeTab.url);
    if (!urlCheck.allowed || !activeTab.id) {
      setErrorState({
        message: urlCheck.reason || 'Der aktuelle Tab kann nicht analysiert werden.',
      });
      return;
    }

    setScanPhase('extracting');

    try {
      const injectionResults = await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: extractDomSignals,
      });

      const signals = injectionResults?.[0]?.result as ExtractedPageSignals | undefined;
      if (!signals || !signals.url) {
        throw new Error(
          'DOM-Quellcode konnte nicht ausgelesen werden. Lade die Seite ggf. neu.',
        );
      }

      setScanPhase('analyzing');

      const response = (await chrome.runtime.sendMessage({
        type: 'ANALYZE_PAGE',
        payload: {
          signals,
          settings,
        },
      })) as BackgroundResponse<AuditResult>;

      if (!response || !response.ok) {
        const needsSettings =
          response?.code === 'AUTH_ERROR' || response?.code === 'CONFIG_ERROR';
        setErrorState({
          message:
            response?.error || 'Analyse fehlgeschlagen. Bitte überprüfe deine LLM-Einstellungen.',
          suggestSettings: needsSettings,
        });
        return;
      }

      setAuditResult(response.data);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      const isPermissionIssue = /cannot access|extensions gallery|chrome:\/\//i.test(
        rawMessage,
      );
      setErrorState({
        message: isPermissionIssue
          ? 'Chrome erlaubt auf dieser geschützten Seite keinen Zugriff auf das DOM.'
          : rawMessage || 'Fehler bei der Seitenanalyse.',
      });
    } finally {
      setScanPhase('idle');
    }
  }, [activeTab.id, activeTab.url, settings]);

  const configured = isSettingsConfigured(settings);
  const urlValidation = isAnalyzableTabUrl(activeTab.url);
  const isScanning = scanPhase !== 'idle';

  return (
    <div className="w-[368px] min-h-[260px] flex flex-col bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        view={view}
        modelName={configured ? settings.model : undefined}
        onNavigate={(target) => {
          if (target === 'details' && !auditResult) return;
          setView(target);
        }}
      />

      <main className="p-4 space-y-3 flex-1">
        {isInitializing ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500 dark:text-zinc-400"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Initialisiere BaitAudit…</span>
          </div>
        ) : view === 'settings' ? (
          <SettingsView initialSettings={settings} onSave={handleSaveSettings} />
        ) : view === 'details' && auditResult ? (
          <DetailsView result={auditResult} onBack={() => setView('main')} />
        ) : (
          <>
            <TargetUrlCard url={activeTab.url} analyzable={urlValidation.allowed} />

            {/* Missing LLM configuration notice */}
            {!configured ? (
              <section
                role="region"
                aria-label="Konfiguration erforderlich"
                className="rounded-lg border border-amber-200 bg-amber-50/90 dark:border-amber-500/30 dark:bg-amber-500/10 p-3.5 space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <Settings2 className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h2 className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                      Kein Custom LLM konfiguriert
                    </h2>
                    <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/90">
                      Hinterlege einen OpenAI-kompatiblen Endpunkt (z. B. OpenAI, Ollama oder LiteLLM), um Seiten zu prüfen.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setView('settings')}
                  className="w-full py-2 px-3 rounded-md text-xs font-medium bg-amber-900 hover:bg-amber-950 text-white dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-zinc-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  Jetzt LLM konfigurieren
                </button>
              </section>
            ) : null}

            {/* Non-analyzable browser page notice */}
            {configured && !urlValidation.allowed ? (
              <div
                role="status"
                className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-xs text-slate-600 dark:text-zinc-400 leading-relaxed"
              >
                {urlValidation.reason}
              </div>
            ) : null}

            {/* Active scanning state */}
            {isScanning ? (
              <section
                role="status"
                aria-live="polite"
                className="rounded-lg border border-sky-200 bg-white dark:border-sky-500/30 dark:bg-zinc-900 p-4 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400 shrink-0">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      {scanPhase === 'extracting'
                        ? 'Extrahiere DOM…'
                        : 'Frage LLM ab…'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {scanPhase === 'extracting'
                        ? 'Lese Formulare, Links, Scripts und Textsignale aus'
                        : `Analysiere Sicherheitssignale mit ${settings.model}`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <div
                    className={`h-1 rounded-full ${
                      scanPhase === 'extracting' || scanPhase === 'analyzing'
                        ? 'bg-sky-500'
                        : 'bg-slate-200 dark:bg-zinc-800'
                    }`}
                  />
                  <div
                    className={`h-1 rounded-full ${
                      scanPhase === 'analyzing'
                        ? 'bg-sky-500 animate-pulse'
                        : 'bg-slate-200 dark:bg-zinc-800'
                    }`}
                  />
                </div>
              </section>
            ) : null}

            {/* Error display */}
            {!isScanning && errorState ? (
              <section
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-3 space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
                  <p className="text-xs leading-relaxed text-rose-800 dark:text-rose-200">
                    {errorState.message}
                  </p>
                </div>
                {errorState.suggestSettings ? (
                  <button
                    type="button"
                    onClick={() => setView('settings')}
                    className="text-xs font-semibold underline underline-offset-2 text-rose-800 hover:text-rose-950 dark:text-rose-300 dark:hover:text-rose-100"
                  >
                    Einstellungen überprüfen →
                  </button>
                ) : null}
              </section>
            ) : null}

            {/* Compact Traffic-Light Result */}
            {!isScanning && auditResult ? (
              <ResultSummaryCard
                result={auditResult}
                onOpenDetails={() => setView('details')}
              />
            ) : null}

            {/* Primary 1-Click Check Button */}
            {configured ? (
              <button
                type="button"
                onClick={handleRunAudit}
                disabled={isScanning || !urlValidation.allowed}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                  auditResult
                    ? 'py-2 px-3 text-xs border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200'
                    : 'py-2.5 px-4 text-sm bg-slate-900 hover:bg-slate-800 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 shadow-xs'
                }`}
              >
                {auditResult ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Seite erneut prüfen</span>
                  </>
                ) : (
                  <>
                    <ScanSearch className="w-4 h-4" />
                    <span>Seite prüfen</span>
                  </>
                )}
              </button>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}

