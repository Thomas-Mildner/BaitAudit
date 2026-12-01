import { Globe, Lock, TriangleAlert } from 'lucide-react';

interface TargetUrlCardProps {
  url: string;
  analyzable: boolean;
}

function parseDisplayUrl(rawUrl: string): {
  protocol: 'https' | 'http' | 'other';
  host: string;
  path: string;
} {
  if (!rawUrl) {
    return { protocol: 'other', host: 'Kein aktiver Tab', path: '' };
  }
  try {
    const parsed = new URL(rawUrl);
    const protocol =
      parsed.protocol === 'https:'
        ? 'https'
        : parsed.protocol === 'http:'
          ? 'http'
          : 'other';
    const host = parsed.host || parsed.protocol.replace(':', '');
    const rest = `${parsed.pathname}${parsed.search}`;
    return {
      protocol,
      host,
      path: rest === '/' ? '' : rest,
    };
  } catch {
    return { protocol: 'other', host: rawUrl, path: '' };
  }
}

export function TargetUrlCard({ url, analyzable }: TargetUrlCardProps) {
  const { protocol, host, path } = parseDisplayUrl(url);

  return (
    <section
      aria-label="Aktuelle Webseite"
      className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          Aktive Zielseite
        </span>

        {protocol === 'https' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <Lock className="w-3 h-3" />
            HTTPS
          </span>
        )}
        {protocol === 'http' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
            <TriangleAlert className="w-3 h-3" />
            Unverschlüsselt (HTTP)
          </span>
        )}
        {protocol === 'other' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            <Globe className="w-3 h-3" />
            Browser-Seite
          </span>
        )}
      </div>

      <div title={url} className="font-mono text-xs break-all leading-relaxed">
        <span
          className={`font-semibold ${
            analyzable
              ? 'text-slate-900 dark:text-zinc-100'
              : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          {host}
        </span>
        {path ? (
          <span className="text-slate-500 dark:text-zinc-500 line-clamp-1">{path}</span>
        ) : null}
      </div>
    </section>
  );
}

