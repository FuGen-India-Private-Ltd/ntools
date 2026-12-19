import React, { useState, useMemo, useRef, useCallback } from 'react';
import { AppModule } from './FloatingDock';
import {
  FileCode,
  FolderArchive,
  StickyNote,
  Clock,
  Calculator,
  Calendar,
  Layers,
  Settings,
  Search,
  ArrowUpRight,
  ListTodo,
  Mic,
  ChevronRight,
  ChevronLeft,
  GripVertical,
  RotateCcw,
  Check,
} from 'lucide-react';

interface DashboardHomeProps {
  onNavigate: (module: AppModule) => void;
  lang: 'en' | 'kn';
  onOpenTutorial?: () => void;
}

interface ToolCard {
  id: AppModule;
  titleEn: string;
  titleKn: string;
  subtitleEn: string;
  subtitleKn: string;
  keywords: string[];
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  borderColor: string;
  glowColor: string;
}

const TOOLS_LIST: ToolCard[] = [
  {
    id: 'files',
    titleEn: 'PDF & Documents Hub',
    titleKn: 'PDF & ದಾಖಲೆಗಳು',
    subtitleEn: 'Merge, Compress, Split, Docx, Pptx & Photos to PDF',
    subtitleKn: 'ವಿಲೀನಗೊಳಿಸಿ, ಸಂಕುಚಿತಗೊಳಿಸಿ, ವಿಭಜಿಸಿ',
    keywords: ['merge', 'combine', 'compress', 'split', 'extract', 'pdf', 'docx', 'pptx', 'word', 'powerpoint', 'excel', 'photos', 'scanner', 'ilovepdf', 'smallpdf'],
    icon: FolderArchive,
    iconBg: 'bg-rose-500/15 dark:bg-rose-500/20',
    iconColor: 'text-rose-500',
    borderColor: 'hover:border-rose-500/50',
    glowColor: 'group-hover:shadow-rose-500/20',
  },
  {
    id: 'calc',
    titleEn: 'Smart Calculator & Finance',
    titleKn: 'ಕ್ಯಾಲ್ಕುಲೇಟರ್ & ಹಣಕಾಸು',
    subtitleEn: 'Scientific, 9-Unit Converter, GST, Loan EMI & Age',
    subtitleKn: 'ವೈಜ್ಞಾನಿಕ, ಜಿಎಸ್‌ಟಿ, ಇಎಂಐ & ವಯಸ್ಸು',
    keywords: ['calculator', 'scientific', 'units', 'gst', 'emi', 'loan', 'age', 'discount', 'tip', 'bmi', 'currency', 'tax'],
    icon: Calculator,
    iconBg: 'bg-emerald-500/15 dark:bg-emerald-500/20',
    iconColor: 'text-emerald-500',
    borderColor: 'hover:border-emerald-500/50',
    glowColor: 'group-hover:shadow-emerald-500/20',
  },
  {
    id: 'clock',
    titleEn: 'Clock, Alarms & Wakeup',
    titleKn: 'ಗಡಿಯಾರ & ಅಲಾರಾಂ',
    subtitleEn: 'Math Missions, Multi-Timers, Stopwatch & Sleep',
    subtitleKn: 'ಮಿಷನ್‌ಗಳು, ಟೈಮರ್‌ಗಳು, ಸ್ಟಾಪ್‌ವಾಚ್',
    keywords: ['alarm', 'clock', 'wakeup', 'math mission', 'shake', 'timer', 'stopwatch', 'world clock', 'sleep cycle', 'alarmy'],
    icon: Clock,
    iconBg: 'bg-amber-500/15 dark:bg-amber-500/20',
    iconColor: 'text-amber-500',
    borderColor: 'hover:border-amber-500/50',
    glowColor: 'group-hover:shadow-amber-500/20',
  },
  {
    id: 'calendar',
    titleEn: 'Calendar & Agenda Planner',
    titleKn: 'ಕ್ಯಾಲೆಂಡರ್ & ಪ್ಲಾನರ್',
    subtitleEn: 'Month & Agenda, Karnataka Holidays, Birthdays & Tasks',
    subtitleKn: 'ರಜಾದಿನಗಳು, ಜನ್ಮದಿನಗಳು & ಕಾರ್ಯಗಳು',
    keywords: ['calendar', 'agenda', 'holidays', 'karnataka', 'panchang', 'birthday', 'anniversary', 'events', 'schedule'],
    icon: Calendar,
    iconBg: 'bg-sky-500/15 dark:bg-sky-500/20',
    iconColor: 'text-sky-500',
    borderColor: 'hover:border-sky-500/50',
    glowColor: 'group-hover:shadow-sky-500/20',
  },
  {
    id: 'tasks',
    titleEn: 'Task Planner & Todo',
    titleKn: 'ಕಾರ್ಯ ಯೋಜನೆ',
    subtitleEn: 'Priority Matrix, Reminders & Checklists',
    subtitleKn: 'ಕಾರ್ಯಗಳು, ಜ್ಞಾಪನೆಗಳು & ಪಟ್ಟಿ',
    keywords: ['tasks', 'todo', 'planner', 'reminders', 'priority', 'checklist', 'goals'],
    icon: ListTodo,
    iconBg: 'bg-teal-500/15 dark:bg-teal-500/20',
    iconColor: 'text-teal-500',
    borderColor: 'hover:border-teal-500/50',
    glowColor: 'group-hover:shadow-teal-500/20',
  },
  {
    id: 'notes',
    titleEn: 'Notes & Markdown Studio',
    titleKn: 'ಟಿಪ್ಪಣಿಗಳು',
    subtitleEn: 'Rich formatting, Voice Memos & PDF Export',
    subtitleKn: 'ಟಿಪ್ಪಣಿಗಳು & ಪಿಡಿಎಫ್ ರಫ್ತು',
    keywords: ['notes', 'memo', 'markdown', 'rich text', 'voice memo', 'export pdf'],
    icon: StickyNote,
    iconBg: 'bg-purple-500/15 dark:bg-purple-500/20',
    iconColor: 'text-purple-500',
    borderColor: 'hover:border-purple-500/50',
    glowColor: 'group-hover:shadow-purple-500/20',
  },
  {
    id: 'widgets',
    titleEn: 'Android Widget Studio',
    titleKn: 'ವಿಜೆಟ್ ಸ್ಟುಡಿಯೋ',
    subtitleEn: 'Home Screen Live Sync & Custom Styles',
    subtitleKn: 'ಹೋಮ್ ಸ್ಕ್ರೀನ್ ಲೈವ್ ಸಿಂಕ್',
    keywords: ['widgets', 'android', 'clock widget', 'calendar widget', 'home screen'],
    icon: Layers,
    iconBg: 'bg-pink-500/15 dark:bg-pink-500/20',
    iconColor: 'text-pink-500',
    borderColor: 'hover:border-pink-500/50',
    glowColor: 'group-hover:shadow-pink-500/20',
  },
  {
    id: 'recorder',
    titleEn: 'Voice & Audio Recorder',
    titleKn: 'ಧ್ವನಿ ರೆಕಾರ್ಡರ್',
    subtitleEn: 'High-Fidelity Audio, Timers & WAV/M4A Export',
    subtitleKn: 'ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ & ರಫ್ತು',
    keywords: ['recorder', 'voice', 'audio', 'mic', 'recording', 'sound'],
    icon: Mic,
    iconBg: 'bg-rose-500/15 dark:bg-rose-500/20',
    iconColor: 'text-rose-500',
    borderColor: 'hover:border-rose-500/50',
    glowColor: 'group-hover:shadow-rose-500/20',
  },
  {
    id: 'settings',
    titleEn: 'Settings & Privacy Hub',
    titleKn: 'ಸೆಟ್ಟಿಂಗ್ಸ್ & ಗೌಪ್ಯತೆ',
    subtitleEn: '100% Offline Mode, Storage Management & Themes',
    subtitleKn: 'ಆಫ್‌ಲೈನ್ & ಡೇಟಾ ನಿರ್ವಹಣೆ',
    keywords: ['settings', 'privacy', 'theme', 'dark mode', 'offline', 'storage'],
    icon: Settings,
    iconBg: 'bg-slate-500/15 dark:bg-slate-400/20',
    iconColor: 'text-slate-500 dark:text-slate-300',
    borderColor: 'hover:border-slate-500/50',
    glowColor: 'group-hover:shadow-slate-500/20',
  },
  {
    id: 'converter',
    titleEn: 'Kannada Sanka & ASCII',
    titleKn: 'ಕನ್ನಡ ಸಂಕ & ಅಸ್ಕಿ',
    subtitleEn: 'Nudi, Baraha, Shree-Lipi ⇄ Unicode with Font Selection',
    subtitleKn: 'ನುಡಿ, ಬರಹ, ಶ್ರೀ-ಲಿಪಿ ಯೂನಿಕೋಡ್ ಪರಿವರ್ತಕ',
    keywords: ['kannada', 'sanka', 'nudi', 'baraha', 'shree-lipi', 'shree', 'ascii', 'unicode', 'converter', 'kannada font'],
    icon: FileCode,
    iconBg: 'bg-indigo-500/15 dark:bg-indigo-500/20',
    iconColor: 'text-indigo-500',
    borderColor: 'hover:border-indigo-500/50',
    glowColor: 'group-hover:shadow-indigo-500/20',
  },
];

const STORAGE_KEY = 'ntools_home_tools_order';
const DEFAULT_TOOL_IDS: AppModule[] = TOOLS_LIST.map((t) => t.id);

function getInitialToolOrder(): AppModule[] {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const validIds = parsed.filter((id) =>
          DEFAULT_TOOL_IDS.includes(id as AppModule)
        ) as AppModule[];
        for (const defaultId of DEFAULT_TOOL_IDS) {
          if (!validIds.includes(defaultId)) {
            validIds.push(defaultId);
          }
        }
        return validIds;
      }
    }
  } catch (e) {
    console.warn('Failed to load home tools order:', e);
  }
  return [...DEFAULT_TOOL_IDS];
}

export const DashboardHome = React.memo(function DashboardHome({
  onNavigate,
  lang,
  onOpenTutorial,
}: DashboardHomeProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [toolOrder, setToolOrder] = useState<AppModule[]>(getInitialToolOrder);
  const [isReordering, setIsReordering] = useState(false);
  const [draggedId, setDraggedId] = useState<AppModule | null>(null);

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const isLongPressTriggeredRef = useRef(false);
  const touchDragTargetRef = useRef<AppModule | null>(null);

  // Sort tools according to custom toolOrder
  const orderedTools = useMemo(() => {
    const toolMap = new Map<AppModule, ToolCard>();
    for (const tool of TOOLS_LIST) {
      toolMap.set(tool.id, tool);
    }
    const result: ToolCard[] = [];
    for (const id of toolOrder) {
      const tool = toolMap.get(id);
      if (tool) {
        result.push(tool);
        toolMap.delete(id);
      }
    }
    for (const remaining of toolMap.values()) {
      result.push(remaining);
    }
    return result;
  }, [toolOrder]);

  const filteredTools = useMemo(() => {
    if (!searchQuery.trim()) return orderedTools;
    const q = searchQuery.toLowerCase();
    return orderedTools.filter((tool) => {
      return (
        tool.titleEn.toLowerCase().includes(q) ||
        tool.titleKn.includes(q) ||
        tool.subtitleEn.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [orderedTools, searchQuery]);

  const moveTool = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    setToolOrder((prev) => {
      if (toIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn('Failed to save tool order:', e);
      }
      return next;
    });
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(20); } catch {}
    }
  }, []);

  const resetToolOrder = useCallback(() => {
    setToolOrder([...DEFAULT_TOOL_IDS]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate([25, 25]); } catch {}
    }
  }, []);

  // Long press timer management for card interactions
  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    touchStartPosRef.current = null;
  }, []);

  const dragRafRef = useRef<number | null>(null);

  const handleReorderTouchStart = useCallback((toolId: AppModule) => {
    setDraggedId(toolId);
    touchDragTargetRef.current = toolId;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(20); } catch {}
    }
  }, []);

  const handleReorderTouchMove = useCallback((e: React.TouchEvent) => {
    const activeDragId = draggedId || touchDragTargetRef.current;
    if (!activeDragId) return;
    const touch = e.touches[0];
    if (!touch) return;
    const clientX = touch.clientX;
    const clientY = touch.clientY;

    if (dragRafRef.current) return;
    dragRafRef.current = requestAnimationFrame(() => {
      dragRafRef.current = null;
      const el = document.elementFromPoint(clientX, clientY);
      const cardEl = el?.closest('[data-tool-id]') as HTMLElement | null;
      if (!cardEl) return;

      const targetId = cardEl.getAttribute('data-tool-id') as AppModule | null;
      if (targetId && targetId !== touchDragTargetRef.current) {
        touchDragTargetRef.current = targetId;
        setToolOrder((prev) => {
          const fromIdx = prev.indexOf(activeDragId);
          const toIdx = prev.indexOf(targetId);
          if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
            const next = [...prev];
            const [moved] = next.splice(fromIdx, 1);
            next.splice(toIdx, 0, moved);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } catch {}
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              try { navigator.vibrate(20); } catch {}
            }
            return next;
          }
          return prev;
        });
      }
    });
  }, [draggedId]);

  const handleReorderTouchEnd = useCallback(() => {
    if (dragRafRef.current) {
      cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
    }
    setDraggedId(null);
    touchDragTargetRef.current = null;
  }, []);

  const handleTouchStart = useCallback((toolId: AppModule, e: React.TouchEvent) => {
    if (isReordering) {
      handleReorderTouchStart(toolId);
      return;
    }
    const touch = e.touches[0];
    if (touch) {
      touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    }
    isLongPressTriggeredRef.current = false;
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);

    longPressTimerRef.current = setTimeout(() => {
      isLongPressTriggeredRef.current = true;
      setIsReordering(true);
      setDraggedId(toolId);
      touchDragTargetRef.current = toolId;
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([40, 25, 40]); } catch {}
      }
    }, 400);
  }, [isReordering, handleReorderTouchStart]);

  const handleTouchMove = useCallback((toolId: AppModule, e: React.TouchEvent) => {
    if (isReordering || isLongPressTriggeredRef.current) {
      handleReorderTouchMove(e);
      return;
    }
    if (!touchStartPosRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
    const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
    if (dx > 8 || dy > 8) {
      clearLongPress();
    }
  }, [isReordering, clearLongPress, handleReorderTouchMove]);

  const handleTouchEnd = useCallback(() => {
    clearLongPress();
    handleReorderTouchEnd();
  }, [clearLongPress, handleReorderTouchEnd]);

  const handleMouseDown = useCallback((toolId: AppModule, e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if (isReordering) {
      setDraggedId(toolId);
      touchDragTargetRef.current = toolId;
      return;
    }
    touchStartPosRef.current = { x: e.clientX, y: e.clientY };
    isLongPressTriggeredRef.current = false;

    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      isLongPressTriggeredRef.current = true;
      setIsReordering(true);
      setDraggedId(toolId);
      touchDragTargetRef.current = toolId;
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(35); } catch {}
      }
    }, 400);
  }, [isReordering]);

  const handleMouseMove = useCallback((toolId: AppModule, e: React.MouseEvent) => {
    if (isReordering && (draggedId || touchDragTargetRef.current)) {
      const activeDragId = draggedId || touchDragTargetRef.current;
      if (!activeDragId) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cardEl = el?.closest('[data-tool-id]') as HTMLElement | null;
      if (cardEl) {
        const targetId = cardEl.getAttribute('data-tool-id') as AppModule | null;
        if (targetId && targetId !== activeDragId) {
          const fromIdx = toolOrder.indexOf(activeDragId);
          const toIdx = toolOrder.indexOf(targetId);
          if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
            moveTool(fromIdx, toIdx);
            touchDragTargetRef.current = targetId;
          }
        }
      }
      return;
    }
    if (!touchStartPosRef.current) return;
    const dx = Math.abs(e.clientX - touchStartPosRef.current.x);
    const dy = Math.abs(e.clientY - touchStartPosRef.current.y);
    if (dx > 8 || dy > 8) {
      clearLongPress();
    }
  }, [isReordering, draggedId, toolOrder, moveTool, clearLongPress]);

  const handleMouseUp = useCallback(() => {
    clearLongPress();
    handleReorderTouchEnd();
  }, [clearLongPress, handleReorderTouchEnd]);

  const handleCardClick = useCallback((toolId: AppModule) => {
    if (isLongPressTriggeredRef.current) {
      isLongPressTriggeredRef.current = false;
      return;
    }
    if (isReordering) return;
    onNavigate(toolId);
  }, [isReordering, onNavigate]);

  // HTML5 Drag and Drop handlers
  const handleDragStart = useCallback((toolId: AppModule, e: React.DragEvent) => {
    if (!isReordering) return;
    setDraggedId(toolId);
    e.dataTransfer.setData('text/plain', toolId);
    e.dataTransfer.effectAllowed = 'move';
  }, [isReordering]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (!isReordering) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, [isReordering]);

  const handleDrop = useCallback((targetId: AppModule, e: React.DragEvent) => {
    if (!isReordering) return;
    e.preventDefault();
    const sourceId = draggedId || (e.dataTransfer.getData('text/plain') as AppModule);
    if (sourceId && sourceId !== targetId) {
      const fromIdx = toolOrder.indexOf(sourceId);
      const toIdx = toolOrder.indexOf(targetId);
      if (fromIdx !== -1 && toIdx !== -1) {
        moveTool(fromIdx, toIdx);
      }
    }
    setDraggedId(null);
  }, [isReordering, draggedId, toolOrder, moveTool]);

  const handleDragEnd = useCallback(() => {
    setDraggedId(null);
  }, []);

  return (
    <div className="space-y-2 sm:space-y-2.5 pb-24 max-w-6xl mx-auto">
      {/* Real-time Search / Filter Bar with Prominent Magnifying Glass Icon */}
      <div className="relative flex items-center">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 flex items-center pointer-events-none text-slate-400 dark:text-slate-400">
          <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 stroke-[2.5]" />
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            lang === 'kn'
              ? 'ಸಾಧನಗಳನ್ನು ಹುಡುಕಿ (ಉದಾ: Sanka, PDF, Tasks, Notes)...'
              : 'Search tools (e.g. Sanka, PDF, Tasks, Notes)...'
          }
          className="w-full pl-10 pr-12 py-2 sm:py-2.5 rounded-xl liquid-glass-input liquid-specular text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20 shadow-sm transition-all duration-200"
        />

        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-semibold px-1 py-0.5"
          >
            Clear
          </button>
        )}
      </div>

      {/* Reordering Mode Active Bar OR All Tools Header Bar */}
      {isReordering ? (
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-primary-500/15 to-purple-500/20 border border-amber-500/40 backdrop-blur-md shadow-md animate-fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500/25 text-amber-500 flex items-center justify-center shrink-0 border border-amber-500/30">
              <GripVertical className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 truncate">
                <span>{lang === 'kn' ? 'ಸಾಧನಗಳನ್ನು ಮರುಹೊಂದಿಸಿ' : 'Arrange Home Tools'}</span>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400">
                  {lang === 'kn' ? 'ಸಕ್ರಿಯ' : 'Active'}
                </span>
              </div>
              <p className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                {lang === 'kn' ? 'ಕಾರ್ಡ್‌ಗಳನ್ನು ಎಳೆಯಿರಿ ಅಥವಾ ಬಾಣಗಳನ್ನು ಬಳಸಿ' : 'Drag cards or tap arrows to reorder'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={resetToolOrder}
              className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-1 transition-colors"
              title="Reset to default order"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">{lang === 'kn' ? 'ಮರುಹೊಂದಿಸಿ' : 'Reset'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsReordering(false)}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1 shadow-sm transition-all active:scale-95"
            >
              <Check className="w-3 h-3 stroke-[2.8]" />
              <span>{lang === 'kn' ? 'ಆಯ್ತು' : 'Done'}</span>
            </button>
          </div>
        </div>
      ) : !searchQuery && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {lang === 'kn' ? 'ಸಾಧನಗಳು' : 'All Tools'}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsReordering(true);
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                try { navigator.vibrate(30); } catch {}
              }
            }}
            className="text-[11px] font-semibold text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 flex items-center gap-1 transition-colors py-0.5 px-2 rounded-lg hover:bg-amber-500/10 active:scale-95"
            title="Press and hold any tool card to rearrange"
          >
            <GripVertical className="w-3 h-3" />
            <span>{lang === 'kn' ? 'ಮರುಹೊಂದಿಸಿ' : 'Reorder'}</span>
          </button>
        </div>
      )}

      {/* Compact Bento Grid: All Tools Visible on Home Screen */}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
        {filteredTools.map((tool) => {
          const Icon = tool.icon;
          const title = lang === 'kn' ? tool.titleKn : tool.titleEn;
          const currentIndex = toolOrder.indexOf(tool.id);
          const isCurrentlyDragged = draggedId === tool.id;

          return (
            <div
              key={tool.id}
              data-tool-id={tool.id}
              draggable={isReordering}
              onDragStart={(e) => handleDragStart(tool.id, e)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(tool.id, e)}
              onDragEnd={handleDragEnd}
              onTouchStart={(e) => handleTouchStart(tool.id, e)}
              onTouchMove={(e) => handleTouchMove(tool.id, e)}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onMouseDown={(e) => handleMouseDown(tool.id, e)}
              onMouseMove={(e) => handleMouseMove(tool.id, e)}
              onMouseUp={handleMouseUp}
              onClick={() => handleCardClick(tool.id)}
              style={{ touchAction: isReordering ? 'none' : 'pan-y' }}
              className={`group select-none rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 liquid-glass-card liquid-specular transition-transform duration-150 transform-gpu flex flex-col justify-between min-h-[82px] sm:min-h-[104px] relative gap-1.5 sm:gap-2 ${
                isReordering
                  ? isCurrentlyDragged
                    ? 'scale-105 shadow-2xl ring-2 ring-amber-400 bg-amber-500/10 z-20 cursor-grabbing'
                    : 'cursor-grab border-amber-500/40 bg-amber-500/[0.04] ring-1 ring-amber-500/30 shadow-md hover:scale-[1.02]'
                  : `cursor-pointer ${tool.borderColor} shadow-sm sm:hover:shadow-lg ${tool.glowColor} sm:hover:-translate-y-0.5 active:scale-[0.97]`
              }`}
            >
              {/* Top Row: Tool Icon + Reorder Controls or Arrow */}
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl ${tool.iconBg} ${tool.iconColor} flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-100`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
                </div>

                {isReordering ? (
                  <div
                    className="flex items-center gap-0.5 bg-black/10 dark:bg-white/10 p-0.5 rounded-lg border border-white/10 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={currentIndex <= 0}
                      onClick={() => moveTool(currentIndex, currentIndex - 1)}
                      className="w-5 h-5 rounded flex items-center justify-center text-slate-500 hover:text-amber-500 disabled:opacity-20 disabled:hover:text-slate-500 transition-colors"
                      title="Move left"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>

                    <div
                      className="touch-none px-1 cursor-grab active:cursor-grabbing text-amber-500"
                      onTouchStart={() => handleReorderTouchStart(tool.id)}
                      onTouchMove={handleReorderTouchMove}
                      onTouchEnd={handleReorderTouchEnd}
                      title="Hold and drag to reorder"
                    >
                      <GripVertical className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>

                    <button
                      type="button"
                      disabled={currentIndex >= toolOrder.length - 1}
                      onClick={() => moveTool(currentIndex, currentIndex + 1)}
                      className="w-5 h-5 rounded flex items-center justify-center text-slate-500 hover:text-amber-500 disabled:opacity-20 disabled:hover:text-slate-500 transition-colors"
                      title="Move right"
                    >
                      <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  </div>
                ) : (
                  <ArrowUpRight className="w-4 h-4 text-slate-400/50 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0 transition-transform duration-100" />
                )}
              </div>

              {/* Bottom: Tool Title & Position */}
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="text-[11.5px] sm:text-sm font-black text-slate-900 dark:text-slate-100 leading-tight group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2">
                    {title}
                  </h3>
                  {isReordering && (
                    <span className="text-[9px] font-mono font-bold text-amber-500/80 px-1.5 py-0.5 rounded bg-amber-500/10 shrink-0">
                      #{currentIndex + 1}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTools.length === 0 && (
        <div className="p-8 text-center text-xs text-slate-400 liquid-glass rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
          No tools found matching "{searchQuery}".
        </div>
      )}
    </div>
  );
});
