import React, { useState, useMemo } from 'react';
import {
  convertKannadaText,
  DetectedFontType,
} from '../lib/kannadaConverter';
import { TranslationSchema } from '../lib/i18n';
import {
  Sparkles,
  Trash2,
  CheckSquare,
  Square,
  Clipboard,
  Check,
  Download,
  FileCode,
  ArrowRightLeft,
} from 'lucide-react';
import { downloadBlob } from '../lib/docxProcessor';

interface DualPaneConverterProps {
  t: TranslationSchema;
}

export const DualPaneConverter = React.memo(function DualPaneConverter({ t }: DualPaneConverterProps) {
  const [selectedConversion, setSelectedConversion] = useState<'nudi-to-unicode' | 'unicode-to-nudi' | 'shree-to-unicode'>('nudi-to-unicode');
  const [inputText, setInputText] = useState('');
  const [removeSpaces, setRemoveSpaces] = useState(false);
  const [copied, setCopied] = useState(false);

  // Conversion result with latency timing
  const { outputText, latencyMs } = useMemo(() => {
    const startTime = performance.now();
    const result = convertKannadaText(inputText, selectedConversion, {
      removeExtraSpaces: removeSpaces,
    });
    const endTime = performance.now();
    return {
      outputText: result.outputText,
      latencyMs: Math.max(1, Math.round(endTime - startTime)),
    };
  }, [inputText, selectedConversion, removeSpaces]);

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const handlePaste = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) setInputText(clipText);
    } catch (err) {
      console.error('Failed to read clipboard', err);
    }
  };

  const handleReset = () => {
    setInputText('');
  };

  const handleSwapDirection = () => {
    if (selectedConversion === 'nudi-to-unicode') {
      setSelectedConversion('unicode-to-nudi');
      if (outputText) setInputText(outputText);
    } else if (selectedConversion === 'unicode-to-nudi') {
      setSelectedConversion('nudi-to-unicode');
      if (outputText) setInputText(outputText);
    }
  };

  const handleDownloadTxt = () => {
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'Kannada_Converted.txt');
  };

  const getSourceLabel = () => {
    if (selectedConversion === 'nudi-to-unicode') return 'Nudi / Baraha (ASCII)';
    if (selectedConversion === 'unicode-to-nudi') return 'Kannada Unicode (ಕನ್ನಡ)';
    return 'Shree-Lipi (ASCII)';
  };

  const getTargetLabel = () => {
    if (selectedConversion === 'unicode-to-nudi') return 'Nudi / Baraha (ASCII)';
    return 'Kannada Unicode (ಕನ್ನಡ)';
  };

  const getInputPlaceholder = () => {
    if (selectedConversion === 'nudi-to-unicode') {
      return 'Type or paste Nudi / Baraha ASCII text (e.g. PÀ£ÀßqÀ £ÁqÀÄ)...';
    }
    if (selectedConversion === 'unicode-to-nudi') {
      return 'Type or paste Kannada Unicode text (e.g. ಕನ್ನಡ ನಾಡು)...';
    }
    return 'Type or paste Shree-Lipi / Shree-Kan ASCII text...';
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-2.5 pb-2 select-none">
      {/* 1. Explicit Conversion Selector Bar (No Auto-Select) */}
      <div className="rounded-2xl liquid-glass liquid-specular p-1.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedConversion('nudi-to-unicode')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 ${
              selectedConversion === 'nudi-to-unicode'
                ? 'liquid-glass-accent shadow-sm'
                : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
            }`}
          >
            Nudi / Baraha ➔ Unicode
          </button>

          <button
            type="button"
            onClick={() => setSelectedConversion('unicode-to-nudi')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 ${
              selectedConversion === 'unicode-to-nudi'
                ? 'liquid-glass-accent shadow-sm'
                : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
            }`}
          >
            Unicode ➔ Nudi / Baraha
          </button>

          <button
            type="button"
            onClick={() => setSelectedConversion('shree-to-unicode')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 ${
              selectedConversion === 'shree-to-unicode'
                ? 'liquid-glass-accent shadow-sm'
                : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
            }`}
          >
            Shree-Lipi ➔ Unicode
          </button>
        </div>

        {/* Options & Direction Swap */}
        <div className="flex items-center gap-1.5 justify-end shrink-0">
          {(selectedConversion === 'nudi-to-unicode' || selectedConversion === 'unicode-to-nudi') && (
            <button
              type="button"
              onClick={handleSwapDirection}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl liquid-glass-btn text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-black dark:hover:text-white transition active:scale-90"
              title="Swap Input and Output Direction"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Swap</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setRemoveSpaces(!removeSpaces)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition ${
              removeSpaces
                ? 'liquid-glass-accent font-bold shadow-sm'
                : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
            }`}
          >
            {removeSpaces ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            <span>Clean Spaces</span>
          </button>
        </div>
      </div>

      {/* Dual Pane Layout with Clearly Defined Bordered Containers & Smooth Focus Transitions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
        {/* 1. Visible Source Input Container */}
        <div className="rounded-2xl sm:rounded-3xl liquid-glass-card liquid-specular border-2 border-white/60 dark:border-white/10 focus-within:border-black/50 dark:focus-within:border-white/50 transition-all duration-300 p-3 sm:p-4 shadow-sm flex flex-col h-36 sm:h-64">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-slate-800/60 shrink-0">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
              Source: {getSourceLabel()}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePaste}
                className="px-2.5 py-1 rounded-xl liquid-glass-btn text-[11px] font-bold text-slate-700 dark:text-slate-300 transition-all duration-150 flex items-center gap-1 active:scale-95"
                title="Paste from clipboard"
              >
                <Clipboard className="w-3 h-3 text-slate-700 dark:text-slate-300" />
                <span>Paste</span>
              </button>
              {inputText && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1 rounded-xl text-slate-400 hover:text-black dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                  title="Clear text"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Textarea */}
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={getInputPlaceholder()}
            className="flex-1 w-full bg-transparent resize-none outline-none text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 font-sans p-1.5 overflow-y-auto leading-relaxed"
          />

          {/* Footer stats */}
          <div className="text-[10px] font-medium text-slate-400 pt-1.5 border-t border-slate-200/50 dark:border-slate-800/60 shrink-0 flex justify-between items-center">
            <span className="text-slate-800 dark:text-slate-200 font-bold">{getSourceLabel()}</span>
            <span>{inputText.length} chars • {inputText.trim().split(/\s+/).filter(Boolean).length} words</span>
          </div>
        </div>

        {/* 2. Visible Converted Result Container */}
        <div className="rounded-2xl sm:rounded-3xl liquid-glass-card liquid-specular border-2 border-white/60 dark:border-white/10 p-3 sm:p-4 shadow-sm flex flex-col h-36 sm:h-64 transition-all duration-300">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/50 dark:border-slate-800/60 shrink-0">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
              Result: {getTargetLabel()}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!outputText}
                className="px-3 py-1 rounded-xl liquid-glass-accent disabled:opacity-40 text-[11px] font-bold shadow-md transition-all duration-150 flex items-center gap-1 active:scale-95"
              >
                {copied ? <Check className="w-3 h-3" /> : <Clipboard className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                disabled={!outputText}
                className="p-1 rounded-xl liquid-glass-btn text-slate-600 dark:text-slate-300 disabled:opacity-40 transition-colors"
                title="Download .txt"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Textarea */}
          <textarea
            value={outputText}
            readOnly
            placeholder="Converted text will instantly appear here with full Kannada Unicode formatting..."
            className="flex-1 w-full bg-transparent resize-none outline-none text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 font-sans p-2 overflow-y-auto leading-relaxed"
          />

          {/* Footer stats */}
          <div className="text-[10.5px] font-medium text-slate-400 pt-2 border-t border-slate-200/50 dark:border-slate-800/60 shrink-0 flex justify-between items-center">
            <span className="text-slate-800 dark:text-slate-200 font-bold">{getTargetLabel()}</span>
            <span>{outputText.length} chars • {outputText.trim().split(/\s+/).filter(Boolean).length} words</span>
          </div>
        </div>
      </div>
    </div>
  );
});
