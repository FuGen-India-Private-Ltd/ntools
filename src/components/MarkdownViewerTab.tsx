import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FileCode,
  UploadCloud,
  Download,
  BookOpen,
  Columns,
  Code2,
  FileText,
  Search,
  ListTree,
  Sparkles,
  Share2,
  Copy,
  Check,
  CheckCircle2,
  Type,
  SunMedium,
  Moon,
  Bookmark,
  StickyNote,
  Printer,
  ChevronRight,
  Clock,
  Hash,
  Eye,
} from 'lucide-react';
import {
  parseMarkdownToHtml,
  extractTableOfContents,
  calculateMarkdownStats,
  SAMPLE_MARKDOWN,
  TocItem,
  MarkdownStats,
} from '../lib/markdownEngine';
import { saveAndDownloadFile, showToast } from '../lib/fileDownloader';
import { saveStoredNotes, getStoredNotes, NoteItem } from '../lib/notesStorage';
import { getPendingExternalMarkdownNative } from '../lib/widgetSyncBridge';

type ViewMode = 'reader' | 'split' | 'source';
type ReaderTheme = 'glass' | 'night' | 'sepia';
type FontSize = 'sm' | 'base' | 'lg' | 'xl';

export function MarkdownViewerTab() {
  const [markdown, setMarkdown] = useState<string>(SAMPLE_MARKDOWN);
  const [fileName, setFileName] = useState<string>('sample-notes.md');
  const [viewMode, setViewMode] = useState<ViewMode>('reader');
  const [theme, setTheme] = useState<ReaderTheme>('glass');
  const [fontSize, setFontSize] = useState<FontSize>('base');
  const [showToc, setShowToc] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Load any external .md file opened via Android "Open with nTools"
  useEffect(() => {
    const loadExternalMd = async () => {
      const ext = await getPendingExternalMarkdownNative();
      if (ext) {
        setMarkdown(ext.content);
        setFileName(ext.fileName);
        setViewMode('reader');
        showToast('Opened Markdown', `Loaded "${ext.fileName}"`, 'success');
      }
    };

    loadExternalMd();
    window.addEventListener('app-open-markdown', loadExternalMd);
    return () => {
      window.removeEventListener('app-open-markdown', loadExternalMd);
    };
  }, []);

  // Setup global code block copy listener
  useEffect(() => {
    (window as any).__copyMarkdownCode = (btn: HTMLElement) => {
      try {
        const rawCode = decodeURIComponent(btn.getAttribute('data-code') || '');
        if (navigator.clipboard && rawCode) {
          navigator.clipboard.writeText(rawCode);
          const originalText = btn.innerHTML;
          btn.innerHTML = '<span>✓ Copied</span>';
          btn.classList.add('bg-emerald-600', 'text-white');
          setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('bg-emerald-600', 'text-white');
          }, 1800);
        }
      } catch (e) {
        console.debug('Code copy error:', e);
      }
    };
    return () => {
      delete (window as any).__copyMarkdownCode;
    };
  }, []);

  const toc = useMemo<TocItem[]>(() => {
    return extractTableOfContents(markdown);
  }, [markdown]);

  const stats = useMemo<MarkdownStats>(() => {
    return calculateMarkdownStats(markdown);
  }, [markdown]);

  const renderedHtml = useMemo<string>(() => {
    return parseMarkdownToHtml(markdown);
  }, [markdown]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setMarkdown(text);
        showToast('File Loaded', `Loaded "${file.name}" successfully.`, 'success');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.md') || file.name.endsWith('.markdown') || file.name.endsWith('.txt'))) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result;
        if (typeof text === 'string') {
          setMarkdown(text);
          showToast('File Loaded', `Opened "${file.name}" via drag-and-drop.`, 'success');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleDownloadMd = async () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    await saveAndDownloadFile(blob, fileName || 'document.md');
    showToast('Downloaded', `Saved "${fileName || 'document.md'}"`, 'success');
  };

  const handleDownloadHtml = async () => {
    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtmlTitle(fileName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 2.5rem 1.5rem; max-width: 860px; margin: 0 auto; color: #1e293b; background: #f8fafc; }
    @media (prefers-color-scheme: dark) { body { color: #f1f5f9; background: #0f172a; } }
    .md-inline-code { padding: 0.15rem 0.35rem; font-family: monospace; font-size: 0.85em; background: rgba(0,0,0,0.06); border-radius: 4px; color: #e11d48; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
    th, td { border: 1px solid rgba(0,0,0,0.12); padding: 0.5rem 0.75rem; }
    th { background: rgba(0,0,0,0.04); font-weight: bold; }
    blockquote { border-left: 4px solid #6366f1; padding-left: 1rem; font-style: italic; color: #475569; margin: 1rem 0; }
  </style>
</head>
<body>
  ${renderedHtml}
</body>
</html>`;
    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const htmlName = fileName.replace(/\.[^/.]+$/, '') + '.html';
    await saveAndDownloadFile(blob, htmlName);
    showToast('Downloaded', `Exported "${htmlName}"`, 'success');
  };

  const handleSaveToNotes = () => {
    try {
      const existing = getStoredNotes();
      const firstHeadingMatch = markdown.match(/^#\s+(.+)$/m);
      const title = firstHeadingMatch ? firstHeadingMatch[1].trim() : fileName.replace(/\.[^/.]+$/, '');
      const newNote: NoteItem = {
        id: `note_${Date.now()}`,
        title: title || 'Markdown Note',
        content: markdown,
        category: 'work',
        isPinned: false,
        isFavorite: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      saveStoredNotes([newNote, ...existing]);
      showToast('Saved to Rich Notes', `Created note "${newNote.title}". View it in the Notes tab.`, 'success');
    } catch {
      showToast('Save Failed', 'Could not save note to local storage.', 'error');
    }
  };

  const handleCopyMarkdown = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast('Copied', 'Raw Markdown copied to clipboard', 'info');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const themeClasses: Record<ReaderTheme, string> = {
    glass: 'bg-white/40 dark:bg-slate-900/40 text-slate-900 dark:text-slate-100 border border-black/10 dark:border-white/10',
    night: 'bg-slate-950 text-slate-100 border border-slate-800',
    sepia: 'bg-[#fbf0d9] dark:bg-[#2b241c] text-[#433422] dark:text-[#ede0cf] border border-[#d8c29d]/40 dark:border-[#524434]',
  };

  const fontSizes: Record<FontSize, string> = {
    sm: 'text-xs',
    base: 'text-sm',
    lg: 'text-base',
    xl: 'text-lg',
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
      {/* 1. Header Toolbar Bar */}
      <div className="p-3 sm:p-4 rounded-3xl liquid-glass liquid-specular shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Left: File info + Load button */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl liquid-glass-accent text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-sm">
            <FileCode className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 truncate max-w-[200px] sm:max-w-xs">
                {fileName}
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25">
                Markdown
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
              <span>{stats.wordCount.toLocaleString()} words</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {stats.readingTimeMinutes} min read
              </span>
            </p>
          </div>
        </div>

        {/* Center: View Mode Toggles */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-black/5 dark:bg-white/10 self-center md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('reader')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'reader'
                ? 'liquid-glass-accent shadow-sm text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
            title="Clean distraction-free reader mode"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Reader</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'split'
                ? 'liquid-glass-accent shadow-sm text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
            title="Side-by-side editor and live preview"
          >
            <Columns className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Split View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('source')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'source'
                ? 'liquid-glass-accent shadow-sm text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
            title="Edit raw markdown code"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Source</span>
          </button>
        </div>

        {/* Right: Upload + Export Actions */}
        <div className="flex items-center gap-2 flex-wrap self-end md:self-auto">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".md,.markdown,.mdown,.mkd,.txt"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-xl liquid-glass-btn text-xs font-bold flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-95 transition cursor-pointer"
            title="Open Markdown file (.md, .txt)"
          >
            <UploadCloud className="w-3.5 h-3.5 text-indigo-500" />
            <span>Open .md</span>
          </button>

          <button
            type="button"
            onClick={handleSaveToNotes}
            className="px-3 py-1.5 rounded-xl liquid-glass-btn text-xs font-bold flex items-center gap-1.5 hover:text-amber-600 dark:hover:text-amber-400 active:scale-95 transition cursor-pointer"
            title="Save this document directly into your Rich Notes"
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Save to Notes</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleDownloadMd}
              className="p-1.5 rounded-xl liquid-glass-btn hover:text-sky-600 dark:hover:text-sky-400 active:scale-95 transition cursor-pointer"
              title="Download as .md file"
            >
              <Download className="w-4 h-4 text-sky-500" />
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="p-1.5 rounded-xl liquid-glass-btn hover:text-emerald-600 dark:hover:text-emerald-400 active:scale-95 transition cursor-pointer"
              title="Export as styled HTML page"
            >
              <FileText className="w-4 h-4 text-emerald-500" />
            </button>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="p-1.5 rounded-xl liquid-glass-btn hover:text-purple-600 dark:hover:text-purple-400 active:scale-95 transition cursor-pointer"
              title="Copy Raw Markdown"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-purple-500" />}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Controls Sub-bar: Font scale, Theme, TOC toggle, Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-2xl liquid-glass text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Table of Contents Toggle */}
          <button
            type="button"
            onClick={() => setShowToc((prev) => !prev)}
            className={`px-2.5 py-1 rounded-xl font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer ${
              showToc
                ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <ListTree className="w-3.5 h-3.5" />
            <span>Contents ({toc.length})</span>
          </button>

          {/* Theme Selector */}
          <div className="flex items-center gap-1 pl-2 border-l border-black/10 dark:border-white/10">
            <button
              type="button"
              onClick={() => setTheme('glass')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${theme === 'glass' ? 'bg-black/10 dark:bg-white/15 text-indigo-500' : 'text-slate-400 hover:text-slate-600'}`}
              title="Glass Modern Theme"
            >
              <SunMedium className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('night')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${theme === 'night' ? 'bg-black/10 dark:bg-white/15 text-indigo-500' : 'text-slate-400 hover:text-slate-600'}`}
              title="Night Obsidian Theme"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('sepia')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${theme === 'sepia' ? 'bg-black/10 dark:bg-white/15 text-amber-700 font-black' : 'text-slate-400 hover:text-slate-600'}`}
              title="Sepia Warm Book Theme"
            >
              <span className="text-xs font-serif font-bold">Aa</span>
            </button>
          </div>

          {/* Font Size Selector */}
          <div className="flex items-center gap-1 pl-2 border-l border-black/10 dark:border-white/10">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Size:</span>
            {(['sm', 'base', 'lg', 'xl'] as FontSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                className={`px-1.5 py-0.5 rounded text-[11px] font-bold uppercase transition cursor-pointer ${
                  fontSize === sz ? 'bg-indigo-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Sample Loader */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMarkdown(SAMPLE_MARKDOWN);
              setFileName('sample-notes.md');
              showToast('Sample Loaded', 'Loaded rich showcase markdown document.', 'info');
            }}
            className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>Reset Sample</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            title="Print document"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Table of Contents Drawer (Collapsible) */}
        {showToc && toc.length > 0 && (
          <div className="lg:col-span-3 p-3.5 rounded-3xl liquid-glass shadow-sm space-y-2 max-h-[70vh] overflow-y-auto sticky top-20">
            <div className="flex items-center justify-between pb-2 border-b border-black/10 dark:border-white/10">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <ListTree className="w-3.5 h-3.5 text-indigo-500" />
                <span>Outline</span>
              </h4>
              <span className="text-[10px] text-slate-400 font-bold">{toc.length} sections</span>
            </div>
            <nav className="space-y-1">
              {toc.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToHeading(item.id)}
                  style={{ paddingLeft: `${(item.level - 1) * 12 + 6}px` }}
                  className="w-full text-left py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg truncate transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 shrink-0" />
                  <span className="truncate">{item.text}</span>
                </button>
              ))}
            </nav>
          </div>
        )}

        {/* Content Pane */}
        <div className={`${showToc && toc.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12'} space-y-3`}>
          {/* 3a. Reader Mode */}
          {viewMode === 'reader' && (
            <div
              ref={contentRef}
              className={`p-6 sm:p-10 rounded-3xl shadow-md min-h-[60vh] transition-all leading-relaxed ${themeClasses[theme]} ${fontSizes[fontSize]}`}
            >
              <div
                className="markdown-body prose dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: renderedHtml }}
              />
            </div>
          )}

          {/* 3b. Split View Mode */}
          {viewMode === 'split' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch min-h-[65vh]">
              {/* Left: Source Editor */}
              <div className="rounded-3xl liquid-glass overflow-hidden flex flex-col border border-black/10 dark:border-white/10 shadow-sm">
                <div className="px-4 py-2.5 bg-black/5 dark:bg-white/5 border-b border-black/10 dark:border-white/10 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Markdown Source</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">{markdown.length} chars</span>
                </div>
                <textarea
                  value={markdown}
                  onChange={(e) => setMarkdown(e.target.value)}
                  placeholder="Type or paste markdown source..."
                  className="w-full flex-1 p-4 font-mono text-xs leading-relaxed bg-transparent text-slate-900 dark:text-slate-100 resize-none focus:outline-none"
                />
              </div>

              {/* Right: Live Preview */}
              <div className={`p-6 rounded-3xl shadow-sm overflow-y-auto max-h-[75vh] ${themeClasses[theme]} ${fontSizes[fontSize]}`}>
                <div
                  className="markdown-body prose dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: renderedHtml }}
                />
              </div>
            </div>
          )}

          {/* 3c. Raw Source Mode */}
          {viewMode === 'source' && (
            <div className="rounded-3xl liquid-glass overflow-hidden flex flex-col border border-black/10 dark:border-white/10 shadow-sm min-h-[65vh]">
              <div className="px-4 py-2.5 bg-black/5 dark:bg-white/5 border-b border-black/10 dark:border-white/10 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Editor &amp; Raw Source</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="px-2.5 py-1 rounded-lg liquid-glass-btn text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>Copy</span>
                  </button>
                </div>
              </div>
              <textarea
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                placeholder="Write markdown here..."
                className="w-full flex-1 p-5 font-mono text-xs sm:text-sm leading-relaxed bg-slate-950 text-slate-100 resize-y min-h-[500px] focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function escapeHtmlTitle(str: string): string {
  return str.replace(/[&<>"']/g, '');
}
