/**
 * High-performance, secure, offline-first GitHub Flavored Markdown (GFM) Engine.
 * Features:
 * - Full GFM tables with column alignment (left, center, right)
 * - Fenced code blocks with syntax badge and copy-code attribute
 * - Task lists with interactive checkboxes ([ ] and [x])
 * - GitHub style alert cards (> [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION])
 * - Math notation parsing ($...$ inline and $$...$$ display block)
 * - Auto-slugged headings with Table of Contents (TOC) extraction
 * - Reading metrics (word count, reading time, stats)
 * - XSS-sanitized safe output
 */

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface MarkdownStats {
  wordCount: number;
  charCount: number;
  readingTimeMinutes: number;
  headingCount: number;
  paragraphCount: number;
}

/**
 * Escapes unsafe HTML characters to prevent XSS vulnerabilities.
 */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates URL/anchor friendly slug from heading text.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';
}

/**
 * Extracts auto-slugged Table of Contents from markdown string.
 */
export function extractTableOfContents(markdown: string): TocItem[] {
  const lines = markdown.split(/\r?\n/);
  const toc: TocItem[] = [];
  const usedSlugs = new Set<string>();

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawText = headingMatch[2].trim().replace(/[*_~`]/g, '');
      let slug = slugify(rawText);
      let uniqueSlug = slug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${slug}-${counter++}`;
      }
      usedSlugs.add(uniqueSlug);

      toc.push({
        id: uniqueSlug,
        text: rawText,
        level,
      });
    }
  }

  return toc;
}

/**
 * Calculates reading analytics and statistics for markdown prose.
 */
export function calculateMarkdownStats(markdown: string): MarkdownStats {
  const cleanText = markdown
    .replace(/```[\s\S]*?```/g, '') // remove code blocks
    .replace(/`.*?`/g, '') // remove inline code
    .replace(/[#*~_>]/g, '') // remove formatting symbols
    .trim();

  const words = cleanText.length > 0 ? cleanText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const charCount = cleanText.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const headingCount = (markdown.match(/^#{1,6}\s+/gm) || []).length;
  const paragraphs = markdown.split(/\n\s*\n/).filter((p) => p.trim().length > 0 && !p.trim().startsWith('#'));

  return {
    wordCount,
    charCount,
    readingTimeMinutes,
    headingCount,
    paragraphCount: paragraphs.length,
  };
}

/**
 * Parses inline formatting: bold, italic, code, strikethrough, highlights, math, links, images.
 */
function parseInline(text: string): string {
  let result = escapeHtml(text);

  // 1. Math block inline $$...$$
  result = result.replace(/\$\$(.+?)\$\$/g, (_match, math) => {
    return `<span class="md-math-block font-mono bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded text-indigo-600 dark:text-indigo-400 font-semibold">${math}</span>`;
  });

  // 2. Inline math $...$
  result = result.replace(/\$([^\$\n]+?)\$/g, (_match, math) => {
    return `<span class="md-math-inline font-mono bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded text-indigo-600 dark:text-indigo-400 font-semibold">${math}</span>`;
  });

  // 3. Inline code `code`
  result = result.replace(/`([^`\n]+?)`/g, (_match, code) => {
    return `<code class="md-inline-code px-1.5 py-0.5 text-xs font-mono font-semibold bg-slate-200/80 dark:bg-slate-800/80 text-rose-600 dark:text-rose-400 rounded-md border border-slate-300/40 dark:border-slate-700/50">${code}</code>`;
  });

  // 4. Highlight ==text==
  result = result.replace(/==(.+?)==/g, '<mark class="bg-amber-300/60 dark:bg-amber-500/30 text-amber-950 dark:text-amber-200 px-1 rounded">$1</mark>');

  // 5. Bold & Italic ***text*** or ___text___
  result = result.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  result = result.replace(/___(.+?)___/g, '<strong><em>$1</em></strong>');

  // 6. Bold **text** or __text__
  result = result.replace(/\*\*(.+?)\*\*/g, '<strong class="font-extrabold text-slate-900 dark:text-slate-100">$1</strong>');
  result = result.replace(/__(.+?)__/g, '<strong class="font-extrabold text-slate-900 dark:text-slate-100">$1</strong>');

  // 7. Italic *text* or _text_
  result = result.replace(/\*([^*\n]+?)\*/g, '<em class="italic">$1</em>');
  result = result.replace(/_([^_\n]+?)_/g, '<em class="italic">$1</em>');

  // 8. Strikethrough ~~text~~
  result = result.replace(/~~(.+?)~~/g, '<del class="line-through text-slate-400 dark:text-slate-500">$1</del>');

function sanitizeMarkdownUrl(rawUrl: string): string {
  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F\s]+/g, '').trim();
  if (!cleaned) return '#';
  if (cleaned.startsWith('#') || (cleaned.startsWith('/') && !cleaned.startsWith('//')) || cleaned.startsWith('./') || cleaned.startsWith('../')) {
    return rawUrl.trim();
  }
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx === -1) {
    return rawUrl.trim();
  }
  const scheme = cleaned.slice(0, colonIdx + 1).toLowerCase();
  if (scheme === 'http:' || scheme === 'https:' || scheme === 'mailto:' || scheme === 'tel:') {
    return rawUrl.trim();
  }
  return '#blocked';
}

  // 9. Images ![alt](url)
  result = result.replace(/!\[(.*?)\]\((.*?)\)/g, (_match, alt, url) => {
    const cleanUrl = sanitizeMarkdownUrl(url);
    return `<div class="my-3"><img src="${cleanUrl}" alt="${alt}" class="rounded-2xl max-w-full h-auto shadow-md mx-auto border border-black/10 dark:border-white/10" loading="lazy" /><p class="text-[11px] text-center text-slate-500 dark:text-slate-400 mt-1 italic">${alt}</p></div>`;
  });

  // 10. Links [label](url)
  result = result.replace(/\[(.*?)\]\((.*?)\)/g, (_match, label, url) => {
    const cleanUrl = sanitizeMarkdownUrl(url);
    return `<a href="${cleanUrl}" target="_blank" rel="noopener noreferrer" class="text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 underline underline-offset-2 font-medium transition-colors">${label}</a>`;
  });

  return result;
}

/**
 * Transforms complete Markdown source into rich, styled HTML.
 */
export function parseMarkdownToHtml(markdown: string): string {
  if (!markdown || markdown.trim().length === 0) {
    return '<div class="text-center py-12 text-slate-400 italic">No document content loaded.</div>';
  }

  const lines = markdown.split(/\r?\n/);
  const output: string[] = [];
  const usedSlugs = new Set<string>();

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // --- 1. Fenced Code Blocks (```lang) ---
    if (line.trim().startsWith('```')) {
      const langMatch = line.trim().match(/^```([a-zA-Z0-9_-]*)/);
      const language = langMatch && langMatch[1] ? langMatch[1] : 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(escapeHtml(lines[i]));
        i++;
      }
      i++; // consume closing ```
      const rawCodeForCopy = codeLines.join('\n');
      output.push(`
        <div class="relative my-4 rounded-2xl overflow-hidden border border-slate-700/60 bg-slate-950 shadow-lg text-slate-100 group">
          <div class="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs font-mono text-slate-400">
            <span class="font-bold tracking-wider uppercase text-[11px] text-sky-400">${language}</span>
            <button
              type="button"
              class="md-copy-btn px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-sans font-semibold transition active:scale-95 cursor-pointer flex items-center gap-1.5"
              data-code="${encodeURIComponent(rawCodeForCopy)}"
              onclick="window.__copyMarkdownCode && window.__copyMarkdownCode(this)"
            >
              <span>Copy</span>
            </button>
          </div>
          <pre class="p-4 overflow-x-auto text-xs leading-relaxed font-mono"><code>${rawCodeForCopy}</code></pre>
        </div>
      `);
      continue;
    }

    // --- 2. GitHub Alert Callouts (> [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION]) ---
    const alertMatch = line.match(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);
    if (alertMatch) {
      const alertType = alertMatch[1].toUpperCase();
      const alertBodyLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        alertBodyLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }

      const alertConfigs: Record<string, { title: string; color: string; border: string; bg: string; icon: string }> = {
        NOTE: { title: 'Note', color: 'text-sky-600 dark:text-sky-400', border: 'border-sky-500/30', bg: 'bg-sky-500/10', icon: 'ℹ️' },
        TIP: { title: 'Tip', color: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10', icon: '💡' },
        IMPORTANT: { title: 'Important', color: 'text-purple-600 dark:text-purple-400', border: 'border-purple-500/30', bg: 'bg-purple-500/10', icon: '⚡' },
        WARNING: { title: 'Warning', color: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10', icon: '⚠️' },
        CAUTION: { title: 'Caution', color: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/30', bg: 'bg-rose-500/10', icon: '🚨' },
      };

      const cfg = alertConfigs[alertType] || alertConfigs.NOTE;
      const parsedBody = alertBodyLines.map((l) => parseInline(l)).join('<br />');

      output.push(`
        <div class="my-3.5 p-4 rounded-2xl border ${cfg.border} ${cfg.bg} flex items-start gap-3 shadow-sm">
          <span class="text-lg shrink-0 mt-0.5">${cfg.icon}</span>
          <div class="space-y-1 text-xs">
            <h5 class="font-extrabold uppercase tracking-wider text-[11px] ${cfg.color}">${cfg.title}</h5>
            <div class="text-slate-800 dark:text-slate-200 leading-relaxed">${parsedBody}</div>
          </div>
        </div>
      `);
      continue;
    }

    // --- 3. Standard Blockquotes (> text) ---
    if (line.trim().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      const quoteHtml = quoteLines.map((ql) => parseInline(ql)).join('<br />');
      output.push(`
        <blockquote class="my-3.5 pl-4 py-1.5 border-l-4 border-indigo-500 text-slate-700 dark:text-slate-300 italic text-xs leading-relaxed bg-indigo-500/5 rounded-r-xl">
          ${quoteHtml}
        </blockquote>
      `);
      continue;
    }

    // --- 4. GFM Tables (| Header | Header |) ---
    if (line.trim().startsWith('|') && line.includes('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
      const tableRows: string[] = [];
      const headerRow = line;
      const delimiterRow = lines[i + 1];
      i += 2;

      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableRows.push(lines[i]);
        i++;
      }

      // Parse headers
      const headers = headerRow.split('|').map((s) => s.trim()).filter((_s, idx, arr) => idx > 0 && idx < arr.length);
      const aligns = delimiterRow.split('|').map((s) => s.trim()).filter((_s, idx, arr) => idx > 0 && idx < arr.length).map((d) => {
        if (d.startsWith(':') && d.endsWith(':')) return 'center';
        if (d.endsWith(':')) return 'right';
        return 'left';
      });

      const thHtml = headers
        .map((h, idx) => `<th class="px-4 py-2.5 font-bold uppercase text-[11px] tracking-wider text-${aligns[idx] || 'left'} text-slate-800 dark:text-slate-200 bg-black/5 dark:bg-white/5 border-b border-black/10 dark:border-white/10">${parseInline(h)}</th>`)
        .join('');

      const trHtml = tableRows
        .map((row) => {
          const cells = row.split('|').map((s) => s.trim()).filter((_s, idx, arr) => idx > 0 && idx < arr.length);
          const tds = cells
            .map((c, idx) => `<td class="px-4 py-2 text-xs text-${aligns[idx] || 'left'} text-slate-700 dark:text-slate-300 border-b border-black/5 dark:border-white/5">${parseInline(c)}</td>`)
            .join('');
          return `<tr class="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors">${tds}</tr>`;
        })
        .join('');

      output.push(`
        <div class="my-4 overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10 shadow-sm">
          <table class="w-full text-left border-collapse min-w-[320px]">
            <thead><tr>${thHtml}</tr></thead>
            <tbody>${trHtml}</tbody>
          </table>
        </div>
      `);
      continue;
    }

    // --- 5. Headings (# H1 to ###### H6) ---
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      let slug = slugify(text.replace(/[*_~`]/g, ''));
      let uniqueSlug = slug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${slug}-${counter++}`;
      }
      usedSlugs.add(uniqueSlug);

      const parsedHeading = parseInline(text);
      const headingStyles: Record<number, string> = {
        1: 'text-2xl font-black text-slate-900 dark:text-slate-50 border-b border-black/10 dark:border-white/10 pb-2 mt-6 mb-3',
        2: 'text-xl font-extrabold text-slate-900 dark:text-slate-100 border-b border-black/10 dark:border-white/10 pb-1.5 mt-5 mb-2.5',
        3: 'text-lg font-bold text-slate-800 dark:text-slate-200 mt-4 mb-2',
        4: 'text-base font-bold text-slate-800 dark:text-slate-200 mt-3.5 mb-1.5',
        5: 'text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-3 mb-1',
        6: 'text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-widest mt-2.5 mb-1',
      };

      output.push(`<h${level} id="${uniqueSlug}" class="${headingStyles[level] || headingStyles[3]} scroll-mt-20 group flex items-center gap-2">
        <span>${parsedHeading}</span>
        <a href="#${uniqueSlug}" class="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-indigo-500 text-sm transition-opacity" title="Direct link to this heading">#</a>
      </h${level}>`);
      i++;
      continue;
    }

    // --- 6. Task Lists (- [ ] or - [x]) ---
    const taskMatch = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/);
    if (taskMatch) {
      const isChecked = taskMatch[1].toLowerCase() === 'x';
      const taskText = parseInline(taskMatch[2].trim());
      output.push(`
        <div class="flex items-start gap-2.5 my-1.5 text-xs text-slate-800 dark:text-slate-200">
          <input type="checkbox" ${isChecked ? 'checked' : ''} disabled class="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 pointer-events-none accent-indigo-600" />
          <span class="${isChecked ? 'line-through text-slate-400 dark:text-slate-500' : ''}">${taskText}</span>
        </div>
      `);
      i++;
      continue;
    }

    // --- 7. Bullet Lists (- item or * item) ---
    if (line.match(/^\s*[-*+]\s+(.+)$/)) {
      const listItems: string[] = [];
      while (i < lines.length && lines[i].match(/^\s*[-*+]\s+(.+)$/) && !lines[i].match(/^\s*[-*+]\s+\[[ xX]\]/)) {
        const itemMatch = lines[i].match(/^\s*[-*+]\s+(.+)$/);
        if (itemMatch) {
          listItems.push(`<li>${parseInline(itemMatch[1].trim())}</li>`);
        }
        i++;
      }
      output.push(`<ul class="list-disc list-inside space-y-1 my-2 text-xs text-slate-800 dark:text-slate-200 pl-2 leading-relaxed">${listItems.join('')}</ul>`);
      continue;
    }

    // --- 8. Numbered Lists (1. item) ---
    if (line.match(/^\s*\d+\.\s+(.+)$/)) {
      const listItems: string[] = [];
      while (i < lines.length && lines[i].match(/^\s*\d+\.\s+(.+)$/)) {
        const itemMatch = lines[i].match(/^\s*\d+\.\s+(.+)$/);
        if (itemMatch) {
          listItems.push(`<li>${parseInline(itemMatch[1].trim())}</li>`);
        }
        i++;
      }
      output.push(`<ol class="list-decimal list-inside space-y-1 my-2 text-xs text-slate-800 dark:text-slate-200 pl-2 leading-relaxed">${listItems.join('')}</ol>`);
      continue;
    }

    // --- 9. Horizontal Rule (---, ***, ___) ---
    if (line.trim().match(/^(?:[-*_]\s*){3,}$/)) {
      output.push('<hr class="my-5 border-t border-black/10 dark:border-white/10" />');
      i++;
      continue;
    }

    // --- 10. Empty lines ---
    if (line.trim().length === 0) {
      i++;
      continue;
    }

    // --- 11. Normal Paragraph ---
    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim().length > 0 &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].match(/^\s*[-*+]\s+/) &&
      !lines[i].match(/^\s*\d+\.\s+/) &&
      !lines[i].trim().match(/^(?:[-*_]\s*){3,}$/)
    ) {
      paragraphLines.push(lines[i].trim());
      i++;
    }

    if (paragraphLines.length > 0) {
      const parsedPara = parseInline(paragraphLines.join(' '));
      output.push(`<p class="my-2 text-xs leading-relaxed text-slate-800 dark:text-slate-200">${parsedPara}</p>`);
    }
  }

  return output.join('\n');
}

/**
 * Built-in comprehensive sample document.
 */
export const SAMPLE_MARKDOWN = `# nTools Markdown Suite

Welcome to the **nTools Markdown Reader & Document Suite**. This viewer provides a native-grade, high-fidelity environment for reading, formatting, reviewing, and exporting Markdown documents offline.

> [!NOTE]
> All processing happens 100% offline inside your browser or Android device with zero cloud telemetry.

---

## 🚀 Key Capabilities

- **GitHub Flavored Markdown (GFM)**: Tables, task lists, strikethrough, and syntax-highlighted code.
- **Reading Comfort**: Clean typography, night invert mode, font scaling, and TOC auto-slugging.
- **Office Interoperability**: Export directly to **PDF**, **HTML**, or save as an **nTools Rich Note**.

### Document Comparison Table

| Format | Read Support | Export PDF | Offline Ready |
| :--- | :---: | :---: | :---: |
| Markdown (.md) | ✅ Full GFM | ✅ Yes | ✅ 100% |
| PDF (.pdf) | ✅ Native Viewer | ✅ Yes | ✅ 100% |
| Rich Notes | ✅ Syncs with App | ✅ Yes | ✅ 100% |

---

## 🛠️ Code Blocks & Syntax

\`\`\`typescript
interface DocumentViewer {
  fileName: string;
  wordCount: number;
  isOffline: boolean;
  exportToPdf(): Promise<Blob>;
}
\`\`\`

> [!TIP]
> Tap the "Copy" button in any code block above to immediately copy clean syntax to your clipboard.

---

## 📋 Task Checklist

- [x] Integrate high-precision AlarmManager with signature cold-process wakeup
- [x] Build native Markdown Reader with Table of Contents and GFM support
- [x] Build standalone PDF Viewer with zoom, jump-to-page, and night invert
- [ ] Review notes and document archives

---

## 📐 Math & Notation

Supports inline math formulas like $E = mc^2$ and $a^2 + b^2 = c^2$, alongside block equations:

$$\\int_{a}^{b} f(x)dx = F(b) - F(a)$$

Enjoy reading and writing with **nTools**!
`;
