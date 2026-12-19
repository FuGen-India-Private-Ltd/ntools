import React, { useState, useRef } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import {
  LayoutGrid,
  Upload,
  RotateCw,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Download,
  CheckCircle2,
  AlertCircle,
  FileEdit,
} from 'lucide-react';
import { saveAndDownloadFile } from '../lib/fileDownloader';

interface PageItem {
  originalIndex: number;
  rotation: number;
}

export interface PdfOrganizerTabProps {
  onEditInEditor?: (blob: Blob, fileName: string) => void;
}

export function PdfOrganizerTab({ onEditInEditor }: PdfOrganizerTabProps = {}) {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setResultBlob(null);
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;

    try {
      const pdf = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      const count = pdf.getPageCount();
      if (count === 0) {
        setErrorMsg('This PDF has no readable pages.');
        return;
      }
      setFile(f);
      setPages(Array.from({ length: count }, (_, i) => ({ originalIndex: i, rotation: 0 })));
    } catch {
      setErrorMsg('Could not open PDF file.');
    }
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    setResultBlob(null);
    setPages((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const rotatePage = (idx: number) => {
    setResultBlob(null);
    setPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
  };

  const removePage = (idx: number) => {
    if (pages.length <= 1) {
      setErrorMsg('At least 1 page must remain in the PDF.');
      return;
    }
    setResultBlob(null);
    setPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleExport = async () => {
    if (!file || pages.length === 0) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(
        src,
        pages.map((p) => p.originalIndex)
      );
      copied.forEach((page, i) => {
        const extraRot = pages[i].rotation;
        if (extraRot !== 0) {
          const cur = page.getRotation().angle;
          page.setRotation(degrees((cur + extraRot) % 360));
        }
        out.addPage(page);
      });
      const bytes = await out.save();
      setResultBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to build organized PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const outFileName = file ? `${file.name.replace(/\.pdf$/i, '')}-organized.pdf` : 'organized.pdf';

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <div className="liquid-glass-card liquid-specular rounded-3xl p-5 flex items-center justify-between gap-3 flex-wrap border border-black/10 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              PDF Page Organizer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reorder, rotate individual pages, or delete unwanted pages completely offline.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="liquid-glass-accent px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>{file ? 'Change PDF' : 'Select PDF'}</span>
        </button>
        <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleFileChange} />
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl liquid-glass border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {pages.length > 0 && (
        <div className="space-y-4 p-5 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {pages.map((p, idx) => (
              <div
                key={`${p.originalIndex}-${idx}`}
                className="p-3 rounded-2xl liquid-glass border border-black/10 dark:border-white/10 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-slate-900 dark:text-white">
                    Page {p.originalIndex + 1}
                  </span>
                  {p.rotation > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
                      {p.rotation}°
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePage(idx, -1)}
                    className="p-1.5 rounded-lg liquid-glass-btn disabled:opacity-30"
                    title="Move earlier"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(idx)}
                    className="p-1.5 rounded-lg liquid-glass-btn text-cyan-600 dark:text-cyan-400"
                    title="Rotate 90°"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removePage(idx)}
                    className="p-1.5 rounded-lg liquid-glass-btn text-rose-500"
                    title="Remove page"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === pages.length - 1}
                    onClick={() => movePage(idx, 1)}
                    className="p-1.5 rounded-lg liquid-glass-btn disabled:opacity-30"
                    title="Move later"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleExport}
            className="liquid-glass-accent w-full py-3 px-4 rounded-2xl text-xs font-bold shadow-lg cursor-pointer"
          >
            {isProcessing ? 'Building PDF...' : `Save Organized PDF (${pages.length} Pages)`}
          </button>

          {resultBlob && (
            <div className="p-4 rounded-2xl liquid-glass border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <span className="font-bold text-slate-900 dark:text-white">Organized PDF Ready</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => saveAndDownloadFile(resultBlob, outFileName, 'application/pdf')}
                  className="liquid-glass-accent px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                {onEditInEditor && (
                  <button
                    type="button"
                    onClick={() => onEditInEditor(resultBlob, outFileName)}
                    className="liquid-glass-btn px-3 py-2 rounded-xl text-xs font-bold text-indigo-500 flex items-center gap-1"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
