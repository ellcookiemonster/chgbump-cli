import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { groupCommits } from './commits.ts';
import { bumpChangelog } from './changelog.ts';

export type CliIo = {
  readFile: (path: string) => string;
  writeFile: (path: string, content: string) => void;
  readTitles: (since: string) => string[];
  writeErr: (message: string) => void;
  today: string;
};

const USAGE = 'usage: chgbump CHANGELOG.md --since v1.2.0 [--version 1.3.0]';

export function run(argv: string[], io: CliIo): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      options: {
        since: { type: 'string' },
        version: { type: 'string' },
        today: { type: 'string' },
      },
      allowPositionals: true,
    });
  } catch {
    io.writeErr(USAGE);
    return 2;
  }
  const changelogPath = parsed.positionals[0];
  const since = parsed.values.since;
  if (!changelogPath || !since) {
    io.writeErr(USAGE);
    return 2;
  }
  let markdown: string;
  try {
    markdown = io.readFile(changelogPath);
  } catch {
    io.writeErr(`chgbump: cannot read ${changelogPath}`);
    return 1;
  }
  let titles: string[];
  try {
    titles = io.readTitles(since);
  } catch {
    io.writeErr(`chgbump: cannot read git history since ${since}`);
    return 1;
  }
  const sections = groupCommits(titles);
  const next = bumpChangelog(markdown, sections, {
    since,
    today: parsed.values.today ?? io.today,
    version: parsed.values.version,
  });
  io.writeFile(changelogPath, next);
  return 0;
}

function readGitTitles(since: string): string[] {
  const output = execFileSync('git', ['log', '--format=%s', `${since}..HEAD`], { encoding: 'utf8' });
  return output.split('\n').map((line) => line.trim()).filter((line) => line.length > 0);
}

export function main(): number {
  const io: CliIo = {
    readFile: (path) => readFileSync(path, 'utf8'),
    writeFile: (path, content) => writeFileSync(path, content, 'utf8'),
    readTitles: readGitTitles,
    writeErr: (message) => process.stderr.write(`${message}\n`),
    today: new Date().toISOString().slice(0, 10),
  };
  return run(process.argv.slice(2), io);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main();
}
