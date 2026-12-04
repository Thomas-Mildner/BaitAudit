import type { AuditResult, LLMSettings } from '../types/audit';

const SETTINGS_STORAGE_KEY = 'baitaudit_llm_settings';
const RESULT_CACHE_KEY = 'baitaudit_last_results_v2';
const MAX_CACHED_RESULTS = 15;

export const DEFAULT_LLM_SETTINGS: LLMSettings = {
  baseUrl: '',
  apiKey: '',
  model: '',
};

export function isSettingsConfigured(settings: LLMSettings | null | undefined): boolean {
  if (!settings) return false;
  return Boolean(settings.baseUrl.trim() && settings.model.trim());
}

export async function loadLLMSettings(): Promise<LLMSettings> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) {
    return { ...DEFAULT_LLM_SETTINGS };
  }
  const stored = await chrome.storage.local.get(SETTINGS_STORAGE_KEY);
  const raw = stored[SETTINGS_STORAGE_KEY] as Partial<LLMSettings> | undefined;
  return {
    baseUrl: raw?.baseUrl?.trim() ?? '',
    apiKey: raw?.apiKey ?? '',
    model: raw?.model?.trim() ?? '',
  };
}

export async function saveLLMSettings(settings: LLMSettings): Promise<LLMSettings> {
  const normalized: LLMSettings = {
    baseUrl: settings.baseUrl.trim().replace(/\/+$/, ''),
    apiKey: settings.apiKey.trim(),
    model: settings.model.trim(),
  };

  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({
      [SETTINGS_STORAGE_KEY]: normalized,
    });
  }
  return normalized;
}

export async function loadCachedAuditResult(url: string): Promise<AuditResult | null> {
  if (!url || typeof chrome === 'undefined' || !chrome.storage?.local) {
    return null;
  }
  const stored = await chrome.storage.local.get(RESULT_CACHE_KEY);
  const cache = (stored[RESULT_CACHE_KEY] as Record<string, AuditResult> | undefined) ?? {};
  return cache[url] ?? null;
}

export async function saveCachedAuditResult(url: string, result: AuditResult): Promise<void> {
  if (!url || typeof chrome === 'undefined' || !chrome.storage?.local) {
    return;
  }
  const stored = await chrome.storage.local.get(RESULT_CACHE_KEY);
  const cache = (stored[RESULT_CACHE_KEY] as Record<string, AuditResult> | undefined) ?? {};

  const updated: Record<string, AuditResult> = {
    ...cache,
    [url]: result,
  };

  const entries = Object.entries(updated).sort(
    ([, a], [, b]) => (b.analyzedAt ?? 0) - (a.analyzedAt ?? 0),
  );
  const trimmed = Object.fromEntries(entries.slice(0, MAX_CACHED_RESULTS));

  await chrome.storage.local.set({
    [RESULT_CACHE_KEY]: trimmed,
  });
}

