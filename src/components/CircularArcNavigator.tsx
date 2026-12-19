import React, { useRef, useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FileCode,
  FolderArchive,
  ListTodo,
  Clock,
  StickyNote,
  Calculator,
  Calendar,
  Layers,
  Settings,
  Mic,
} from 'lucide-react';

export type AppModule =
  | 'dashboard'
  | 'converter'
  | 'files'
  | 'tasks'
  | 'clock'
  | 'notes'
  | 'calc'
  | 'calendar'
  | 'widgets'
  | 'recorder'
  | 'settings';

export interface ArcItem {
  id: AppModule;
  labelEn: string;
  labelKn: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  accentGrad: string;
  glowColor: string;
  glowHex: string;
}

export const ARC_ITEMS: ArcItem[] = [
  {
    id: 'dashboard',
    labelEn: 'Home',
    labelKn: 'ಮುಖಪುಟ',
    icon: LayoutDashboard,
    color: 'text-cyan-500',
    accentGrad: 'from-cyan-500 via-blue-600 to-indigo-600',
    glowColor: 'rgba(6, 182, 212, 0.45)',
    glowHex: '#06b6d4',
  },
  {
    id: 'files',
    labelEn: 'Files',
    labelKn: 'ಫೈಲ್‌ಗಳು',
    icon: FolderArchive,
    color: 'text-rose-500',
    accentGrad: 'from-rose-500 via-pink-600 to-rose-700',
    glowColor: 'rgba(244, 63, 94, 0.45)',
    glowHex: '#f43f5e',
  },
  {
    id: 'tasks',
    labelEn: 'Tasks',
    labelKn: 'ಕಾರ್ಯಗಳು',
    icon: ListTodo,
    color: 'text-teal-500',
    accentGrad: 'from-teal-500 via-emerald-600 to-teal-700',
    glowColor: 'rgba(20, 184, 166, 0.45)',
    glowHex: '#14b8a6',
  },
  {
    id: 'clock',
    labelEn: 'Clock',
    labelKn: 'ಗಡಿಯಾರ',
    icon: Clock,
    color: 'text-amber-500',
    accentGrad: 'from-amber-500 via-orange-600 to-amber-700',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    glowHex: '#f59e0b',
  },
  {
    id: 'notes',
    labelEn: 'Notes',
    labelKn: 'ಟಿಪ್ಪಣಿ',
    icon: StickyNote,
    color: 'text-purple-500',
    accentGrad: 'from-purple-500 via-violet-600 to-purple-700',
    glowColor: 'rgba(168, 85, 247, 0.45)',
    glowHex: '#a855f7',
  },
  {
    id: 'calc',
    labelEn: 'Calc',
    labelKn: 'ಕ್ಯಾಲ್ಕ್',
    icon: Calculator,
    color: 'text-emerald-500',
    accentGrad: 'from-emerald-500 via-teal-600 to-emerald-700',
    glowColor: 'rgba(160, 185, 129, 0.45)',
    glowHex: '#10b981',
  },
  {
    id: 'calendar',
    labelEn: 'Calendar',
    labelKn: 'ಕ್ಯಾಲೆಂಡರ್',
    icon: Calendar,
    color: 'text-sky-500',
    accentGrad: 'from-sky-500 via-blue-600 to-cyan-600',
    glowColor: 'rgba(14, 165, 233, 0.45)',
    glowHex: '#0ea5e9',
  },
  {
    id: 'widgets',
    labelEn: 'Widgets',
    labelKn: 'ವಿಜೆಟ್',
    icon: Layers,
    color: 'text-pink-500',
    accentGrad: 'from-pink-500 via-rose-600 to-fuchsia-600',
    glowColor: 'rgba(236, 72, 153, 0.45)',
    glowHex: '#ec4899',
  },
  {
    id: 'recorder',
    labelEn: 'Recorder',
    labelKn: 'ಧ್ವನಿ',
    icon: Mic,
    color: 'text-rose-500',
    accentGrad: 'from-rose-600 via-red-600 to-rose-700',
    glowColor: 'rgba(225, 29, 72, 0.45)',
    glowHex: '#e11d48',
  },
  {
    id: 'settings',
    labelEn: 'Settings',
    labelKn: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
    icon: Settings,
    color: 'text-slate-400',
    accentGrad: 'from-slate-600 via-slate-700 to-slate-800',
    glowColor: 'rgba(148, 163, 184, 0.45)',
    glowHex: '#94a3b8',
  },
  {
    id: 'converter',
    labelEn: 'Sanka',
    labelKn: 'ಸಂಕ',
    icon: FileCode,
    color: 'text-blue-500',
    accentGrad: 'from-blue-500 via-indigo-600 to-violet-600',
    glowColor: 'rgba(59, 130, 246, 0.45)',
    glowHex: '#3b82f6',
  },
];

interface CircularArcNavigatorProps {
  activeModule: AppModule;
  onSelectModule: (module: AppModule) => void;
  lang: 'en' | 'kn';
}

const ITEM_WIDTH = 50;

export const CircularArcNavigator = React.memo(function CircularArcNavigator({
  activeModule,
  onSelectModule,
  lang,
}: CircularArcNavigatorProps) {
  const numItems = ARC_ITEMS.length;
  const [localActiveModule, setLocalActiveModule] = useState<AppModule>(activeModule);

  useEffect(() => {
    setLocalActiveModule(activeModule);
  }, [activeModule]);

  const activeIdx = ARC_ITEMS.findIndex((item) => item.id === localActiveModule);
  const activeItem = ARC_ITEMS[activeIdx] || ARC_ITEMS[0];
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;

  // Drag state
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const isDraggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const startXRef = useRef<number>(0);
  const lastClientXRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const velocityXRef = useRef<number>(0);
  const lastWheelTimeRef = useRef<number>(0);

  const rafRef = useRef<number | null>(null);

  // Instant zero-jump keyboard avoidance
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const maxRecordedHeightRef = useRef<number>(
    typeof window !== 'undefined'
      ? Math.max(window.innerHeight, window.visualViewport?.height || 0)
      : 800
  );

  // Reset keyboard state whenever active module changes
  useEffect(() => {
    document.body.classList.remove('keyboard-open');
    setIsKeyboardOpen(false);
  }, [activeModule]);

  useEffect(() => {
    const isInputElementFocused = () => {
      const active = document.activeElement as HTMLElement | null;
      return !!(
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.isContentEditable ||
          active.getAttribute('contenteditable') === 'true')
      );
    };

    const updateKeyboardStatus = () => {
      const vv = window.visualViewport;
      const currentH = vv ? vv.height : window.innerHeight;
      if (currentH > maxRecordedHeightRef.current) {
        maxRecordedHeightRef.current = currentH;
      }
      const isFocused = isInputElementFocused();
      const heightDeficit = maxRecordedHeightRef.current - currentH;

      // If an input/textarea is currently focused, or height is reduced by > 140px, the soft keyboard is OPEN!
      const shouldHide = isFocused || heightDeficit > 140;

      if (shouldHide) {
        document.body.classList.add('keyboard-open');
        setIsKeyboardOpen(true);
      } else {
        document.body.classList.remove('keyboard-open');
        setIsKeyboardOpen(false);
      }
    };

    let focusOutTimer: any = null;

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.getAttribute('contenteditable') === 'true')
      ) {
        document.body.classList.add('keyboard-open');
        setIsKeyboardOpen(true);
      }
      setTimeout(updateKeyboardStatus, 50);
      setTimeout(updateKeyboardStatus, 180);
      setTimeout(updateKeyboardStatus, 350);
    };

    const handleFocusOut = () => {
      if (focusOutTimer) clearTimeout(focusOutTimer);
      focusOutTimer = setTimeout(() => {
        updateKeyboardStatus();
      }, 100);
    };

    const handleViewport = () => {
      updateKeyboardStatus();
    };

    const onNativeKbdShow = () => {
      document.body.classList.add('keyboard-open');
      setIsKeyboardOpen(true);
    };

    const onNativeKbdHide = () => {
      document.body.classList.remove('keyboard-open');
      setIsKeyboardOpen(false);
      const active = document.activeElement as HTMLElement | null;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
        active.blur();
      }
      setTimeout(updateKeyboardStatus, 60);
      setTimeout(updateKeyboardStatus, 200);
    };

    const onResetKeyboard = () => {
      document.body.classList.remove('keyboard-open');
      setIsKeyboardOpen(false);
    };

    window.addEventListener('focusin', handleFocusIn, true);
    window.addEventListener('focusout', handleFocusOut, true);
    window.addEventListener('resize', handleViewport);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewport);
    }
    window.addEventListener('native-keyboard-show', onNativeKbdShow);
    window.addEventListener('native-keyboard-hide', onNativeKbdHide);
    window.addEventListener('app-reset-keyboard', onResetKeyboard);

    return () => {
      if (focusOutTimer) clearTimeout(focusOutTimer);
      window.removeEventListener('focusin', handleFocusIn, true);
      window.removeEventListener('focusout', handleFocusOut, true);
      window.removeEventListener('resize', handleViewport);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleViewport);
      }
      window.removeEventListener('native-keyboard-show', onNativeKbdShow);
      window.removeEventListener('native-keyboard-hide', onNativeKbdHide);
      window.removeEventListener('app-reset-keyboard', onResetKeyboard);
    };
  }, []);

  const commitModuleChange = (modId: AppModule) => {
    setLocalActiveModule(modId);
    requestAnimationFrame(() => {
      onSelectModule(modId);
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    setIsDragging(true);
    startXRef.current = e.clientX;
    lastClientXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityXRef.current = 0;
    setDragOffsetPx(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    const dx = e.clientX - lastClientXRef.current;

    velocityXRef.current = dx / dt;
    lastClientXRef.current = e.clientX;
    lastTimeRef.current = now;

    const totalTravel = e.clientX - startXRef.current;
    if (Math.abs(totalTravel) > 6) {
      hasDraggedRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setDragOffsetPx(totalTravel);
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsDragging(false);

    const totalTravel = e.clientX - startXRef.current;
    const velocity = velocityXRef.current;

    let step = 0;
    if (Math.abs(velocity) > 0.25) {
      step = velocity < 0 ? 1 : -1;
    } else if (Math.abs(totalTravel) >= 18) {
      step =
        totalTravel < 0
          ? Math.round(Math.abs(totalTravel) / ITEM_WIDTH)
          : -Math.round(Math.abs(totalTravel) / ITEM_WIDTH);
      if (step === 0) step = totalTravel < 0 ? 1 : -1;
    }

    if (step !== 0) {
      const newIdx = (activeIdxRef.current + step + numItems * 100) % numItems;
      activeIdxRef.current = newIdx;
      commitModuleChange(ARC_ITEMS[newIdx].id);
      if (navigator.vibrate) navigator.vibrate(10);
    }
    setDragOffsetPx(0);
    setTimeout(() => {
      hasDraggedRef.current = false;
    }, 100);
  };

  return (
    <div
      className={`arc-navigator-bar fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 pb-[env(safe-area-inset-bottom,4px)] z-40 select-none touch-none flex flex-col items-center pointer-events-auto transition-all duration-200 ${
        isKeyboardOpen ? 'keyboard-hidden pointer-events-none' : 'opacity-100 translate-y-0'
      }`}
      style={{
        display: isKeyboardOpen ? 'none' : 'flex',
      }}
    >
      {/* Sleek Solid Jet Black Floating Navigation Island */}
      <div
        className="relative w-[304px] sm:w-[344px] h-[68px] sm:h-[72px] rounded-full bg-black/95 dark:bg-black/95 border border-white/20 dark:border-white/20 flex items-center justify-center cursor-grab active:cursor-grabbing overflow-hidden shadow-2xl transition-all duration-200 touch-none"
        style={{
          boxShadow:
            '0 18px 44px -6px rgba(0, 0, 0, 0.85), inset 0 1px 1px 0 rgba(255, 255, 255, 0.25)',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={(e) => {
          const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          if (Math.abs(delta) < 15) return;
          const now = performance.now();
          if (now - lastWheelTimeRef.current < 220) return;
          lastWheelTimeRef.current = now;
          const step = delta > 0 ? 1 : -1;
          const newIdx = (activeIdxRef.current + step + numItems * 100) % numItems;
          activeIdxRef.current = newIdx;
          commitModuleChange(ARC_ITEMS[newIdx].id);
          if (navigator.vibrate) navigator.vibrate(10);
        }}
      >
        {/* Subtle Specular Top Rim */}
        <div className="absolute top-0 left-8 right-8 h-[1.5px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none rounded-full z-30" />

        {/* Center tactile slide indicator groove */}
        <div className="absolute bottom-1.5 w-8 h-1 rounded-full bg-white/20 pointer-events-none z-10" />

        {/* Smooth Horizontal Carousel Track: Centered vertically and clustered in the middle */}
        {ARC_ITEMS.map((item, i) => {
          const Icon = item.icon;
          const label = lang === 'kn' ? item.labelKn : item.labelEn;

          let diff = i - activeIdx;
          if (diff > numItems / 2) diff -= numItems;
          if (diff < -numItems / 2) diff += numItems;

          const distPx = diff * ITEM_WIDTH + dragOffsetPx;
          const absDist = Math.abs(distPx);
          const maxVisibleDist = 136;
          const isVisible = absDist <= maxVisibleDist;

          // Smooth continuous cosine decay reaching zero at the edge
          const progress = Math.min(1, absDist / 130);
          const cosFactor = Math.cos((progress * Math.PI) / 2);
          const scale = 0.78 + 0.30 * cosFactor;
          const opacity = isVisible ? Math.pow(cosFactor, 1.3) : 0;
          const centerFactor = Math.max(0, 1 - absDist / 26);
          const isCenter = absDist < ITEM_WIDTH * 0.42;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (hasDraggedRef.current) return;
                commitModuleChange(item.id);
                if (navigator.vibrate) navigator.vibrate(10);
              }}
              style={{
                transform: `translate3d(${distPx}px, -50%, 0) scale(${scale})`,
                opacity,
                pointerEvents: isVisible && opacity > 0.15 ? 'auto' : 'none',
                zIndex: isCenter ? 20 : isVisible ? 10 : 0,
                willChange: 'transform, opacity',
                transition: isDragging
                  ? 'none'
                  : 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease-out',
              }}
              className="absolute top-1/2 flex flex-col items-center justify-center gap-1 select-none active:scale-95 cursor-pointer touch-manipulation"
              title={label}
            >
              <div
                className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center overflow-hidden border transition-colors duration-150"
                style={{
                  borderColor: isCenter ? 'rgba(255, 255, 255, 0.75)' : 'rgba(255, 255, 255, 0.15)',
                  boxShadow: isCenter
                    ? `0 6px 18px -2px ${item.glowHex}60, inset 0 1.5px 2px rgba(255, 255, 255, 0.6)`
                    : 'none',
                }}
              >
                {/* Idle background */}
                <div
                  className="absolute inset-0 bg-white/10"
                  style={{ opacity: 1 - centerFactor }}
                />

                {/* Active vibrant gradient */}
                <div
                  className={`absolute inset-0 bg-gradient-to-tr ${item.accentGrad}`}
                  style={{ opacity: centerFactor }}
                />

                {/* Icon */}
                <div
                  className="relative z-10 w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center transition-transform duration-100"
                  style={{
                    transform: `scale(${0.92 + 0.18 * centerFactor})`,
                  }}
                >
                  <Icon
                    className={`w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2] ${
                      centerFactor > 0.4 ? 'text-white' : 'text-slate-300 dark:text-slate-400'
                    }`}
                  />
                </div>
              </div>

              {/* Label: Comfortably spaced inside the dock, well clear of the bottom border */}
              <div
                className="h-3 flex items-center justify-center overflow-hidden"
                style={{
                  opacity: Math.max(0, 1 - absDist / 20),
                  pointerEvents: isCenter ? 'auto' : 'none',
                }}
              >
                <span className="text-[9.5px] font-black tracking-tight text-white drop-shadow-sm whitespace-nowrap">
                  {label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});
