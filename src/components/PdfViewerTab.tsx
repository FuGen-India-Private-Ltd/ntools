import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, Upload, ZoomIn, ZoomOut, RotateCw, Download, 
  Share2, Printer, Edit3, ArrowLeft, ArrowRight, Eye, RefreshCw,
  Sun, Moon, Shield, Copy, Check
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { Capacitor } from '@capacitor/core';
import { saveAndDownloadFile } from '../lib/fileDownloader';

interface PdfViewerTabProps {
  onEditInEditor?: (file: { blob: Blob; fileName: string }) => void;
  initialFile?: { blob: Blob; fileName: string } | null;
}

export const PdfViewerTab: React.FC<PdfViewerTabProps> = ({ onEditInEditor, initialFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [nightMode, setNightMode] = useState<boolean>(false);
  const [pageThumbnails, setPageThumbnails] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (initialFile) {
      loadFromBlob(initialFile.blob, initialFile.fileName);
    }
  }, [initialFile]);

  // Clean up object URLs on unmount or file change
  useEffect(() => {
    return () => {
      if (pdfBlobUrl) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [pdfBlobUrl]);

  const loadFromBlob = async (blob: Blob, name: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      setPdfBytes(bytes);
      setFileName(name);

      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const pagesCount = pdfDoc.getPageCount();
      setTotalPages(pagesCount);
      setCurrentPage(1);
      setPageInput('1');
      setRotation(0);
      setZoom(100);

      // Create blob URL for viewing
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
      const url = URL.createObjectURL(blob);
      setPdfBlobUrl(url);
    } catch (err: any) {
      console.error('Failed to load PDF:', err);
      setError('Could not open PDF file. It might be password-protected or corrupted.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      await loadFromBlob(selected, selected.name);
    }
  };

  const handleSamplePdf = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const pdfDoc = await PDFDocument.create();
      
      // Page 1: Welcome
      const page1 = pdfDoc.addPage([595.28, 841.89]); // A4
      page1.drawText('nTools PDF Reader & Document Hub', {
        x: 50,
        y: 780,
        size: 22,
      });
      page1.drawText('Sample Document for Offline Viewing', {
        x: 50,
        y: 750,
        size: 13,
      });
      page1.drawText(
        'Features included in this PDF Reader:\n' +
        '- Zero-cloud 100% offline local viewing\n' +
        '- Zoom in, out, and reset fit\n' +
        '- 90-degree multi-axis rotation\n' +
        '- Jump directly to any page number\n' +
        '- Eye-comfort Night Mode high-contrast invert\n' +
        '- Seamless 1-click handoff into the PDF Annotation Editor\n' +
        '- Export, print, and share with native mobile support',
        {
          x: 50,
          y: 690,
          size: 11,
          lineHeight: 18,
        }
      );

      // Page 2: Specs & Notes
      const page2 = pdfDoc.addPage([595.28, 841.89]);
      page2.drawText('Page 2: Security & Privacy Guarantee', {
        x: 50,
        y: 780,
        size: 18,
      });
      page2.drawText(
        'All PDF documents opened in nTools stay entirely on your device.\n' +
        'No telemetry, no external API calls, and no server upload.\n\n' +
        'Created on: ' + new Date().toLocaleString(),
        {
          x: 50,
          y: 730,
          size: 11,
          lineHeight: 18,
        }
      );

      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      await loadFromBlob(blob, 'nTools_Sample_Document.pdf');
    } catch (err: any) {
      console.error('Failed to create sample PDF:', err);
      setError('Failed to generate sample PDF.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(pageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum);
      // If using standard PDF viewer URL params, page can be anchored
      if (pdfBlobUrl && iframeRef.current) {
        iframeRef.current.src = `${pdfBlobUrl}#page=${pageNum}&zoom=${zoom}`;
      }
    } else {
      setPageInput(currentPage.toString());
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      const prev = currentPage - 1;
      setCurrentPage(prev);
      setPageInput(prev.toString());
      if (pdfBlobUrl && iframeRef.current) {
        iframeRef.current.src = `${pdfBlobUrl}#page=${prev}&zoom=${zoom}`;
      }
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      const next = currentPage + 1;
      setCurrentPage(next);
      setPageInput(next.toString());
      if (pdfBlobUrl && iframeRef.current) {
        iframeRef.current.src = `${pdfBlobUrl}#page=${next}&zoom=${zoom}`;
      }
    }
  };

  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 25, 250));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 25, 50));
  };

  const handleDownload = () => {
    if (!pdfBytes) return;
    const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    saveAndDownloadFile(blob, fileName || 'document.pdf');
  };

  const handlePrint = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.print();
    } else if (pdfBlobUrl) {
      const win = window.open(pdfBlobUrl, '_blank');
      win?.focus();
      win?.print();
    }
  };

  const handleShare = async () => {
    if (!pdfBytes) return;
    try {
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const shareFile = new File([blob], fileName || 'document.pdf', { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [shareFile] })) {
        await navigator.share({
          title: fileName || 'PDF Document',
          files: [shareFile]
        });
      } else {
        handleDownload();
      }
    } catch {
      handleDownload();
    }
  };

  const handleOpenInEditor = () => {
    if (!pdfBytes || !onEditInEditor) return;
    const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    onEditInEditor({ blob, fileName: fileName || 'document.pdf' });
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/95 text-white">
      {/* Top Action & Toolbar Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Open PDF</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          {!pdfBlobUrl && (
            <button
              onClick={handleSamplePdf}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors"
            >
              Load Sample PDF
            </button>
          )}

          {fileName && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800/80 rounded-md border border-slate-700 max-w-[200px] sm:max-w-xs truncate">
              <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="text-xs text-slate-200 truncate">{fileName}</span>
            </div>
          )}
        </div>

        {pdfBlobUrl && (
          <div className="flex items-center gap-1.5">
            {/* Page Jump Controls */}
            {totalPages > 0 && (
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs mr-1">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage <= 1}
                  className="p-1 hover:bg-slate-700 rounded text-slate-300 disabled:opacity-30"
                  title="Previous Page"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <form onSubmit={handleJumpPage} className="flex items-center mx-1">
                  <input
                    type="text"
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    className="w-8 text-center bg-slate-900 border border-slate-700 rounded text-xs py-0.5 text-white"
                  />
                  <span className="text-slate-400 text-xs ml-1">/ {totalPages}</span>
                </form>
                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                  className="p-1 hover:bg-slate-700 rounded text-slate-300 disabled:opacity-30"
                  title="Next Page"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Zoom Controls */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs">
              <button
                onClick={handleZoomOut}
                className="p-1 hover:bg-slate-700 rounded text-slate-300"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 text-[11px] text-slate-400 w-10 text-center">{zoom}%</span>
              <button
                onClick={handleZoomIn}
                className="p-1 hover:bg-slate-700 rounded text-slate-300"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Rotate */}
            <button
              onClick={handleRotate}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 border border-slate-700 text-xs"
              title="Rotate 90°"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            {/* Night / Invert mode */}
            <button
              onClick={() => setNightMode(!nightMode)}
              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                nightMode 
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' 
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
              title={nightMode ? "Normal Colors" : "Eye Comfort Night Mode"}
            >
              {nightMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {/* Edit in PDF Editor button */}
            {onEditInEditor && (
              <button
                onClick={handleOpenInEditor}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600/90 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium transition-colors"
                title="Annotate & Edit in PDF Editor"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Annotate</span>
              </button>
            )}

            {/* Download */}
            <button
              onClick={handleDownload}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 border border-slate-700 text-xs"
              title="Download PDF"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            {/* Print */}
            <button
              onClick={handlePrint}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 border border-slate-700 text-xs hidden md:block"
              title="Print"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            {/* Share */}
            <button
              onClick={handleShare}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 border border-slate-700 text-xs"
              title="Share"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto bg-slate-950 relative flex items-center justify-center p-2">
        {isLoading && (
          <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-400 mb-2" />
            <p className="text-sm">Rendering PDF document locally...</p>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-sm max-w-md text-center">
            {error}
          </div>
        )}

        {!isLoading && !error && !pdfBlobUrl && (
          <div className="flex flex-col items-center justify-center p-8 text-center max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 shadow-inner">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-white mb-1">Fast, Offline PDF Reader</h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Open and view PDF documents securely with instant offline rendering, zoom, rotation, night-reading mode, and direct handoff to the PDF editor.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition-colors shadow-lg shadow-indigo-600/20"
              >
                <Upload className="w-4 h-4" />
                Select PDF File
              </button>
              <button
                onClick={handleSamplePdf}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-slate-700"
              >
                View Sample PDF
              </button>
            </div>
          </div>
        )}

        {!isLoading && !error && pdfBlobUrl && (
          Capacitor.isNativePlatform() ? (
            <div className="flex flex-col items-center justify-center p-6 text-center max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white truncate max-w-xs">{fileName}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {totalPages} {totalPages === 1 ? 'Page' : 'Pages'} &bull; Ready to view or annotate
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center w-full pt-2">
                <button
                  onClick={handleShare}
                  className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-lg"
                >
                  <Eye className="w-4 h-4" />
                  Open in System Viewer
                </button>
                {onEditInEditor && (
                  <button
                    onClick={handleOpenInEditor}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                    Annotate / Edit
                  </button>
                )}
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Save Copy
                </button>
              </div>
            </div>
          ) : (
            <div 
              className="w-full h-full flex items-center justify-center transition-all duration-200"
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
                filter: nightMode ? 'invert(0.9) hue-rotate(180deg)' : 'none'
              }}
            >
              <iframe
                ref={iframeRef}
                src={`${pdfBlobUrl}#page=${currentPage}&toolbar=0&navpanes=0`}
                title="PDF Reader"
                className="w-full h-full rounded-lg border border-slate-800 bg-white shadow-2xl"
                style={{ minHeight: '600px' }}
              />
            </div>
          )
        )}
      </div>

      {/* Footer Status Bar */}
      <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span>Local Offline Sandbox</span>
        </div>
        {totalPages > 0 && (
          <span>Page {currentPage} of {totalPages} &bull; {zoom}% zoom</span>
        )}
      </div>
    </div>
  );
};
