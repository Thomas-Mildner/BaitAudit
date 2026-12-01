import { useState } from 'react';
import { Check, Eye, EyeOff, Loader2, PlugZap, Save } from 'lucide-react';
import type { BackgroundResponse, LLMSettings } from '../../types/audit';

interface SettingsViewProps {
  initialSettings: LLMSettings;
  onSave: (settings: LLMSettings) => Promise<void>;
}

const PRESETS: Array<{ label: string; baseUrl: string; defaultModel: string }> = [
  {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
  {
    label: 'Ollama (Lokal)',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
  },
  {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
  },
];

export function SettingsView({ initialSettings, onSave }: SettingsViewProps) {
  const [baseUrl, setBaseUrl] = useState(initialSettings.baseUrl);
  const [apiKey, setApiKey] = useState(initialSettings.apiKey);
  const [model, setModel] = useState(initialSettings.model);
  const [showKey, setShowKey] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setBaseUrl(preset.baseUrl);
    if (!model.trim()) {
      setModel(preset.defaultModel);
    }
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!baseUrl.trim() || !model.trim()) {
      setFeedback({
        type: 'error',
        message: 'Bitte gib sowohl eine LLM Base URL als auch einen Model Name an.',
      });
      return;
    }

    try {
      const parsed = new URL(baseUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setFeedback({
          type: 'error',
          message: 'Die Base URL muss mit http:// oder https:// beginnen.',
        });
        return;
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Ungültiges URL-Format. Beispiel: https://api.openai.com/v1',
      });
      return;
    }

    setIsSaving(true);
    try {
      await onSave({ baseUrl, apiKey, model });
      setFeedback({
        type: 'success',
        message: 'Einstellungen lokal gespeichert.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Speichern fehlgeschlagen.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setFeedback(null);
    if (!baseUrl.trim() || !model.trim()) {
      setFeedback({
        type: 'error',
        message: 'Bitte zuerst Base URL und Model Name eintragen.',
      });
      return;
    }

    setIsTesting(true);
    try {
      const response = (await chrome.runtime.sendMessage({
        type: 'TEST_LLM_CONNECTION',
        payload: {
          settings: {
            baseUrl: baseUrl.trim(),
            apiKey: apiKey.trim(),
            model: model.trim(),
          },
        },
      })) as BackgroundResponse<{ model: string; latencyMs: number }>;

      if (response?.ok) {
        setFeedback({
          type: 'success',
          message: `Verbindung erfolgreich (${response.data.model}, ${response.data.latencyMs} ms).`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: response?.error || 'Verbindungstest fehlgeschlagen.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Kommunikation mit dem Background Service Worker fehlgeschlagen.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-3.5">
      {/* Quick Presets */}
      <div>
        <span className="block text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1.5">
          Schnellauswahl (OpenAI-kompatibel)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-300 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Base URL */}
      <div>
        <label
          htmlFor="llm-base-url"
          className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1"
        >
          LLM Base URL <span className="text-rose-500">*</span>
        </label>
        <input
          id="llm-base-url"
          type="url"
          required
          placeholder="https://api.openai.com/v1"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className="w-full px-2.5 py-2 text-xs font-mono rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
        <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
          Endpunkt für <code className="font-mono">/chat/completions</code> (z. B. OpenAI, Ollama, LiteLLM).
        </p>
      </div>

      {/* API Key */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor="llm-api-key"
            className="text-xs font-medium text-slate-700 dark:text-zinc-300"
          >
            API Key
          </label>
          <span className="text-[11px] text-slate-400 dark:text-zinc-500">
            Optional für lokale LLMs
          </span>
        </div>
        <div className="relative">
          <input
            id="llm-api-key"
            type={showKey ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            placeholder="sk-..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full pl-2.5 pr-9 py-2 text-xs font-mono rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={() => setShowKey((prev) => !prev)}
            aria-label={showKey ? 'API Key verbergen' : 'API Key anzeigen'}
            className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 focus:outline-none"
          >
            {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Model Name */}
      <div>
        <label
          htmlFor="llm-model"
          className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1"
        >
          Model Name <span className="text-rose-500">*</span>
        </label>
        <input
          id="llm-model"
          type="text"
          required
          placeholder="gpt-4o-mini oder llama3.2"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="w-full px-2.5 py-2 text-xs font-mono rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role="status"
          className={`rounded-md border px-3 py-2 text-xs leading-relaxed ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleTestConnection}
          disabled={isTesting || isSaving}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          {isTesting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <PlugZap className="w-3.5 h-3.5" />
          )}
          <span>Verbindung testen</span>
        </button>

        <button
          type="submit"
          disabled={isSaving || isTesting}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          {isSaving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : feedback?.type === 'success' && feedback.message.includes('gespeichert') ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>Speichern</span>
        </button>
      </div>
    </form>
  );
}

