export type ConventionalCommit = {
  type: string;
  scope: string | null;
  summary: string;
  breaking: boolean;
  raw: string;
};

export type Section = {
  heading: string;
  entries: string[];
};

const TITLE_PATTERN = /^(?<type>[a-z]+)(?:\((?<scope>[^)]+)\))?(?<breaking>!)?:\s+(?<summary>.+)$/i;

const HEADING_BY_TYPE: Record<string, string> = {
  feat: 'Added',
  fix: 'Fixed',
  perf: 'Changed',
  refactor: 'Changed',
  style: 'Changed',
  docs: 'Docs',
  test: 'Tests',
  build: 'Build',
  ci: 'Build',
  chore: 'Maintenance',
  revert: 'Reverted',
};

const HEADING_ORDER = ['Added', 'Changed', 'Fixed', 'Docs', 'Tests', 'Build', 'Maintenance', 'Reverted'];

export function parseCommit(raw: string): ConventionalCommit | null {
  const line = raw.trim();
  if (line.length === 0) return null;
  const match = TITLE_PATTERN.exec(line);
  if (!match?.groups) return null;
  const type = match.groups.type.toLowerCase();
  const summary = match.groups.summary.trim();
  if (summary.length === 0) return null;
  return {
    type,
    scope: match.groups.scope ?? null,
    summary,
    breaking: match.groups.breaking === '!',
    raw: line,
  };
}

export function formatEntry(commit: ConventionalCommit): string {
  const parts: string[] = [];
  if (commit.breaking) parts.push('**breaking:**');
  if (commit.scope) parts.push(`**${commit.scope}:**`);
  parts.push(commit.summary);
  return `- ${parts.join(' ')}`;
}

export function groupCommits(titles: string[]): Section[] {
  const grouped = new Map<string, string[]>();
  for (const title of titles) {
    const commit = parseCommit(title);
    if (!commit) continue;
    const heading = HEADING_BY_TYPE[commit.type] ?? 'Other';
    const entries = grouped.get(heading) ?? [];
    const entry = formatEntry(commit);
    if (!entries.includes(entry)) entries.push(entry);
    grouped.set(heading, entries);
  }
  const headings = [...HEADING_ORDER, 'Other'];
  return headings
    .filter((heading) => grouped.has(heading))
    .map((heading) => ({ heading, entries: grouped.get(heading) ?? [] }));
}

export function renderSections(sections: Section[]): string {
  const blocks: string[] = [];
  for (const section of sections) {
    if (section.entries.length === 0) continue;
    blocks.push(`### ${section.heading}`);
    blocks.push(...section.entries);
  }
  return blocks.join('\n');
}
