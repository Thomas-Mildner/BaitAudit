import type { BackgroundRequest, BackgroundResponse } from '../types/audit';
import { saveCachedAuditResult } from '../utils/storage';
import { analyzeSignalsWithLLM, testLLMConnection } from './llmClient';

chrome.runtime.onMessage.addListener(
  (
    message: BackgroundRequest,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: BackgroundResponse) => void,
  ) => {
    if (!message || typeof message !== 'object' || !('type' in message)) {
      return false;
    }

    if (message.type === 'ANALYZE_PAGE') {
      const { signals, settings } = message.payload;
      void analyzeSignalsWithLLM(signals, settings)
        .then(async (result) => {
          if (result.ok) {
            await saveCachedAuditResult(signals.url, result.data);
          }
          sendResponse(result);
        })
        .catch((err: unknown) => {
          sendResponse({
            ok: false,
            code: 'API_ERROR',
            error:
              err instanceof Error
                ? err.message
                : 'Unerwarteter Fehler im Background Service Worker.',
          });
        });
      return true; // Keep message channel open for async response
    }

    if (message.type === 'TEST_LLM_CONNECTION') {
      const { settings } = message.payload;
      void testLLMConnection(settings)
        .then((result) => sendResponse(result))
        .catch((err: unknown) => {
          sendResponse({
            ok: false,
            code: 'NETWORK_ERROR',
            error: err instanceof Error ? err.message : 'Verbindungstest fehlgeschlagen.',
          });
        });
      return true;
    }

    return false;
  },
);

