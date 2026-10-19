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
  Compass,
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
  | 'compass'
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
    id: 'converter',
    labelEn: 'Sanka',
    labelKn: 'ಸಂಕ',
    icon: FileCode,
    color: 'text-blue-500',
    accentGrad: 'from-blue-500 via-indigo-600 to-violet-600',
    glowColor: 'rgba(59, 130, 246, 0.45)',
    glowHex: '#3b82f6',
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
    glowColor: 'rgba(16, 185, 129, 0.45)',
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
    id: 'compass',
    labelEn: 'Compass',
    labelKn: 'ದಿಕ್ಸೂಚಿ',
    icon: Compass,
    color: 'text-emerald-500',
    accentGrad: 'from-emerald-500 via-teal-600 to-cyan-600',
    glowColor: 'rgba(16, 185, 129, 0.45)',
    glowHex: '#10b981',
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
];

interface CircularArcNavigatorProps {
  activeModule: AppModule;
  onSelectModule: (module: AppModule) => void;
  lang: 'en' | 'kn';
}

// Spacing between icons and scrub sensitivity distance (calibrated for calm, buttery 120 FPS transitions)
const ITEM_WIDTH = 56;
const FIRST_SLIDE_THRESHOLD_PX = 32; // Distance to trigger initial tab transition on a single slide/swipe
const CONTINUOUS_STEP_PX = 60;        // Additional distance required per subsequent tab during held continuous sliding
const MIN_CONTINUOUS_STEP_INTERVAL_MS = 240; // Calm, buttery pacing between continuous tab changes ("smoothness, not fastness")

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
  const startXRef = useRef<number>(0);
  const lastClientXRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const velocityXRef = useRef<number>(0);

  // Gesture pacing: differentiates a single slide/flick from continuous held sliding
  const hasShiftedInitialTabRef = useRef(false);
  const totalStepsShiftedRef = useRef<number>(0);
  const lastStepTimeRef = useRef<number>(0);
  const continuousAccumulatorRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  // Instant zero-jump keyboard avoidance
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const maxRecordedHeightRef = useRef<number>(
    typeof window !== 'undefined'
      ? Math.max(window.innerHeight, window.visualViewport?.height || 0)
      : 800
  );

  useEffect(() => {
    // 0. Synchronous touchstart capture listener on inputs: fires BEFORE keyboard or layout begins
    const handleGlobalTouchStart = (e: TouchEvent) => {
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
    };

    // 1. Synchronous focusin listener: fires on the exact millisecond user taps an input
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
    };

    let focusOutTimer: any = null;
    const handleFocusOut = () => {
      if (focusOutTimer) clearTimeout(focusOutTimer);
      focusOutTimer = setTimeout(() => {
        const active = document.activeElement as HTMLElement | null;
        const isStillInput =
          active &&
          (active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.isContentEditable ||
            active.getAttribute('contenteditable') === 'true');
        if (!isStillInput) {
          const currentH = window.visualViewport?.height || window.innerHeight;
          // Only reveal navigator once viewport has actually expanded back to full size
          if (currentH >= maxRecordedHeightRef.current - 60) {
            document.body.classList.remove('keyboard-open');
            setIsKeyboardOpen(false);
          }
        }
      }, 100);
    };

    // 2. High-precision visualViewport resize listener (Android 11-15 Chrome engine)
    const handleViewport = () => {
      const currentH = window.visualViewport?.height || window.innerHeight;
      if (currentH > maxRecordedHeightRef.current) {
        maxRecordedHeightRef.current = currentH;
      }
      const diff = maxRecordedHeightRef.current - currentH;
      if (diff > 140) {
        // Keyboard is up
        document.body.classList.add('keyboard-open');
        setIsKeyboardOpen(true);
      } else if (diff < 60) {
        // Viewport restored to full screen: keyboard is closed
        const active = document.activeElement as HTMLElement | null;
        const isStillInput =
          active &&
          (active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.isContentEditable);
        if (!isStillInput) {
          document.body.classList.remove('keyboard-open');
          setIsKeyboardOpen(false);
        }
      }
    };

    // 3. Native Android bridge events from MainActivity layout observer
    const onNativeKbdShow = () => {
      document.body.classList.add('keyboard-open');
      setIsKeyboardOpen(true);
    };
    const onNativeKbdHide = () => {
      setTimeout(() => {
        const currentH = window.visualViewport?.height || window.innerHeight;
        if (currentH >= maxRecordedHeightRef.current - 60) {
          document.body.classList.remove('keyboard-open');
          setIsKeyboardOpen(false);
        }
      }, 50);
    };

    window.addEventListener('touchstart', handleGlobalTouchStart, { capture: true, passive: true });
    window.addEventListener('focusin', handleFocusIn, true);
    window.addEventListener('focusout', handleFocusOut, true);
    window.addEventListener('resize', handleViewport);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewport);
    }
    window.addEventListener('native-keyboard-show', onNativeKbdShow);
    window.addEventListener('native-keyboard-hide', onNativeKbdHide);

    return () => {
      if (focusOutTimer) clearTimeout(focusOutTimer);
      window.removeEventListener('touchstart', handleGlobalTouchStart, { capture: true });
      window.removeEventListener('focusin', handleFocusIn, true);
      window.removeEventListener('focusout', handleFocusOut, true);
      window.removeEventListener('resize', handleViewport);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleViewport);
      }
      window.removeEventListener('native-keyboard-show', onNativeKbdShow);
      window.removeEventListener('native-keyboard-hide', onNativeKbdHide);
    };
  }, []);

  // Pending commit timer to avoid unmounting/mounting full pages rapidly while finger is moving
  const pendingCommitTimerRef = useRef<any>(null);

  const commitModuleChange = (modId: AppModule, immediate = false) => {
    setLocalActiveModule(modId);
    if (pendingCommitTimerRef.current) {
      clearTimeout(pendingCommitTimerRef.current);
      pendingCommitTimerRef.current = null;
    }
    if (immediate) {
      onSelectModule(modId);
    } else {
      // While dragging, ONLY commit the heavy page unmount/mount if the finger pauses for 400ms
      pendingCommitTimerRef.current = setTimeout(() => {
        onSelectModule(modId);
      }, 400);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pendingCommitTimerRef.current) {
      clearTimeout(pendingCommitTimerRef.current);
      pendingCommitTimerRef.current = null;
    }
    isDraggingRef.current = true;
    setIsDragging(true);
    startXRef.current = e.clientX;
    lastClientXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityXRef.current = 0;
    hasShiftedInitialTabRef.current = false;
    totalStepsShiftedRef.current = 0;
    lastStepTimeRef.current = performance.now();
    continuousAccumulatorRef.current = 0;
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
    if (Math.abs(totalTravel) > 8) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    // 1. Initial slide: exactly 1 tab transition per single slide stroke
    if (!hasShiftedInitialTabRef.current) {
      if (totalTravel <= -FIRST_SLIDE_THRESHOLD_PX) {
        // Slide left: advance 1 tab forward
        const newIdx = (activeIdxRef.current + 1) % numItems;
        activeIdxRef.current = newIdx;
        totalStepsShiftedRef.current += 1;
        hasShiftedInitialTabRef.current = true;
        lastStepTimeRef.current = now;
        continuousAccumulatorRef.current = 0;
        commitModuleChange(ARC_ITEMS[newIdx].id, false);
        if (navigator.vibrate) navigator.vibrate(10);
      } else if (totalTravel >= FIRST_SLIDE_THRESHOLD_PX) {
        // Slide right: retreat 1 tab backward
        const newIdx = (activeIdxRef.current - 1 + numItems) % numItems;
        activeIdxRef.current = newIdx;
        totalStepsShiftedRef.current -= 1;
        hasShiftedInitialTabRef.current = true;
        lastStepTimeRef.current = now;
        continuousAccumulatorRef.current = 0;
        commitModuleChange(ARC_ITEMS[newIdx].id, false);
        if (navigator.vibrate) navigator.vibrate(10);
      }
    } else {
      // 2. Continuous sliding: held continuous dragging steps through multiple tabs smoothly
      continuousAccumulatorRef.current += dx;
      const elapsedSinceLastStep = now - lastStepTimeRef.current;

      // Pacing: requires deliberate distance AND elapsed time interval for calm, smooth 120 FPS transitions
      if (
        continuousAccumulatorRef.current <= -CONTINUOUS_STEP_PX &&
        elapsedSinceLastStep >= MIN_CONTINUOUS_STEP_INTERVAL_MS
      ) {
        const newIdx = (activeIdxRef.current + 1) % numItems;
        activeIdxRef.current = newIdx;
        totalStepsShiftedRef.current += 1;
        continuousAccumulatorRef.current = 0;
        lastStepTimeRef.current = now;
        commitModuleChange(ARC_ITEMS[newIdx].id, false);
        if (navigator.vibrate) navigator.vibrate(10);
      } else if (
        continuousAccumulatorRef.current >= CONTINUOUS_STEP_PX &&
        elapsedSinceLastStep >= MIN_CONTINUOUS_STEP_INTERVAL_MS
      ) {
        const newIdx = (activeIdxRef.current - 1 + numItems) % numItems;
        activeIdxRef.current = newIdx;
        totalStepsShiftedRef.current -= 1;
        continuousAccumulatorRef.current = 0;
        lastStepTimeRef.current = now;
        commitModuleChange(ARC_ITEMS[newIdx].id, false);
        if (navigator.vibrate) navigator.vibrate(10);
      }
    }

    // Direct 1:1 mathematical continuity: zero pop, zero snap-jumps across tab transitions
    const continuousOffset = totalTravel + totalStepsShiftedRef.current * ITEM_WIDTH;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setDragOffsetPx(continuousOffset);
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

    if (pendingCommitTimerRef.current) {
      clearTimeout(pendingCommitTimerRef.current);
      pendingCommitTimerRef.current = null;
    }

    const totalTravel = e.clientX - startXRef.current;

    // "one slide, one movement": If user performed a single flick/swipe without continuous holding
    if (!hasShiftedInitialTabRef.current) {
      const isFlick = Math.abs(velocityXRef.current) > 0.22 || Math.abs(totalTravel) > 14;
      if (isFlick) {
        const step = totalTravel < 0 || velocityXRef.current < -0.22 ? 1 : -1;
        const newIdx = (activeIdxRef.current + step + numItems * 100) % numItems;
        activeIdxRef.current = newIdx;
        commitModuleChange(ARC_ITEMS[newIdx].id, true);
        if (navigator.vibrate) navigator.vibrate(10);
        setDragOffsetPx(0);
        return;
      }
    }

    // Immediately commit whatever item is currently centered
    const finalMod = ARC_ITEMS[activeIdxRef.current].id;
    commitModuleChange(finalMod, true);
    setDragOffsetPx(0);
  };

  return (
    <div
      className={`arc-navigator-bar fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 pb-[env(safe-area-inset-bottom,12px)] z-30 select-none touch-none flex flex-col items-center pointer-events-auto ${
        isKeyboardOpen
          ? 'keyboard-hidden'
          : 'opacity-100 translate-y-0'
      }`}
    >
      {/* Sleek Obsidian Glass Sliding Dock with Multi-Tone Luminous Glass Border */}
      <div
        className="relative w-[304px] sm:w-[344px] h-[70px] px-3 rounded-[35px] liquid-glass-arc-dock flex items-center justify-center cursor-grab active:cursor-grabbing overflow-hidden shadow-2xl transition-[border-color,box-shadow] duration-300"
        style={{
          boxShadow: `0 24px 60px -10px rgba(0, 0, 0, 0.95), 0 0 32px -2px ${activeItem.glowHex}55, inset 0 1.5px 2px 0 rgba(255, 255, 255, 0.50), inset 0 -2px 2px 0 rgba(0, 0, 0, 0.90)`,
          borderColor: `${activeItem.glowHex}70`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Precision Specular Top Rim Catch */}
        <div className="absolute top-0 left-6 right-6 h-[1.5px] bg-gradient-to-r from-transparent via-white/65 to-transparent pointer-events-none rounded-full z-30" />

        {/* Precision Sub-Bevel Reflection */}
        <div className="absolute top-[1.5px] left-12 right-12 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none rounded-full z-30" />

        {/* Precision Bottom Shadow Edge */}
        <div className="absolute bottom-0 left-8 right-8 h-[1px] bg-gradient-to-r from-transparent via-black/60 to-transparent pointer-events-none rounded-full z-30" />
        {/* 1:1 Smooth Continuous Sliding Carousel */}
        {ARC_ITEMS.map((item, i) => {
          const Icon = item.icon;
          const label = lang === 'kn' ? item.labelKn : item.labelEn;

          // Shortest angular index distance to active item
          let diff = i - activeIdx;
          if (diff > numItems / 2) diff -= numItems;
          if (diff < -numItems / 2) diff += numItems;

          const distPx = diff * ITEM_WIDTH + dragOffsetPx;
          const absDist = Math.abs(distPx);
          const isVisible = absDist <= 145;

          // Pure continuous trigonometric curves: ZERO piecewise discontinuities
          const progress = Math.min(1, absDist / 140);
          const cosFactor = Math.cos((progress * Math.PI) / 2);
          const scale = 0.70 + 0.45 * cosFactor;
          const opacity = isVisible ? Math.max(0.28, Math.pow(cosFactor, 1.3)) : 0;

          // Gentle optical elevation arc curve
          const y = Math.pow(distPx / 115, 2) * 3.5;

          // Smooth continuous center blending factor
          const centerFactor = Math.max(0, 1 - absDist / 36);
          const isCenter = absDist < ITEM_WIDTH * 0.45;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                commitModuleChange(item.id, true);
                if (navigator.vibrate) navigator.vibrate(10);
              }}
              style={{
                transform: `translate3d(${distPx}px, ${y}px, 0) scale(${scale})`,
                opacity,
                pointerEvents: isVisible ? 'auto' : 'none',
                zIndex: isCenter ? 20 : isVisible ? 10 : 0,
                willChange: 'transform, opacity',
                transition: isDragging
                  ? 'none'
                  : 'transform 0.38s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.28s ease-out',
              }}
              className="absolute top-1 flex flex-col items-center gap-1 select-none active:scale-95 cursor-pointer"
              title={label}
            >
              <div
                className="relative w-11 h-11 rounded-2xl flex items-center justify-center overflow-hidden border shadow-sm"
                style={{
                  borderColor: isCenter ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.12)',
                  boxShadow: isCenter
                    ? `0 8px 24px -2px ${item.glowHex}60, inset 0 1.5px 2px rgba(255, 255, 255, 0.7)`
                    : 'none',
                }}
              >
                {/* Idle glass background */}
                <div
                  className="absolute inset-0 bg-white/[0.08] dark:bg-white/[0.09]"
                  style={{ opacity: 1 - centerFactor }}
                />

                {/* Active vibrant gradient background (smoothly cross-faded by centerFactor) */}
                <div
                  className={`absolute inset-0 bg-gradient-to-b ${item.accentGrad}`}
                  style={{ opacity: centerFactor }}
                />

                {/* Icon with smooth optical scale */}
                <div
                  className="relative z-10 w-5 h-5 flex items-center justify-center transition-transform duration-100"
                  style={{
                    transform: `scale(${0.90 + 0.22 * centerFactor})`,
                    color: centerFactor > 0.4 ? '#ffffff' : '#cbd5e1',
                  }}
                >
                  <Icon className="w-5 h-5 stroke-[2.2]" />
                </div>
              </div>

              {/* Label with smooth opacity fade */}
              <div
                className="flex items-center justify-center"
                style={{
                  opacity: Math.max(0, 1 - absDist / 28),
                  pointerEvents: isCenter ? 'auto' : 'none',
                }}
              >
                <span className="text-[10.5px] font-black tracking-tight text-white drop-shadow-sm whitespace-nowrap">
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
