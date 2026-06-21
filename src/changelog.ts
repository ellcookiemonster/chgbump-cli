import type { Section } from './commits.ts';
import { renderSections } from './commits.ts';

export type BumpOptions = {
  since: string;
  today: string;
  version?: string;
};

function headingFor(options: BumpOptions): string {
  return options.version ? `## [${options.version}] - ${options.today}` : '## [Unreleased]';
}

export function bumpChangelog(markdown: string, sections: Section[], options: BumpOptions): string {
  const body = renderSections(sections);
  if (body.length === 0) return markdown;
  const heading = headingFor(options);
  const note = 'Changes since `' + options.since + '`.';
  const block = [heading, '', note, '', body].join('\n');
  const lines = markdown.split('\n');
  const start = lines.findIndex((line) => line.trim() === '## [Unreleased]');
  if (start >= 0) {
    let end = lines.length;
    for (let index = start + 1; index < lines.length; index += 1) {
      if (lines[index].startsWith('## ')) {
        end = index;
        break;
      }
    }
    const merged = [...lines.slice(0, start), ...block.split('\n'), '', ...lines.slice(end)].join('\n');
    return `${merged.trimEnd()}\n`;
  }
  const titleEnd = lines[0]?.startsWith('# ') ? 1 : 0;
  const before = lines.slice(0, titleEnd);
  const after = lines.slice(titleEnd).join('\n').replace(/^\n+/, '');
  const merged = [...before, '', ...block.split('\n'), '', after].join('\n');
  return `${merged.trimEnd()}\n`;
}
