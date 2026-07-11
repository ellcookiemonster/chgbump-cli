import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommit, groupCommits, formatEntry } from '../src/commits.ts';
import { bumpChangelog } from '../src/changelog.ts';
import { run } from '../src/cli.ts';
import type { CliIo } from '../src/cli.ts';

test('parses scoped breaking title', () => {
  const commit = parseCommit('feat(api)!: drop v1 route');
  assert.ok(commit);
  assert.equal(commit?.type, 'feat');
  assert.equal(commit?.scope, 'api');
  assert.equal(commit?.breaking, true);
  assert.equal(commit?.summary, 'drop v1 route');
});

test('formats scoped entries', () => {
  const commit = parseCommit('fix(logs): avoid empty rotate');
  assert.ok(commit);
  assert.equal(formatEntry(commit), '- **logs:** avoid empty rotate');
});

test('groups and deduplicates titles', () => {
  const sections = groupCommits([
    'feat: add health check',
    'feat: add health check',
    'fix: handle missing file',
    'chore: tidy scripts',
    'not a conventional title',
  ]);
  assert.deepEqual(sections.map((section) => section.heading), ['Added', 'Fixed', 'Maintenance']);
  assert.equal(sections[0]?.entries.length, 1);
});

test('replaces an existing Unreleased block', () => {
  const markdown = '# Changelog\n\n## [Unreleased]\n\n- old\n\n## [1.2.0] - 2024-01-01\n\n- shipped\n';
  const next = bumpChangelog(markdown, [{ heading: 'Added', entries: ['- **api:** add health'] }], {
    since: 'v1.2.0',
    today: '2025-01-02',
  });
  assert.ok(next.includes('## [Unreleased]'));
  assert.ok(next.includes('Changes since `v1.2.0`.'));
  assert.ok(next.includes('- **api:** add health'));
  assert.ok(!next.includes('- old'));
  assert.ok(next.includes('## [1.2.0]'));
});

test('run writes the updated changelog', () => {
  const files = new Map<string, string>([
    ['CHANGELOG.md', '# Changelog\n\n## [Unreleased]\n\n- old\n'],
  ]);
  const errors: string[] = [];
  const io: CliIo = {
    readFile: (path) => {
      const value = files.get(path);
      if (value === undefined) throw new Error('missing');
      return value;
    },
    writeFile: (path, content) => {
      files.set(path, content);
    },
    readTitles: () => ['feat(api): add health', 'fix: avoid crash'],
    writeErr: (message) => {
      errors.push(message);
    },
    today: '2025-01-02',
  };
  assert.equal(run(['CHANGELOG.md', '--since', 'v1.2.0'], io), 0);
  const output = files.get('CHANGELOG.md') ?? '';
  assert.ok(output.includes('### Added'));
  assert.ok(output.includes('### Fixed'));
  assert.equal(errors.length, 0);
});
