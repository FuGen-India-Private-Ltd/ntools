import React, { useState, useEffect } from 'react';
import { PdfMergerTab } from './PdfMergerTab';
import { PdfCompressorTab } from './PdfCompressorTab';
import { PdfSplitterTab } from './PdfSplitterTab';
import { DocxPptToPdfConverter } from './DocxPptToPdfConverter';
import { ExcelToPdfConverter } from './ExcelToPdfConverter';
import { ImageToPdfConverter } from './ImageToPdfConverter';
import { ImageCompressorTab } from './ImageCompressorTab';
import { PdfEditorTab } from './PdfEditorTab';
import { PdfViewerTab } from './PdfViewerTab';
import { MarkdownViewerTab } from './MarkdownViewerTab';
import { PdfOrganizerTab } from './PdfOrganizerTab';
import { ZipArchiveTab } from './ZipArchiveTab';
import {
  Layers,
  Minimize2,
  Scissors,
  FileText,
  FileSpreadsheet,
  Images,
  Image as ImageIcon,
  FileEdit,
  Sparkles,
  BookOpenCheck,
  FileCode,
  LayoutGrid,
  FolderArchive,
} from 'lucide-react';

export type FileToolType =
  | 'pdf-viewer'
  | 'md-viewer'
  | 'pdf-merge'
  | 'pdf-compress'
  | 'pdf-split'
  | 'pdf-organize'
  | 'pdf-edit'
  | 'pdf-convert'
  | 'excel-convert'
  | 'image-to-pdf'
  | 'image-compress'
  | 'zip-archive';

interface ToolDef {
  id: FileToolType;
  label: string;
  icon: React.ElementType;
  category: 'core' | 'convert' | 'image';
  categoryLabel: string;
  colorClass: string;
  activeClass: string;
  description: string;
}

const TOOLS: ToolDef[] = [
  {
    id: 'pdf-viewer',
    label: 'PDF Reader',
    icon: BookOpenCheck,
    category: 'core',
    categoryLabel: 'Document Viewer',
    colorClass: 'text-indigo-600 dark:text-indigo-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Fast, secure offline PDF reader with zoom, page jump, eye-comfort night mode, and editor handoff.',
  },
  {
    id: 'md-viewer',
    label: 'Markdown Reader',
    icon: FileCode,
    category: 'core',
    categoryLabel: 'Document Viewer',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Render GitHub-flavored markdown (.md) documents with syntax highlighting, math, tables, and notes import.',
  },
  {
    id: 'pdf-merge',
    label: 'Merge PDFs',
    icon: Layers,
    category: 'core',
    categoryLabel: 'PDF Utility',
    colorClass: 'text-sky-600 dark:text-sky-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Combine multiple PDF files into one clean document with custom page reordering.',
  },
  {
    id: 'pdf-compress',
    label: 'Compress PDF',
    icon: Minimize2,
    category: 'core',
    categoryLabel: 'PDF Utility',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Reduce PDF file size up to 80% while preserving text clarity and embedded graphics.',
  },
  {
    id: 'pdf-split',
    label: 'Split PDF',
    icon: Scissors,
    category: 'core',
    categoryLabel: 'PDF Utility',
    colorClass: 'text-amber-600 dark:text-amber-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Extract custom page ranges or separate all pages into individual standalone PDF files.',
  },
  {
    id: 'pdf-edit',
    label: 'Edit & Annotate PDF',
    icon: FileEdit,
    category: 'core',
    categoryLabel: 'PDF Utility',
    colorClass: 'text-indigo-600 dark:text-indigo-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Draw, highlight, stamp, sign, add text, watermarks, and shapes with offline PDF annotation.',
  },
  {
    id: 'pdf-convert',
    label: 'Doc & PPT to PDF',
    icon: FileText,
    category: 'convert',
    categoryLabel: 'Office Converter',
    colorClass: 'text-blue-600 dark:text-blue-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Convert Microsoft Word (.docx) and PowerPoint (.pptx) documents directly to PDF offline.',
  },
  {
    id: 'excel-convert',
    label: 'Excel to PDF',
    icon: FileSpreadsheet,
    category: 'convert',
    categoryLabel: 'Office Converter',
    colorClass: 'text-teal-600 dark:text-teal-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Render Excel workbooks (.xlsx, .xls) and CSV sheets into styled printable PDF tables.',
  },
  {
    id: 'image-to-pdf',
    label: 'Photos to PDF',
    icon: Images,
    category: 'image',
    categoryLabel: 'Photo Tool',
    colorClass: 'text-pink-600 dark:text-pink-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Compile camera photos, scans, and gallery images (JPG, PNG, WebP) into an organized PDF album.',
  },
  {
    id: 'image-compress',
    label: 'Compress Photos',
    icon: ImageIcon,
    category: 'image',
    categoryLabel: 'Photo Tool',
    colorClass: 'text-rose-600 dark:text-rose-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Compress high-resolution photos and screenshots with lossless or quality slider adjustments.',
  },
  {
    id: 'pdf-organize',
    label: 'Organize PDF',
    icon: LayoutGrid,
    category: 'core',
    categoryLabel: 'PDF Utility',
    colorClass: 'text-cyan-600 dark:text-cyan-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Reorder, rotate individual pages, or remove unwanted pages from any PDF offline.',
  },
  {
    id: 'zip-archive',
    label: 'ZIP Archive',
    icon: FolderArchive,
    category: 'core',
    categoryLabel: 'Archive Tool',
    colorClass: 'text-violet-600 dark:text-violet-400',
    activeClass: 'liquid-glass-accent shadow-sm text-white',
    description: 'Create compressed ZIP bundles from multiple files or extract files from any ZIP offline.',
  },
];

export const FilesHubTab = React.memo(function FilesHubTab() {
  const [activeSubTab, setActiveSubTab] = useState<FileToolType>(() => {
    try {
      const hash = window.location.hash.replace(/^#\/?/, '');
      const params = new URLSearchParams(hash.split('?')[1] || '');
      const tab = params.get('tab') as FileToolType;
      const validTools = [
        'pdf-viewer',
        'md-viewer',
        'pdf-merge',
        'pdf-compress',
        'pdf-split',
        'pdf-organize',
        'pdf-edit',
        'pdf-convert',
        'excel-convert',
        'image-to-pdf',
        'image-compress',
        'zip-archive',
      ];
      if (tab && validTools.includes(tab)) return tab;
    } catch {}
    return 'pdf-viewer';
  });
  const [editingPdf, setEditingPdf] = useState<{ blob: Blob; fileName: string } | null>(null);

  useEffect(() => {
    const handleOpenTool = (e: any) => {
      const tab = e.detail?.tab as FileToolType;
      const validTools = [
        'pdf-viewer',
        'md-viewer',
        'pdf-merge',
        'pdf-compress',
        'pdf-split',
        'pdf-organize',
        'pdf-edit',
        'pdf-convert',
        'excel-convert',
        'image-to-pdf',
        'image-compress',
        'zip-archive',
      ];
      if (tab && validTools.includes(tab)) {
        setActiveSubTab(tab);
      }
    };
    window.addEventListener('open-files-tool', handleOpenTool);
    return () => window.removeEventListener('open-files-tool', handleOpenTool);
  }, []);

  const handleEditInEditor = (blob: Blob, fileName: string) => {
    setEditingPdf({ blob, fileName });
    setActiveSubTab('pdf-edit');
  };

  return (
    <div className="space-y-5 pb-24 max-w-6xl mx-auto">
      {/* Top Concentrated Tools Bar - Responsive Grid (Zero Horizontal Scroll) */}
      <div id="pdf-tools-workspace-top" className="p-2 sm:p-3 rounded-3xl liquid-glass-dock liquid-specular shadow-sm max-w-5xl mx-auto scroll-mt-20">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            const isActive = activeSubTab === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveSubTab(tool.id)}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-all duration-150 active:scale-95 flex items-center justify-center sm:justify-start gap-2 ${
                  isActive
                    ? tool.activeClass
                    : 'liquid-glass-btn text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-inherit' : tool.colorClass}`} />
                <span className="truncate">{tool.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-Tab Tool View */}
      <div key={activeSubTab} className="animate-in fade-in duration-150">
        {activeSubTab === 'pdf-viewer' && (
          <PdfViewerTab
            onEditInEditor={({ blob, fileName }) => handleEditInEditor(blob, fileName)}
            initialFile={editingPdf}
          />
        )}
        {activeSubTab === 'md-viewer' && <MarkdownViewerTab />}
        {activeSubTab === 'pdf-merge' && <PdfMergerTab onEditInEditor={handleEditInEditor} />}
        {activeSubTab === 'pdf-compress' && <PdfCompressorTab onEditInEditor={handleEditInEditor} />}
        {activeSubTab === 'pdf-split' && <PdfSplitterTab onEditInEditor={handleEditInEditor} />}
        {activeSubTab === 'pdf-organize' && <PdfOrganizerTab onEditInEditor={handleEditInEditor} />}
        {activeSubTab === 'pdf-edit' && (
          <PdfEditorTab
            initialBlob={editingPdf?.blob}
            initialFileName={editingPdf?.fileName}
            onClearInitial={() => setEditingPdf(null)}
          />
        )}
        {activeSubTab === 'pdf-convert' && <DocxPptToPdfConverter onEditInEditor={handleEditInEditor} />}
        {activeSubTab === 'excel-convert' && <ExcelToPdfConverter onEditInEditor={handleEditInEditor} />}
        {activeSubTab === 'image-to-pdf' && <ImageToPdfConverter onEditInEditor={handleEditInEditor} />}
        {activeSubTab === 'image-compress' && <ImageCompressorTab />}
        {activeSubTab === 'zip-archive' && <ZipArchiveTab />}
      </div>
    </div>
  );
});

