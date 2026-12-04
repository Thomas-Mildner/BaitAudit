import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function generateReleaseNotes(cwd, target, tag, repositoryUrl) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const tags = git('tag', '--merged', target, '--list', 'v*')
    .split('\n')
    .filter((name) => /^v\d+\.\d+\.\d+$/.test(name))
    .sort((a, b) => {
      const left = a.slice(1).split('.').map(BigInt);
      const right = b.slice(1).split('.').map(BigInt);
      for (let i = 0; i < 3; i++) {
        if (left[i] !== right[i]) return left[i] > right[i] ? -1 : 1;
      }
      return 0;
    });
  const previous = tags[0];
  const range = previous ? `${previous}..${target}` : target;
  const log = git('log', '--no-merges', '--format=%H%x09%s', range);
  const groups = new Map([
    ['Breaking changes', []],
    ['Features', []],
    ['Fixes', []],
    ['Security', []],
    ['Performance', []],
    ['Other changes', []],
  ]);
  const categories = new Map([
    ['feat', 'Features'],
    ['fix', 'Fixes'],
    ['security', 'Security'],
    ['perf', 'Performance'],
  ]);

  for (const line of log ? log.split('\n') : []) {
    const tab = line.indexOf('\t');
    const hash = line.slice(0, tab);
    const subject = line.slice(tab + 1);
    const conventional = subject.match(/^([a-z]+)(?:\([^)]*\))?(!)?:\s*(.+)$/i);
    const category = conventional?.[2]
      ? 'Breaking changes'
      : categories.get(conventional?.[1]?.toLowerCase()) ?? 'Other changes';
    const text = (conventional?.[3] ?? subject).replace(/([\\`*_{}\[\]<>])/g, '\\$1');
    groups.get(category).push(`- ${text} ([${hash.slice(0, 7)}](${repositoryUrl}/commit/${hash}))`);
  }

  const sections = [...groups]
    .filter(([, entries]) => entries.length)
    .map(([heading, entries]) => `### ${heading}\n${entries.join('\n')}`);
  if (!sections.length) sections.push('No commits since the previous release.');
  if (previous) sections.push(`**Full changelog**: ${repositoryUrl}/compare/${previous}...${tag}`);
  return `${sections.join('\n\n')}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_SHA, TAG_NAME, GITHUB_SERVER_URL, GITHUB_REPOSITORY } = process.env;
  if (!GITHUB_SHA || !TAG_NAME || !GITHUB_SERVER_URL || !GITHUB_REPOSITORY) {
    throw new Error('GITHUB_SHA, TAG_NAME, GITHUB_SERVER_URL and GITHUB_REPOSITORY are required.');
  }
  process.stdout.write(
    generateReleaseNotes(process.cwd(), GITHUB_SHA, TAG_NAME, `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`),
  );
}
