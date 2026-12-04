export type AuditStatus = 'safe' | 'suspicious' | 'phishing';

export interface LLMSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ExtractedInputSignal {
  type: string;
  name: string;
  placeholder?: string;
  autocomplete?: string;
}

export interface ExtractedFormSignal {
  action: string;
  rawAction: string;
  method: string;
  isCrossOrigin: boolean;
  hasPasswordField: boolean;
  inputs: ExtractedInputSignal[];
}

export interface ExtractedLinkSignal {
  text: string;
  href: string;
  isExternal: boolean;
  textDomainMismatch: boolean;
  suspiciousScheme: boolean;
}

export interface ExtractedIframeSignal {
  src: string;
  isCrossOrigin: boolean;
  isHidden: boolean;
}

export interface ExtractedPageSignals {
  url: string;
  title: string;
  metaTags: Record<string, string>;
  forms: ExtractedFormSignal[];
  links: ExtractedLinkSignal[];
  iframes: ExtractedIframeSignal[];
  externalScripts: string[];
  visibleTextSnippet: string;
  pageMeta: {
    domain: string;
    protocol: string;
    isPunycode: boolean;
    isIpAddress: boolean;
    subdomainCount: number;
    totalFormsCount: number;
    totalLinksCount: number;
    totalScriptsCount: number;
    hasPasswordInput: boolean;
  };
}

export interface AuditResult {
  status: AuditStatus;
  riskScore: number;
  summary: string;
  indicators: string[];
  localIndicators?: string[];
  reasoning: string;
  analyzedUrl: string;
  analyzedAt: number;
  modelUsed: string;
  signalStats?: {
    forms: number;
    links: number;
    iframes: number;
    scripts: number;
  };
}

export type BackgroundRequest =
  | {
      type: 'ANALYZE_PAGE';
      payload: {
        signals: ExtractedPageSignals;
        settings: LLMSettings;
      };
    }
  | {
      type: 'TEST_LLM_CONNECTION';
      payload: {
        settings: LLMSettings;
      };
    };

export type BackgroundResponse<T = unknown> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      error: string;
      code?: 'AUTH_ERROR' | 'NETWORK_ERROR' | 'TIMEOUT' | 'PARSE_ERROR' | 'CONFIG_ERROR' | 'API_ERROR';
    };

