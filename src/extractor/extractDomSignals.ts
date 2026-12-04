import type { ExtractedPageSignals } from '../types/audit';

function redactPersonalData(value: string): string {
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[E-Mail]')
    .replace(/(?:\+?\d[\d\s()./-]{6,}\d)/g, (match) => {
      const digitCount = match.replace(/\D/g, '').length;
      return digitCount >= 9 && digitCount <= 15 ? '[Telefonnummer]' : match;
    });
}

export function sanitizeUrlForPrivacy(rawUrl: string): string {
  try {
    const parsedUrl = new URL(rawUrl);
    const redirectParameters = [...parsedUrl.searchParams.keys()].filter((name) =>
      /^(?:redirect(?:_uri|_url)?|url|next|continue|return(?:_to|url)?|destination|dest|target|goto|callback|out|link)$/i.test(
        name,
      ),
    );
    parsedUrl.username = '';
    parsedUrl.password = '';
    parsedUrl.search = '';
    for (const name of new Set(redirectParameters)) {
      parsedUrl.searchParams.append(name, '[redacted]');
    }
    parsedUrl.hash = '';
    return redactPersonalData(parsedUrl.href);
  } catch {
    return redactPersonalData(rawUrl.split(/[?#]/, 1)[0]);
  }
}

/**
 * Self-contained function serialized and injected via `chrome.scripting.executeScript`.
 * IMPORTANT: Do not reference external variables or imports inside `extractDomSignals`.
 */
export function extractDomSignals(): ExtractedPageSignals {
  const MAX_META_TAGS = 20;
  const MAX_FORMS = 15;
  const MAX_INPUTS_PER_FORM = 20;
  const MAX_LINKS = 40;
  const MAX_IFRAMES = 15;
  const MAX_SCRIPTS = 35;
  const MAX_VISIBLE_TEXT = 3000;

  const safeParseUrl = (rawUrl: string, base?: string): URL | null => {
    try {
      return new URL(rawUrl, base);
    } catch {
      return null;
    }
  };

  const redactPageData = (value: string): string =>
    value
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[E-Mail]')
      .replace(/(?:\+?\d[\d\s()./-]{6,}\d)/g, (match) => {
        const digitCount = match.replace(/\D/g, '').length;
        return digitCount >= 9 && digitCount <= 15 ? '[Telefonnummer]' : match;
      });

  const sanitizeUrl = (rawUrl: string, base?: string): string => {
    const parsedUrl = safeParseUrl(rawUrl, base);
    if (!parsedUrl) return redactPageData(rawUrl.split(/[?#]/, 1)[0]);
    const redirectParameters = [...parsedUrl.searchParams.keys()].filter((name) =>
      /^(?:redirect(?:_uri|_url)?|url|next|continue|return(?:_to|url)?|destination|dest|target|goto|callback|out|link)$/i.test(
        name,
      ),
    );
    parsedUrl.username = '';
    parsedUrl.password = '';
    parsedUrl.search = '';
    for (const name of new Set(redirectParameters)) {
      parsedUrl.searchParams.append(name, '[redacted]');
    }
    parsedUrl.hash = '';
    return redactPageData(parsedUrl.href);
  };

  const redactSensitiveText = (value: string): string =>
    redactPageData(value.replace(/\bhttps?:\/\/[^\s"'<>]+/gi, (url) => sanitizeUrl(url)));

  const cleanText = (value: string | null | undefined, maxLen = 160): string => {
    if (!value) return '';
    const collapsed = redactSensitiveText(value).replace(/\s+/g, ' ').trim();
    return collapsed.length > maxLen ? `${collapsed.slice(0, maxLen - 1)}…` : collapsed;
  };

  const getRegistrableRoot = (hostname: string): string => {
    const lower = hostname.toLowerCase().replace(/\.$/, '');
    const parts = lower.split('.').filter(Boolean);
    if (parts.length <= 2) return lower;
    const twoPartTlds = new Set([
      'co.uk',
      'org.uk',
      'ac.uk',
      'com.au',
      'co.jp',
      'co.nz',
      'com.br',
      'co.at',
      'or.at',
    ]);
    const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
    if (twoPartTlds.has(lastTwo) && parts.length >= 3) {
      return `${parts[parts.length - 3]}.${lastTwo}`;
    }
    return lastTwo;
  };

  const isSameSite = (hostA: string, hostB: string): boolean => {
    if (!hostA || !hostB) return true;
    const a = hostA.toLowerCase();
    const b = hostB.toLowerCase();
    if (a === b) return true;
    return getRegistrableRoot(a) === getRegistrableRoot(b);
  };

  const currentUrl = window.location.href;
  const currentHost = window.location.hostname || '';
  const currentProtocol = window.location.protocol || '';
  const isIpAddress =
    /^(?:\d{1,3}\.){3}\d{1,3}$/.test(currentHost) || currentHost.startsWith('[');
  const isPunycode = currentHost.toLowerCase().includes('xn--');
  const hostParts = currentHost.split('.').filter(Boolean);
  const subdomainCount = isIpAddress ? 0 : Math.max(0, hostParts.length - 2);

  // 1. Meta tags (security/identity relevant)
  const metaTags: Record<string, string> = {};
  const metaElements = Array.from(document.querySelectorAll('meta'));
  const relevantMetaPrefixes = [
    'description',
    'keywords',
    'author',
    'generator',
    'robots',
    'referrer',
    'application-name',
    'og:title',
    'og:site_name',
    'og:url',
    'og:description',
    'twitter:title',
    'twitter:site',
  ];

  for (const meta of metaElements) {
    if (Object.keys(metaTags).length >= MAX_META_TAGS) break;
    const rawKey = (
      meta.getAttribute('name') ||
      meta.getAttribute('property') ||
      meta.getAttribute('http-equiv') ||
      ''
    )
      .trim()
      .toLowerCase();
    const rawContent = meta.getAttribute('content') || '';
    const content = cleanText(
      rawKey.endsWith(':url') ? sanitizeUrl(rawContent, currentUrl) : rawContent,
      220,
    );
    if (!rawKey || !content) continue;
    if (
      relevantMetaPrefixes.some((prefix) => rawKey === prefix || rawKey.startsWith(prefix)) ||
      rawKey === 'refresh' ||
      rawKey === 'content-security-policy'
    ) {
      metaTags[rawKey] = content;
    }
  }

  // Canonical link if present
  const canonicalHref = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
  if (canonicalHref) {
    metaTags['canonical'] = cleanText(sanitizeUrl(canonicalHref, currentUrl), 240);
  }

  // 2. Forms & Credential Inputs
  const allFormElements = Array.from(document.querySelectorAll('form'));
  let hasAnyPasswordInput = false;

  const extractInputItem = (el: Element) => {
    const tag = el.tagName.toLowerCase();
    const rawType =
      tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : tag;
    const name = cleanText(
      el.getAttribute('name') || el.getAttribute('id') || el.getAttribute('aria-label'),
      80,
    );
    const placeholder = cleanText(el.getAttribute('placeholder'), 80);
    const autocomplete = cleanText(el.getAttribute('autocomplete'), 40);

    if (rawType === 'password') {
      hasAnyPasswordInput = true;
    }

    const item: {
      type: string;
      name: string;
      placeholder?: string;
      autocomplete?: string;
    } = {
      type: rawType,
      name,
    };
    if (placeholder) item.placeholder = placeholder;
    if (autocomplete) item.autocomplete = autocomplete;
    return item;
  };

  const forms = allFormElements.slice(0, MAX_FORMS).map((form) => {
    const rawAction = (form.getAttribute('action') || '').trim();
    const resolvedUrl = rawAction ? safeParseUrl(rawAction, currentUrl) : null;
    const resolvedAction = resolvedUrl
      ? sanitizeUrl(resolvedUrl.href)
      : rawAction
        ? sanitizeUrl(rawAction, currentUrl)
        : '[gleiche URL]';
    const isCrossOrigin = resolvedUrl
      ? Boolean(resolvedUrl.hostname && !isSameSite(resolvedUrl.hostname, currentHost))
      : false;
    const method = (form.getAttribute('method') || 'get').toUpperCase();

    const fieldEls = Array.from(form.querySelectorAll('input, select, textarea')).slice(
      0,
      MAX_INPUTS_PER_FORM,
    );
    const inputs = fieldEls.map(extractInputItem);
    const hasPasswordField = inputs.some((inp) => inp.type === 'password');

    return {
      action: cleanText(resolvedAction, 300),
      rawAction: rawAction ? cleanText(sanitizeUrl(rawAction, currentUrl), 200) : '',
      method,
      isCrossOrigin,
      hasPasswordField,
      inputs,
    };
  });

  // Detect standalone credential inputs outside <form> tags (common in modern SPA phishing kits)
  const orphanInputs = Array.from(document.querySelectorAll('input')).filter(
    (input) => !input.closest('form'),
  );
  const sensitiveOrphanInputs = orphanInputs.filter((input) => {
    const t = (input.getAttribute('type') || 'text').toLowerCase();
    const signature = `${input.getAttribute('name') || ''} ${input.getAttribute('id') || ''} ${
      input.getAttribute('placeholder') || ''
    } ${input.getAttribute('autocomplete') || ''}`.toLowerCase();
    return (
      t === 'password' ||
      t === 'email' ||
      t === 'tel' ||
      /pass|pwd|login|user|mail|pin|tan|otp|token|card|iban|cvv/.test(signature)
    );
  });

  if (sensitiveOrphanInputs.length > 0 && forms.length < MAX_FORMS) {
    const mappedOrphans = sensitiveOrphanInputs
      .slice(0, MAX_INPUTS_PER_FORM)
      .map(extractInputItem);
    forms.push({
      action: '[Kein <form>-Element – Verarbeitung per JavaScript]',
      rawAction: '',
      method: 'JS',
      isCrossOrigin: false,
      hasPasswordField: mappedOrphans.some((i) => i.type === 'password'),
      inputs: mappedOrphans,
    });
  }

  // 3. Links (prioritize domain mismatches, suspicious schemes, and external links)
  const allAnchorElements = Array.from(document.querySelectorAll('a[href]'));
  const domainLikeRegex = /\b(?:https?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b/i;

  const collectedLinks: Array<{
    text: string;
    href: string;
    isExternal: boolean;
    textDomainMismatch: boolean;
    suspiciousScheme: boolean;
    priority: number;
  }> = [];

  const seenLinkKeys = new Set<string>();

  for (const anchor of allAnchorElements) {
    const rawHref = (anchor.getAttribute('href') || '').trim();
    if (!rawHref || rawHref === '#' || rawHref.startsWith('#')) continue;

    const lowerHref = rawHref.toLowerCase();
    const suspiciousScheme =
      lowerHref.startsWith('javascript:') ||
      lowerHref.startsWith('data:') ||
      lowerHref.startsWith('vbscript:');

    const parsedHref = suspiciousScheme ? null : safeParseUrl(rawHref, currentUrl);
    const resolvedHref = suspiciousScheme
      ? `${lowerHref.split(':', 1)[0]}:`
      : sanitizeUrl(parsedHref?.href || rawHref, currentUrl);
    const isExternal = parsedHref
      ? Boolean(parsedHref.hostname && !isSameSite(parsedHref.hostname, currentHost))
      : false;

    const visibleText = cleanText(
      (anchor as HTMLElement).innerText ||
        anchor.textContent ||
        anchor.getAttribute('aria-label') ||
        anchor.getAttribute('title'),
      120,
    );

    let textDomainMismatch = false;
    if (visibleText && parsedHref?.hostname) {
      const domainMatch = visibleText.match(domainLikeRegex);
      if (domainMatch && domainMatch[1]) {
        const candidateDomain = domainMatch[1].toLowerCase();
        // Verify it looks like a real domain (TLD of at least 2 alpha chars)
        if (/\.[a-z]{2,}$/.test(candidateDomain)) {
          if (!isSameSite(candidateDomain, parsedHref.hostname)) {
            textDomainMismatch = true;
          }
        }
      }
    }

    const dedupeKey = `${visibleText}|${resolvedHref}`;
    if (seenLinkKeys.has(dedupeKey)) continue;
    seenLinkKeys.add(dedupeKey);

    let priority = 0;
    if (textDomainMismatch) priority = 3;
    else if (suspiciousScheme) priority = 2;
    else if (isExternal) priority = 1;

    // Keep suspicious/external links + a small sample of internal links (e.g. login/verify actions)
    if (
      priority > 0 ||
      /login|signin|verify|account|password|secure|update|bank|wallet|anmelden|konto/i.test(
        `${visibleText} ${resolvedHref}`,
      )
    ) {
      collectedLinks.push({
        text: visibleText || '[kein Text]',
        href: cleanText(resolvedHref, 260),
        isExternal,
        textDomainMismatch,
        suspiciousScheme,
        priority,
      });
    }
  }

  collectedLinks.sort((a, b) => b.priority - a.priority);
  const links = collectedLinks.slice(0, MAX_LINKS).map(({ priority: _p, ...rest }) => rest);

  // 4. Iframes
  const allIframeElements = Array.from(document.querySelectorAll('iframe'));
  const iframes = allIframeElements
    .map((iframe) => {
      const rawSrc = (iframe.getAttribute('src') || '').trim();
      const hasSrcdoc = iframe.hasAttribute('srcdoc');
      if (!rawSrc && !hasSrcdoc) return null;

      const parsedSrc = rawSrc ? safeParseUrl(rawSrc, currentUrl) : null;
      const isCrossOrigin = parsedSrc
        ? Boolean(parsedSrc.hostname && !isSameSite(parsedSrc.hostname, currentHost))
        : false;

      const rect = iframe.getBoundingClientRect();
      const style = window.getComputedStyle(iframe);
      const isHidden =
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.opacity === '0' ||
        (rect.width <= 2 && rect.height <= 2);

      return {
        src: hasSrcdoc && !rawSrc
          ? '[inline srcdoc iframe]'
          : cleanText(sanitizeUrl(parsedSrc?.href || rawSrc, currentUrl), 260),
        isCrossOrigin,
        isHidden,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .slice(0, MAX_IFRAMES);

  // 5. External Scripts (src URLs only, deduplicated)
  const allScriptElements = Array.from(document.querySelectorAll('script[src]'));
  const scriptSet = new Set<string>();
  for (const script of allScriptElements) {
    if (scriptSet.size >= MAX_SCRIPTS) break;
    const rawSrc = (script.getAttribute('src') || '').trim();
    if (!rawSrc) continue;
    const parsed = safeParseUrl(rawSrc, currentUrl);
    scriptSet.add(cleanText(sanitizeUrl(parsed?.href || rawSrc, currentUrl), 260));
  }
  const externalScripts = Array.from(scriptSet);

  // 6. Visible Text Snippet (cleaned & truncated to ~3000 chars)
  let rawVisibleText = '';
  if (document.body) {
    rawVisibleText = document.body.innerText || '';
    if (!rawVisibleText.trim()) {
      // Fallback for non-rendered environments (e.g. JSDOM)
      const clone = document.body.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('script, style, noscript, svg, template').forEach((el) => el.remove());
      rawVisibleText = clone.textContent || '';
    }
  }
  const normalizedText = redactSensitiveText(rawVisibleText).replace(/\s+/g, ' ').trim();
  const visibleTextSnippet =
    normalizedText.length > MAX_VISIBLE_TEXT
      ? `${normalizedText.slice(0, MAX_VISIBLE_TEXT)}…`
      : normalizedText;

  return {
    url: sanitizeUrl(currentUrl),
    title: cleanText(document.title, 200),
    metaTags,
    forms,
    links,
    iframes,
    externalScripts,
    visibleTextSnippet,
    pageMeta: {
      domain: currentHost,
      protocol: currentProtocol,
      isPunycode,
      isIpAddress,
      subdomainCount,
      totalFormsCount: allFormElements.length,
      totalLinksCount: allAnchorElements.length,
      totalScriptsCount: allScriptElements.length,
      hasPasswordInput: hasAnyPasswordInput,
    },
  };
}

export function isAnalyzableTabUrl(url: string | undefined): {
  allowed: boolean;
  reason?: string;
} {
  if (!url) {
    return {
      allowed: false,
      reason: 'Keine aktive Seiten-URL verfügbar.',
    };
  }

  const lower = url.toLowerCase();
  if (
    lower.startsWith('chrome://') ||
    lower.startsWith('chrome-extension://') ||
    lower.startsWith('edge://') ||
    lower.startsWith('about:') ||
    lower.startsWith('devtools://') ||
    lower.startsWith('view-source:')
  ) {
    return {
      allowed: false,
      reason: 'Interne Browser-Seiten können aus Sicherheitsgründen nicht geprüft werden.',
    };
  }

  if (
    lower.startsWith('https://chromewebstore.google.com') ||
    lower.startsWith('https://chrome.google.com/webstore')
  ) {
    return {
      allowed: false,
      reason: 'Der Chrome Web Store lässt keine Script-Ausführung durch Erweiterungen zu.',
    };
  }

  return { allowed: true };
}

