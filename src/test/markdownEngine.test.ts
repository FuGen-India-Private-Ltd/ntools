import { describe, it, expect } from 'vitest';
import {
  parseMarkdownToHtml,
  extractTableOfContents,
  calculateMarkdownStats,
  slugify,
  escapeHtml,
} from '../lib/markdownEngine';

describe('Markdown Engine Tests', () => {
  it('escapes unsafe HTML to prevent injection', () => {
    const raw = '<script>alert(1)</script>';
    const escaped = escapeHtml(raw);
    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;');
  });

  it('blocks nested javascript: and data: URLs in links and images', () => {
    const md = `[bad1](javascript:javascript:alert(1)) [bad2](data:text/html,<script>alert(1)</script>) ![img](javascript:alert(1)) [ok](https://example.com)`;
    const html = parseMarkdownToHtml(md);
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:text/html');
    expect(html).toContain('#blocked');
    expect(html).toContain('https://example.com');
  });

  it('slugifies heading text correctly', () => {
    expect(slugify('Hello World!')).toBe('hello-world');
    expect(slugify('Section 1.2: Features & Architecture')).toBe('section-12-features-architecture');
    expect(slugify('   ')).toBe('section');
  });

  it('parses headings with unique anchor IDs', () => {
    const md = '# Title\n## Overview\n## Overview';
    const html = parseMarkdownToHtml(md);
    expect(html).toContain('id="title"');
    expect(html).toContain('id="overview"');
    expect(html).toContain('id="overview-1"');
  });

  it('extracts table of contents items', () => {
    const md = '# Main\n## Sub 1\n### Sub Sub\n## Sub 2';
    const toc = extractTableOfContents(md);
    expect(toc).toHaveLength(4);
    expect(toc[0]).toEqual({ id: 'main', text: 'Main', level: 1 });
    expect(toc[1]).toEqual({ id: 'sub-1', text: 'Sub 1', level: 2 });
    expect(toc[2]).toEqual({ id: 'sub-sub', text: 'Sub Sub', level: 3 });
    expect(toc[3]).toEqual({ id: 'sub-2', text: 'Sub 2', level: 2 });
  });

  it('calculates word count and reading time statistics', () => {
    const md = '# Heading\nThis is a sample document with several words to test metrics.';
    const stats = calculateMarkdownStats(md);
    expect(stats.wordCount).toBeGreaterThan(5);
    expect(stats.charCount).toBeGreaterThan(20);
    expect(stats.readingTimeMinutes).toBeGreaterThanOrEqual(1);
    expect(stats.headingCount).toBe(1);
  });

  it('parses GFM tables with alignments', () => {
    const md = `| Name | Role | Status |
| :--- | :---: | ---: |
| Alice | Admin | Active |
| Bob | User | Pending |`;
    const html = parseMarkdownToHtml(md);
    expect(html).toContain('<table');
    expect(html).toContain('text-left');
    expect(html).toContain('text-center');
    expect(html).toContain('text-right');
    expect(html).toContain('Alice');
    expect(html).toContain('Admin');
  });

  it('parses GitHub alert cards', () => {
    const md = `> [!NOTE]
> This is an important note.

> [!WARNING]
> Beware of changes.`;
    const html = parseMarkdownToHtml(md);
    expect(html).toContain('Note');
    expect(html).toContain('Warning');
    expect(html).toContain('This is an important note.');
  });

  it('parses task lists with checkboxes', () => {
    const md = `- [ ] Incomplete task
- [x] Finished task`;
    const html = parseMarkdownToHtml(md);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('checked');
    expect(html).toContain('Finished task');
  });

  it('parses fenced code blocks with language badge', () => {
    const md = '```typescript\nconst greeting: string = "hello";\n```';
    const html = parseMarkdownToHtml(md);
    expect(html).toContain('typescript');
    expect(html).toContain('const greeting');
    expect(html).toContain('md-copy-btn');
  });

  it('parses inline math and math blocks', () => {
    const md = 'Einstein proposed $E = mc^2$ and $$\\sum x = y$$.';
    const html = parseMarkdownToHtml(md);
    expect(html).toContain('md-math-inline');
    expect(html).toContain('md-math-block');
    expect(html).toContain('E = mc^2');
  });
});
