import React, { useState, useRef } from 'react';
import JSZip from 'jszip';
import {
  FolderArchive,
  Upload,
  Download,
  Trash2,
  File as FileIcon,
  Plus,
  CheckCircle2,
  AlertCircle,
  PackageOpen,
} from 'lucide-react';
import { saveAndDownloadFile } from '../lib/fileDownloader';

interface ExtractedEntry {
  name: string;
  size: number;
  entry: JSZip.JSZipObject;
}

export function ZipArchiveTab() {
  const [mode, setMode] = useState<'create' | 'extract'>('create');
  const [filesToZip, setFilesToZip] = useState<File[]>([]);
  const [zipName, setZipName] = useState('ntools-archive');
  const [isProcessing, setIsProcessing] = useState(false);
  const [createdBlob, setCreatedBlob] = useState<Blob | null>(null);
  const [extractedEntries, setExtractedEntries] = useState<ExtractedEntry[]>([]);
  const [sourceZipName, setSourceZipName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const createInputRef = useRef<HTMLInputElement>(null);
  const extractInputRef = useRef<HTMLInputElement>(null);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setCreatedBlob(null);
    if (!e.target.files) return;
    const picked = Array.from(e.target.files);
    setFilesToZip((prev) => [...prev, ...picked]);
    e.target.value = '';
  };

  const handleCreateZip = async () => {
    if (filesToZip.length === 0) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const zip = new JSZip();
      for (const f of filesToZip) {
        const buf = await f.arrayBuffer();
        zip.file(f.name, buf);
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      setCreatedBlob(blob);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to create ZIP archive.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setExtractedEntries([]);
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;

    setIsProcessing(true);
    setSourceZipName(f.name);
    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const MAX_ZIP_ENTRIES = 500;
      const MAX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024; // 100 MB safety cap
      const entries: ExtractedEntry[] = [];
      let totalUncompressed = 0;

      zip.forEach((relativePath, zipEntry) => {
        if (!zipEntry.dir) {
          if (entries.length >= MAX_ZIP_ENTRIES) {
            throw new Error('ZIP archive exceeds 500-file safety limit.');
          }
          const entrySize = (zipEntry as any)._data?.uncompressedSize || 0;
          totalUncompressed += entrySize;
          if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
            throw new Error('ZIP archive exceeds 100 MB uncompressed safety limit.');
          }
          entries.push({
            name: relativePath,
            size: entrySize,
            entry: zipEntry,
          });
        }
      });
      if (entries.length === 0) {
        setErrorMsg('This ZIP archive has no files.');
      }
      setExtractedEntries(entries);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not read ZIP file. It may be corrupted or encrypted.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadEntry = async (item: ExtractedEntry) => {
    try {
      const blob = await item.entry.async('blob');
      if (blob.size > 100 * 1024 * 1024) {
        setErrorMsg(`"${item.name}" exceeds the 100 MB extraction safety limit.`);
        return;
      }
      const rawBase = item.name.split(/[/\\]/).pop() || item.name;
      const baseName = rawBase.replace(/\.\./g, '_');
      await saveAndDownloadFile(blob, baseName);
    } catch {
      setErrorMsg(`Failed to extract "${item.name}".`);
    }
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="liquid-glass-card liquid-specular rounded-3xl p-5 flex items-center justify-between gap-3 flex-wrap border border-black/10 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <FolderArchive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              ZIP Archive Creator &amp; Extractor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bundle multiple files into a compressed ZIP or extract files from any ZIP offline.
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="liquid-glass-dock liquid-specular grid grid-cols-2 gap-2 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => { setMode('create'); setErrorMsg(null); }}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
            mode === 'create'
              ? 'liquid-glass-accent shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Create ZIP
        </button>
        <button
          type="button"
          onClick={() => { setMode('extract'); setErrorMsg(null); }}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
            mode === 'extract'
              ? 'liquid-glass-accent shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Extract ZIP
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl liquid-glass border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {mode === 'create' ? (
        <div className="space-y-4 p-5 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {filesToZip.length} file(s) selected
            </span>
            <button
              type="button"
              onClick={() => createInputRef.current?.click()}
              className="liquid-glass-btn px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Files</span>
            </button>
            <input ref={createInputRef} type="file" multiple className="hidden" onChange={handleAddFiles} />
          </div>

          {filesToZip.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {filesToZip.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between p-2.5 rounded-xl liquid-glass border border-black/5 dark:border-white/10 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileIcon className="w-4 h-4 text-violet-500 shrink-0" />
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-200">{f.name}</span>
                    <span className="text-[10px] text-slate-400 shrink-0">{formatSize(f.size)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFilesToZip((prev) => prev.filter((_, i) => i !== idx));
                      setCreatedBlob(null);
                    }}
                    className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Archive Name
            </label>
            <input
              type="text"
              value={zipName}
              onChange={(e) => setZipName(e.target.value)}
              className="liquid-glass-input w-full px-3.5 py-2.5 rounded-2xl text-xs text-slate-800 dark:text-slate-200 outline-none border border-black/10 dark:border-white/10"
            />
          </div>

          <button
            type="button"
            disabled={isProcessing || filesToZip.length === 0}
            onClick={handleCreateZip}
            className="liquid-glass-accent w-full py-3 px-4 rounded-2xl text-xs font-bold shadow-lg flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
          >
            {isProcessing ? 'Compressing...' : 'Create ZIP Archive'}
          </button>

          {createdBlob && (
            <div className="p-4 rounded-2xl liquid-glass border border-emerald-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-slate-900 dark:text-white">ZIP Ready</p>
                  <p className="text-[11px] text-slate-500">{formatSize(createdBlob.size)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  saveAndDownloadFile(
                    createdBlob,
                    zipName.endsWith('.zip') ? zipName : `${zipName || 'archive'}.zip`,
                    'application/zip'
                  )
                }
                className="liquid-glass-accent px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download ZIP</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4 p-5 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10">
          <button
            type="button"
            onClick={() => extractInputRef.current?.click()}
            className="liquid-glass-accent w-full py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{sourceZipName ? `Loaded: ${sourceZipName}` : 'Select .ZIP Archive to Extract'}</span>
          </button>
          <input ref={extractInputRef} type="file" accept=".zip,application/zip" className="hidden" onChange={handleOpenZip} />

          {extractedEntries.length > 0 && (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {extractedEntries.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="flex items-center justify-between p-2.5 rounded-xl liquid-glass border border-black/5 dark:border-white/10 text-xs gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PackageOpen className="w-4 h-4 text-violet-500 shrink-0" />
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                    {item.size > 0 && (
                      <span className="text-[10px] text-slate-400 shrink-0">{formatSize(item.size)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadEntry(item)}
                    className="liquid-glass-btn px-3 py-1.5 rounded-xl text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
