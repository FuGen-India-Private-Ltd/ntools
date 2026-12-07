import React, { useState, useEffect } from 'react';
import {
  WidgetCustomizationConfig,
  WidgetBgStyle,
  WidgetAccentColor,
  ACCENT_COLOR_MAP,
  getStoredWidgetConfig,
  saveStoredWidgetConfig,
} from '../lib/widgetCustomizer';
import { syncWidgetConfigToNative } from '../lib/widgetSyncBridge';
import { evaluateMathExpression } from '../lib/mathEngine';
import {
  Layers,
  Sliders,
  Check,
  StickyNote,
  Timer,
  FileCode,
  Calendar as CalendarIcon,
  Flame,
  CheckSquare,
  Calculator as CalcIcon,
  LayoutGrid,
  Clock as ClockIcon,
  Smartphone,
  Sparkles,
  Play,
  Pause,
  Square,
  Bell,
  CalendarDays,
  Maximize2,
} from 'lucide-react';

export type WidgetPreviewType =
  | 'clock_transparent'
  | 'clock_vertical'
  | 'alarm'
  | 'calendar_today'
  | 'calculator'
  | 'pomodoro'
  | 'clock'
  | 'notes'
  | 'calendar'
  | 'tasks'
  | 'converter'
  | 'quick_launch';

export interface WidgetDef {
  id: WidgetPreviewType;
  label: string;
  icon: React.ElementType;
  previewImg: string;
  sizeDesc: string;
  description: string;
  tag: string;
}

export interface WidgetSectionDef {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  badge: string;
  widgets: WidgetDef[];
}

export const WIDGET_SECTIONS: WidgetSectionDef[] = [
  {
    id: 'clocks',
    title: 'Clocks & Alarms',
    subtitle: 'Adaptive timepieces, countdowns, and timers for your home screen',
    icon: ClockIcon,
    badge: '5 Widgets',
    widgets: [
      {
        id: 'clock_transparent',
        label: 'Transparent Clock',
        icon: ClockIcon,
        previewImg: '/widget-previews/widget_preview_clock_transparent.png',
        sizeDesc: '3 × 1 Cells',
        tag: 'Minimal Wallpaper',
        description: 'Ultra-clean transparent clock that seamlessly blends with your wallpaper and adapts to system light/dark mode.',
      },
      {
        id: 'clock_vertical',
        label: 'Vertical Stacked Clock',
        icon: ClockIcon,
        previewImg: '/widget-previews/widget_preview_clock_vertical.png',
        sizeDesc: '2 × 2 Cells',
        tag: 'Bold Typography',
        description: 'Two-row stacked bold hour & minute digital display with date and AM/PM indicators.',
      },
      {
        id: 'alarm',
        label: 'Next Alarm',
        icon: Bell,
        previewImg: '/widget-previews/widget_preview_alarm.png',
        sizeDesc: '3 × 1 Cells',
        tag: 'Alarm Control',
        description: 'Glanceable alarm countdown with real-time remaining duration and one-tap enable/disable switch.',
      },
      {
        id: 'clock',
        label: 'Clock & Alarms Combo',
        icon: ClockIcon,
        previewImg: '/widget-previews/widget_preview_clock.png',
        sizeDesc: '3 × 1 Cells',
        tag: 'Combo Hub',
        description: 'Current digital time coupled with next scheduled morning alarm and weekday status.',
      },
      {
        id: 'pomodoro',
        label: 'Pomodoro Focus Timer',
        icon: Timer,
        previewImg: '/widget-previews/widget_preview_pomodoro.png',
        sizeDesc: '3 × 1 Cells',
        tag: 'Focus Session',
        description: 'Interactive study timer with start, pause, and reset actions directly from your home screen.',
      },
    ],
  },
  {
    id: 'calendar',
    title: 'Calendar & Schedule',
    subtitle: 'At-a-glance agenda, upcoming festivals, and monthly dates',
    icon: CalendarDays,
    badge: '2 Widgets',
    widgets: [
      {
        id: 'calendar_today',
        label: "Today's Agenda",
        icon: CalendarDays,
        previewImg: '/widget-previews/widget_preview_calendar_today.png',
        sizeDesc: '4 × 1 Cells',
        tag: 'Daily Schedule',
        description: "Shows today's date with upcoming holidays, birthdays, and priority agenda reminders in one compact bar.",
      },
      {
        id: 'calendar',
        label: 'Monthly Calendar',
        icon: CalendarIcon,
        previewImg: '/widget-previews/widget_preview_calendar.png',
        sizeDesc: '4 × 3 Cells',
        tag: 'Full Month Grid',
        description: 'Monthly date matrix with festival indicators, current day highlight, and quick event peek.',
      },
    ],
  },
  {
    id: 'productivity',
    title: 'Productivity & Notes',
    subtitle: 'Study notes, daily checklist, and on-screen calculator',
    icon: StickyNote,
    badge: '3 Widgets',
    widgets: [
      {
        id: 'notes',
        label: 'Quick Notes',
        icon: StickyNote,
        previewImg: '/widget-previews/widget_preview_notes.png',
        sizeDesc: '3 × 2 Cells',
        tag: 'Study Notes',
        description: 'Preview your most recent pinned notes with a 1-tap shortcut to write a fresh note instantly.',
      },
      {
        id: 'tasks',
        label: 'Tasks Checklist',
        icon: CheckSquare,
        previewImg: '/widget-previews/widget_preview_tasks.png',
        sizeDesc: '4 × 2 Cells',
        tag: 'Daily Todos',
        description: 'Interactive checklist displaying pending items for today and tomorrow with direct completion toggles.',
      },
      {
        id: 'calculator',
        label: 'Smart Calculator',
        icon: CalcIcon,
        previewImg: '/widget-previews/widget_preview_calculator.png',
        sizeDesc: '3 × 2 Cells',
        tag: 'Live Numpad',
        description: 'Fully interactive 16-key keypad calculator that performs calculations right on your home screen.',
      },
    ],
  },
  {
    id: 'tools',
    title: 'Quick Launch & Converters',
    subtitle: 'Fast 1-tap app shortcuts and offline Kannada converters',
    icon: LayoutGrid,
    badge: '2 Widgets',
    widgets: [
      {
        id: 'quick_launch',
        label: 'Tool Dock Bar',
        icon: LayoutGrid,
        previewImg: '/widget-previews/widget_preview_quick_launch.png',
        sizeDesc: '4 × 1 Cells',
        tag: '4-in-1 Launcher',
        description: 'Instant launcher bar to open Kannada Sanka, Files & PDF Hub, Tasks, and Clock with zero latency.',
      },
      {
        id: 'converter',
        label: 'Kannada Quick Sanka',
        icon: FileCode,
        previewImg: '/widget-previews/widget_preview_single_tool.png',
        sizeDesc: '2 × 1 Cells',
        tag: 'Nudi / Baraha',
        description: 'Live ASCII to Kannada Unicode preview with instant translation launch button.',
      },
    ],
  },
];

const WIDGET_TABS: WidgetDef[] = WIDGET_SECTIONS.flatMap((s) => s.widgets);

const MATERIAL_STYLES: { id: WidgetBgStyle; label: string; desc: string }[] = [
  { id: 'liquid-glass', label: 'Liquid Glass', desc: 'Ultra-Clear' },
  { id: 'glass', label: 'Frosted Glass', desc: 'Subtle Blur' },
  { id: 'solid', label: 'Solid Card', desc: 'Opaque Dark' },
  { id: 'gradient', label: 'Gradient', desc: 'Linear Shade' },
  { id: 'mesh', label: 'Mesh Aurora', desc: 'Vibrant Glow' },
];

const CORNER_OPTIONS = [
  { id: 'sm' as const, label: 'Small', radius: '12px' },
  { id: 'md' as const, label: 'Medium', radius: '16px' },
  { id: 'lg' as const, label: 'Large', radius: '24px' },
  { id: 'full' as const, label: 'Full Pill', radius: 'Rounded' },
];

export const WidgetStudioTab = React.memo(function WidgetStudioTab() {
  const [config, setConfig] = useState<WidgetCustomizationConfig>(() => getStoredWidgetConfig());
  const [selectedPreview, setSelectedPreview] = useState<WidgetPreviewType>('clock_transparent');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [syncNotice, setSyncNotice] = useState(false);

  // Interactive mini calculator preview state
  const [calcDisplay, setCalcDisplay] = useState('0');

  // Interactive pomodoro preview state
  const [pomoSecs, setPomoSecs] = useState(1500);
  const [pomoRunning, setPomoRunning] = useState(false);

  // Alarm preview toggle state
  const [alarmActive, setAlarmActive] = useState(true);

  // Debounced native sync to eliminate phone hanging/stutter on slider adjustments
  useEffect(() => {
    saveStoredWidgetConfig(config);
    const timer = setTimeout(() => {
      syncWidgetConfigToNative(config);
      setSyncNotice(true);
      setTimeout(() => setSyncNotice(false), 1500);
    }, 250);
    return () => clearTimeout(timer);
  }, [config]);

  // Pomodoro countdown timer in preview
  useEffect(() => {
    let interval: any;
    if (pomoRunning) {
      interval = setInterval(() => {
        setPomoSecs((s) => (s > 0 ? s - 1 : 1500));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [pomoRunning]);

  const handleCalcKey = (k: string) => {
    if (k === 'C') {
      setCalcDisplay('0');
    } else if (k === '=') {
      try {
        const evalResult = evaluateMathExpression(calcDisplay);
        setCalcDisplay(evalResult.result);
      } catch {
        setCalcDisplay('Error');
      }
    } else if (['+', '−', '×', '÷'].includes(k)) {
      if (calcDisplay.endsWith(' + ') || calcDisplay.endsWith(' − ') || calcDisplay.endsWith(' × ') || calcDisplay.endsWith(' ÷ ')) {
        setCalcDisplay(calcDisplay.substring(0, calcDisplay.length - 3) + ` ${k} `);
      } else {
        setCalcDisplay(calcDisplay + ` ${k} `);
      }
    } else {
      if (calcDisplay === '0' || calcDisplay === 'Error') {
        setCalcDisplay(k === '.' ? '0.' : k);
      } else {
        setCalcDisplay(calcDisplay + k);
      }
    }
  };

  const accent = ACCENT_COLOR_MAP[config.accentColor];
  const activeWidgetDef = WIDGET_TABS.find((w) => w.id === selectedPreview) || WIDGET_TABS[0];

  const getWidgetBgClasses = () => {
    switch (config.bgStyle) {
      case 'solid':
        return 'bg-slate-900 dark:bg-slate-950 text-slate-100';
      case 'gradient':
        return 'bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-slate-100';
      case 'mesh':
        return 'bg-gradient-to-tr from-slate-800/60 via-slate-900 to-slate-800/60 text-slate-100';
      case 'liquid-glass':
        return 'liquid-glass-dock liquid-specular backdrop-blur-3xl bg-slate-950/70 border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-slate-100';
      case 'glass':
      default:
        return 'liquid-glass-card backdrop-blur-2xl bg-slate-900/80 border border-white/15 text-slate-100';
    }
  };

  const getBorderRadiusClass = () => {
    switch (config.borderRadius) {
      case 'sm':
        return 'rounded-xl';
      case 'md':
        return 'rounded-2xl';
      case 'full':
      case 'lg':
      default:
        return 'rounded-3xl';
    }
  };

  return (
    <div className="space-y-6 pb-36 max-w-5xl mx-auto select-none">
      {/* Title Header */}
      <div className="rounded-3xl p-5 sm:p-6 liquid-glass-card liquid-specular flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl liquid-glass-accent flex items-center justify-center font-bold shadow-sm">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Widget Customizer</span>
            </h2>
          </div>
        </div>

        {/* Live Auto-Applied Status */}
        {syncNotice && (
          <span className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5 animate-pulse border border-emerald-500/30">
            <Check className="w-3.5 h-3.5" /> Auto-Applied to Home Screen
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Customization Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Accent Color Palette */}
          <div className="rounded-3xl p-5 liquid-glass-card liquid-specular space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-500" /> Accent Tint
              </span>
              <span className="text-[10px] font-bold text-slate-500 capitalize">
                {accent.name}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {(Object.keys(ACCENT_COLOR_MAP) as WidgetAccentColor[]).map((key) => {
                const isSelected = config.accentColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setConfig({ ...config, accentColor: key })}
                    className={`h-8 rounded-xl border flex items-center justify-center transition active:scale-95 ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-500/40'
                        : 'border-black/10 dark:border-white/10 hover:scale-105'
                    }`}
                    style={{ backgroundColor: ACCENT_COLOR_MAP[key].primaryHex }}
                    title={ACCENT_COLOR_MAP[key].name}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3.5 h-3.5 ${
                          ['monochrome', 'silver', 'frost'].includes(key) ? 'text-black' : 'text-white'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Background Material & Opacity */}
          <div className="rounded-3xl p-5 liquid-glass-card liquid-specular space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span>Material Style</span>
                <span className="text-[10px] text-slate-500 capitalize">{config.bgStyle}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {(['liquid-glass', 'glass', 'solid', 'gradient', 'mesh'] as WidgetBgStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setConfig({ ...config, bgStyle: style })}
                    className={`py-1.5 text-xs font-bold rounded-xl capitalize transition ${
                      config.bgStyle === style
                        ? 'liquid-glass-accent text-white shadow-sm'
                        : 'liquid-glass-btn text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {style === 'liquid-glass' ? 'Liquid' : style}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span>Glass Opacity (Auto-Applies)</span>
                <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 font-bold">{config.opacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={config.opacity}
                onChange={(e) => setConfig({ ...config, opacity: parseInt(e.target.value, 10) })}
                className="w-full liquid-slider"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-semibold px-0.5">
                <span>Transparent (0%)</span>
                <span>Subtle (50%)</span>
                <span>Opaque (100%)</span>
              </div>
            </div>

            {/* Corner Radius */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span>Corner Rounding</span>
                <span className="text-[10px] text-slate-500 uppercase">{config.borderRadius}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['sm', 'md', 'lg', 'full'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setConfig({ ...config, borderRadius: r })}
                    className={`py-1.5 text-xs font-bold rounded-xl uppercase transition ${
                      config.borderRadius === r
                        ? 'liquid-glass-accent text-white shadow-sm'
                        : 'liquid-glass-btn text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Right: Live Dynamic Widget Preview (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Section Category Tabs & Widget Selector (No Horizontal Scroll) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 ${
                  selectedCategory === 'all'
                    ? 'liquid-glass-accent text-white shadow-sm'
                    : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
                }`}
              >
                All (12)
              </button>
              {WIDGET_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedCategory(sec.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 ${
                    selectedCategory === sec.id
                      ? 'liquid-glass-accent text-white shadow-sm'
                      : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {sec.title.split(' ')[0]} ({sec.widgets.length})
                </button>
              ))}
            </div>

            {/* Quick Pills for Active Category */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(selectedCategory === 'all'
                ? WIDGET_TABS
                : (WIDGET_SECTIONS.find((s) => s.id === selectedCategory)?.widgets || WIDGET_TABS)
              ).map((tab) => {
                const Icon = tab.icon;
                const isSelected = selectedPreview === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedPreview(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 active:scale-95 ${
                      isSelected
                        ? 'liquid-glass-accent shadow-sm text-white'
                        : 'liquid-glass-btn text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Widget Info Strip */}
          <div className="flex items-center justify-between text-xs px-2 text-slate-500 font-medium">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {activeWidgetDef.label}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[10px] font-semibold">
                {activeWidgetDef.sizeDesc}
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Live Preview
            </span>
          </div>

          {/* Smartphone Mockup Preview Frame */}
          <div id="widget-live-preview-box" className="relative rounded-3xl p-6 sm:p-8 liquid-glass-card liquid-specular flex flex-col items-center justify-center min-h-[380px] overflow-hidden scroll-mt-20">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/[0.02] to-black/[0.06] dark:via-white/[0.01] dark:to-white/[0.03] pointer-events-none" />

            <div className="w-full max-w-sm transition-all z-10">
                {/* 1. Transparent Clock Widget */}
                {selectedPreview === 'clock_transparent' && (
                  <div
                    className="w-full p-6 text-center space-y-1 transition-all rounded-3xl"
                    style={{
                      backgroundColor: config.opacity === 0 ? 'transparent' : `rgba(15, 23, 42, ${(config.opacity / 100) * 0.4})`,
                      textShadow: '0 2px 8px rgba(0,0,0,0.8)',
                    }}
                  >
                    <div className="text-5xl sm:text-6xl font-black font-mono tracking-tight text-white flex items-baseline justify-center gap-2">
                      <span>10:45</span>
                      <span className="text-base font-bold text-sky-400">AM</span>
                    </div>
                    <div className="text-xs font-bold text-slate-200 tracking-wide">
                      Sun, Sep 13 • 12h / 24h Adaptive Scale
                    </div>
                    <div className="text-[10px] text-slate-300/80 pt-1">
                      100% Transparent • Color adapts to phone wallpaper
                    </div>
                  </div>
                )}

                {/* Vertical Stacked Clock Widget */}
                {selectedPreview === 'clock_vertical' && (
                  <div
                    className={`w-full max-w-[240px] mx-auto p-6 border border-white/15 shadow-2xl flex flex-col items-center justify-center space-y-1 transition-all text-center ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="font-mono font-black text-6xl sm:text-7xl tracking-tighter text-white leading-none">
                      10
                    </div>
                    <div className="font-mono font-black text-6xl sm:text-7xl tracking-tighter text-white/90 leading-none">
                      45
                    </div>
                    <div className="flex items-center gap-2 pt-3 text-xs font-bold text-slate-300">
                      <span className="px-2 py-0.5 rounded-full bg-white/10 text-sky-400 font-mono text-[11px]">AM</span>
                      <span>Sun, Sep 13</span>
                    </div>
                  </div>
                )}

                {/* 2. Dedicated Next Alarm Widget */}
                {selectedPreview === 'alarm' && (
                  <div
                    className={`w-full p-5 border border-white/15 shadow-2xl space-y-3 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <Bell className="w-4 h-4" /> Next Alarm
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${alarmActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-300'}`}>
                        {alarmActive ? '● Active' : '○ Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <div className="text-3xl font-black font-mono tracking-tight text-white">
                          07:00 AM
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5">
                          Morning Alarm • Mon-Fri (In 8h 15m)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAlarmActive(!alarmActive)}
                        className={`w-12 h-12 rounded-2xl font-black flex items-center justify-center text-xs shadow-md border transition active:scale-90 ${
                          alarmActive
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        {alarmActive ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. Today's Agenda & Date Widget */}
                {selectedPreview === 'calendar_today' && (
                  <div
                    className={`w-full p-4 border border-white/15 shadow-2xl flex items-center gap-4 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="w-20 p-3 rounded-2xl bg-white/10 border border-white/10 text-center shrink-0">
                      <span className="text-[10px] font-bold text-sky-400 block uppercase">Sunday</span>
                      <span className="text-3xl font-black text-white block my-0.5">13</span>
                      <span className="text-[10px] text-slate-300 block">Sep 2026</span>
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="text-xs font-bold text-amber-400 block truncate">
                        Ganesh Chaturthi Festival
                      </span>
                      <span className="text-xs font-bold text-white block truncate">
                        Birthday Celebration &amp; Study
                      </span>
                      <span className="text-[10px] text-slate-400 block truncate">
                        Review Literature Notes (Due today)
                      </span>
                      <span className="text-[10px] text-sky-400 font-bold block pt-1">
                        Tap to open calendar
                      </span>
                    </div>
                  </div>
                )}

                {/* 4. Interactive Smart Calculator Widget */}
                {selectedPreview === 'calculator' && (
                  <div
                    className={`w-full p-4 border border-white/15 shadow-2xl space-y-2 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between pb-1 px-1 border-b border-white/10">
                      <span className="font-mono text-xl font-bold text-white tracking-wider truncate">
                        {calcDisplay}
                      </span>
                      <button
                        type="button"
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-sky-400 flex items-center justify-center text-xs font-bold"
                        title="Enlarge in app"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', 'C', '0', '=', '+'].map((k) => {
                        const isOp = ['+', '−', '×', '÷'].includes(k);
                        const isEq = k === '=';
                        const isClear = k === 'C';
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => handleCalcKey(k)}
                            className={`h-9 rounded-xl font-bold text-sm flex items-center justify-center transition active:scale-90 ${
                              isClear
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : isEq
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                : isOp
                                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                                : 'bg-white/10 text-white border border-white/10 hover:bg-white/20'
                            }`}
                          >
                            {k}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5. Pomodoro Focus Timer Widget */}
                {selectedPreview === 'pomodoro' && (
                  <div
                    className={`w-full p-5 border border-white/15 shadow-2xl space-y-3 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-sm">
                          
                        </span>
                        <div>
                          <div className="text-2xl font-black font-mono tracking-tight text-white">
                            {String(Math.floor(pomoSecs / 60)).padStart(2, '0')}:
                            {String(pomoSecs % 60).padStart(2, '0')}
                          </div>
                          <div className="text-[10px] text-purple-300 font-semibold">
                            Focus Session • {pomoRunning ? '● Running' : '○ Paused'}
                          </div>
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPomoRunning(true)}
                          className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center active:scale-90"
                          title="Start"
                        >
                          <Play className="w-4 h-4 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPomoRunning(false)}
                          className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center active:scale-90"
                          title="Pause"
                        >
                          <Pause className="w-4 h-4 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPomoRunning(false);
                            setPomoSecs(1500);
                          }}
                          className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center active:scale-90"
                          title="Reset"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. Clock & Alarms (Original) */}
                {selectedPreview === 'clock' && (
                  <div
                    className={`w-full p-5 border border-white/15 shadow-2xl space-y-3 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold flex items-center gap-1.5 ${accent.textAccentClass}`}>
                        <ClockIcon className="w-4 h-4" /> Clock &amp; Alarms
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
                        Active
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <div className="text-3xl font-black font-mono tracking-tight text-white">
                          07:00
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5">
                          Morning Alarm • Mon-Fri
                        </div>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-black flex items-center justify-center text-xs shadow-md">
                        ON
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. Quick Notes Widget */}
                {selectedPreview === 'notes' && (
                  <div
                    className={`w-full p-5 border border-white/15 shadow-2xl space-y-3 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold flex items-center gap-1.5 ${accent.textAccentClass}`}>
                        <StickyNote className="w-4 h-4" /> Quick Notes
                      </span>
                      <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                        +
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-white/10 border border-white/10 space-y-1">
                      <span className="text-xs font-bold text-white block truncate">
                        Kannada Literature Study Notes
                      </span>
                      <p className="text-[11px] text-slate-300 line-clamp-2">
                        Kuvempu, Bendre &amp; Karanth literary analysis with key exam questions...
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                      <span>2 pinned notes</span>
                      <span className="text-slate-300 font-semibold">Tap to capture</span>
                    </div>
                  </div>
                )}

                {/* 8. Monthly Calendar Widget */}
                {selectedPreview === 'calendar' && (
                  <div
                    className={`w-full p-5 border border-white/15 shadow-2xl space-y-3 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold flex items-center gap-1.5 ${accent.textAccentClass}`}>
                        <CalendarIcon className="w-4 h-4" /> September 2026
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold py-1 border-b border-white/10">
                      <span className="text-slate-400">S</span>
                      <span className="text-slate-400">M</span>
                      <span className="text-slate-400">T</span>
                      <span className="text-slate-400">W</span>
                      <span className="text-slate-400">T</span>
                      <span className="text-slate-400">F</span>
                      <span className="text-slate-400">S</span>
                      <span>13</span>
                      <span>14</span>
                      <span className="text-amber-400">15</span>
                      <span>16</span>
                      <span className="rounded-full bg-blue-500 text-white">17</span>
                      <span>18</span>
                      <span>19</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white block">Ganesh Chaturthi</span>
                        <span className="text-[10px] text-amber-300">Local &amp; Regional Festival</span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-300">Sep 15</span>
                    </div>
                  </div>
                )}

                {/* 9. Tasks Checklist Widget */}
                {selectedPreview === 'tasks' && (
                  <div
                    className={`w-full p-5 border border-white/15 shadow-2xl space-y-3 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold flex items-center gap-1.5 ${accent.textAccentClass}`}>
                        <CheckSquare className="w-4 h-4" /> Tasks Checklist
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-bold">
                          3 pending
                        </span>
                        <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                          +
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 truncate">
                          <span className="w-3.5 h-3.5 rounded border border-white/40 shrink-0" />
                          <span className="font-medium text-white truncate">Kannada Unicode review</span>
                        </div>
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold shrink-0">
                          TODAY
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 truncate">
                          <span className="w-3.5 h-3.5 rounded border border-white/40 shrink-0" />
                          <span className="font-medium text-slate-200 truncate">PDF study materials merge</span>
                        </div>
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold shrink-0">
                          TOMORROW
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 10. Kannada Quick Sanka Widget */}
                {selectedPreview === 'converter' && (
                  <div
                    className={`w-full p-5 border border-white/15 shadow-2xl space-y-3 transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold flex items-center gap-1.5 ${accent.textAccentClass}`}>
                        <FileCode className="w-4 h-4" /> Kannada Quick
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                        NUDI &rarr; UNI
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-white/10 border border-white/10 text-xs font-mono space-y-1">
                      <div className="text-slate-300">PÀ£ÀßqÀ £ÁqÀÄ ¸ÀÄAzÀgÀ £ÁqÀÄ</div>
                      <div className="text-white font-bold font-sans">&rarr; ಕನ್ನಡ ನಾಡು ಸುಂದರ ನಾಡು</div>
                    </div>

                    <div className="text-[10px] text-slate-400 flex justify-between">
                      <span>Auto-detect enabled</span>
                      <span className="text-amber-300 font-semibold">1-Tap Live</span>
                    </div>
                  </div>
                )}

                {/* 11. Tool Dock Widget */}
                {selectedPreview === 'quick_launch' && (
                  <div
                    className={`w-full p-4 border border-white/15 shadow-2xl transition-all ${getWidgetBgClasses()} ${getBorderRadiusClass()}`}
                    style={{ opacity: Math.max(0.1, config.opacity / 100) }}
                  >
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2.5 rounded-2xl bg-white/10 border border-white/10 flex flex-col items-center gap-1">
                        <span className="text-lg font-black text-amber-400">ಕ</span>
                        <span className="text-[10px] font-bold text-white">Sanka</span>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-white/10 border border-white/10 flex flex-col items-center gap-1">
                        <span className="text-sm font-black text-rose-400 mt-1">PDF</span>
                        <span className="text-[10px] font-bold text-white mt-1">Files</span>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-white/10 border border-white/10 flex flex-col items-center gap-1">
                        <span className="text-base font-black text-teal-400"><CheckSquare className="w-4 h-4" /></span>
                        <span className="text-[10px] font-bold text-white">Tasks</span>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-white/10 border border-white/10 flex flex-col items-center gap-1">
                        <span className="text-base font-black text-indigo-400"><ClockIcon className="w-4 h-4" /></span>
                        <span className="text-[10px] font-bold text-white">Clock</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
          </div>
        </div>
      </div>

      {/* Available Widgets Section-by-Section Directory */}
      <div className="space-y-6 pt-4">
        <div className="rounded-3xl p-5 sm:p-6 liquid-glass-card liquid-specular flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-500" />
              <span>Available Home Screen Widgets</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              12 native Android widgets crafted for zero battery drain. Tap any widget to preview &amp; configure styling.
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold">
            12 Widgets in 4 Sections
          </div>
        </div>

        {WIDGET_SECTIONS.map((section) => {
          const SectionIcon = section.icon;
          return (
            <div key={section.id} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                    <SectionIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {section.title}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {section.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-600 dark:text-slate-400">
                  {section.badge}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {section.widgets.map((widget) => {
                  const Icon = widget.icon;
                  const isSelected = selectedPreview === widget.id;
                  return (
                    <div
                      key={widget.id}
                      onClick={() => {
                        setSelectedPreview(widget.id);
                        const previewEl = document.getElementById('widget-live-preview-box');
                        if (previewEl) {
                          previewEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }
                      }}
                      className={`p-4 rounded-3xl transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-3 ${
                        isSelected
                          ? 'liquid-glass-card ring-2 ring-indigo-500 bg-indigo-500/[0.04] dark:bg-indigo-500/[0.08] shadow-lg scale-[1.01]'
                          : 'liquid-glass-card hover:bg-black/[0.02] dark:hover:bg-white/[0.03] hover:scale-[1.01]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold shrink-0 ${
                              isSelected ? 'liquid-glass-accent text-white shadow-sm' : 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                                {widget.label}
                              </h5>
                              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
                                {widget.tag}
                              </span>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-400 shrink-0">
                            {widget.sizeDesc}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {widget.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/10">
                        <span className="text-[10px] text-slate-400">
                          Android 8.0 - 15+ Native
                        </span>
                        <button
                          type="button"
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                            isSelected
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                              : 'liquid-glass-btn text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Active Preview</span>
                            </>
                          ) : (
                            <span>Preview Widget</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Instructions Card for Home Screen */}
        <div className="rounded-3xl p-5 liquid-glass-card liquid-specular space-y-2 bg-gradient-to-r from-sky-500/5 via-indigo-500/5 to-purple-500/5 border border-sky-500/20">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-600 dark:text-sky-400">
            <Smartphone className="w-4 h-4" />
            <span>How to Add Widgets to Android Home Screen</span>
          </div>
          <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1 list-decimal list-inside pl-1 leading-relaxed">
            <li>Return to your Android device Home Screen.</li>
            <li>Touch and hold an empty space until the home screen options appear.</li>
            <li>Tap <strong>Widgets</strong> in the bottom menu.</li>
            <li>Find and tap <strong>ASCII Studio</strong>.</li>
            <li>Touch and drag your preferred widget to where you want it on your screen.</li>
            <li>Any styles, opacity, or colors chosen here apply automatically in real-time!</li>
          </ol>
        </div>
      </div>
    </div>
  );
});
