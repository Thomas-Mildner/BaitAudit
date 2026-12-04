import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { generateReleaseNotes } from '../scripts/release-notes.mjs';

let repo;

function git(...args) {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
}

function commit(message) {
  writeFileSync(join(repo, 'file'), message);
  git('add', 'file');
  git('commit', '-m', message);
}

function createRepo() {
  repo = mkdtempSync(join(tmpdir(), 'baitaudit-release-notes-'));
  git('init', '-q');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
}

afterEach(() => {
  if (repo) rmSync(repo, { recursive: true, force: true });
  repo = undefined;
});

describe('release notes', () => {
  it('groups changes since the latest reachable release and links to the comparison', () => {
    createRepo();
    commit('feat: initial feature');
    git('tag', 'v1.0.0');
    commit('feat(ui): add a useful feature');
    git('tag', 'v1.0.1');
    commit('fix: correct an error');
    commit('docs: clarify setup');
    const target = git('rev-parse', 'HEAD');

    const notes = generateReleaseNotes(repo, target, 'v1.0.2', 'https://github.com/example/project');

    expect(notes).toContain('### Fixes');
    expect(notes).toContain('correct an error');
    expect(notes).toContain('### Other changes');
    expect(notes).toContain('clarify setup');
    expect(notes).not.toContain('initial feature');
    expect(notes).not.toContain('add a useful feature');
    expect(notes).toContain('https://github.com/example/project/compare/v1.0.1...v1.0.2');
  });

  it('includes the initial history when no version tag exists', () => {
    createRepo();
    commit('feat: first feature');
    const target = git('rev-parse', 'HEAD');

    const notes = generateReleaseNotes(repo, target, 'v1.0.0', 'https://github.com/example/project');

    expect(notes).toContain('### Features');
    expect(notes).toContain('first feature');
    expect(notes).not.toContain('/compare/');
  });

  it('reports an empty release without using an unrelated tag', () => {
    createRepo();
    commit('feat: first feature');
    git('tag', 'v1.0.0');
    const target = git('rev-parse', 'HEAD');
    commit('feat: later feature');
    git('tag', 'v9.0.0');

    const notes = generateReleaseNotes(repo, target, 'v1.0.1', 'https://github.com/example/project');

    expect(notes).toContain('No commits since the previous release.');
    expect(notes).toContain('/compare/v1.0.0...v1.0.1');
    expect(notes).not.toContain('later feature');
  });

  it('highlights breaking changes and retains unknown commit types', () => {
    createRepo();
    commit('feat(api)!: change the response format');
    commit('constructor: improve setup');
    const target = git('rev-parse', 'HEAD');

    const notes = generateReleaseNotes(repo, target, 'v1.0.0', 'https://github.com/example/project');

    expect(notes).toContain('### Breaking changes');
    expect(notes).toContain('change the response format');
    expect(notes).toContain('### Other changes');
    expect(notes).toContain('improve setup');
  });
});
