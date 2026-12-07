import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  AlarmItem,
  getStoredAlarms,
  saveStoredAlarms,
  formatTimeDigits,
  formatStopwatchTime,
  LapTime,
  formatAlarmTime12h,
  getNextActiveAlarmDetails,
} from '../lib/timeAndClock';
import {
  audioAlerts,
  BUILTIN_ALARM_SOUNDS,
  BuiltinAlarmSound,
} from '../lib/audioAlerts';
import {
  saveCustomAudioTrack,
  getAllCustomAudioTracks,
  CustomAudioTrack,
} from '../lib/customAudioStorage';
import { Capacitor } from '@capacitor/core';
import { lockBodyScroll, unlockBodyScroll } from '../lib/scrollLock';
import { toLocalISODate } from '../lib/calendarStorage';
import {
  syncAlarmsToNative,
  getAlarmsFromNative,
  syncPomodoroToNative,
  checkOverlayPermissionNative,
  requestOverlayPermissionNative,
  checkExactAlarmPermissionNative,
  requestExactAlarmPermissionNative,
  scheduleTimerAlarmToNative,
  cancelTimerAlarmFromNative,
  testAlarmPopupNative,
  requestBatteryOptimizationExemptionNative,
  checkBatteryOptimizationExemptNative,
  checkAllStartupPermissionsNative,
  checkNotificationPermissionNative,
  requestNotificationPermissionNative,
  openNotificationSettingsNative,
  openAutoStartSettingsNative,
  requestFullScreenIntentPermissionNative,
} from '../lib/widgetSyncBridge';
import {
  Clock as ClockIcon,
  AlarmClock,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Flag,
  Bell,
  Check,
  X,
  Volume2,
  Globe,
  Moon,
  Zap,
  ChevronDown,
  ChevronUp,
  Music,
  Upload,
  Square,
  Sparkles,
  Target,
  PhoneCall,
  VolumeX,
  ShieldCheck,
  Coffee,
  Flame,
  Headphones,
} from 'lucide-react';

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface WorldCity {
  name: string;
  country: string;
  timeZone: string;
}

const WORLD_CITIES: WorldCity[] = [
  { name: 'Bengaluru / New Delhi', country: 'India', timeZone: 'Asia/Kolkata' },
  { name: 'London', country: 'United Kingdom', timeZone: 'Europe/London' },
  { name: 'New York', country: 'United States', timeZone: 'America/New_York' },
  { name: 'San Francisco', country: 'United States', timeZone: 'America/Los_Angeles' },
  { name: 'Tokyo', country: 'Japan', timeZone: 'Asia/Tokyo' },
  { name: 'Dubai', country: 'UAE', timeZone: 'Asia/Dubai' },
  { name: 'Sydney', country: 'Australia', timeZone: 'Australia/Sydney' },
  { name: 'Paris', country: 'France', timeZone: 'Europe/Paris' },
  { name: 'Singapore', country: 'Singapore', timeZone: 'Asia/Singapore' },
  { name: 'UTC', country: 'Universal Time', timeZone: 'UTC' },
];

export function ClockSuiteTab({ isActive = true }: { isActive?: boolean }) {
  const [activeSubTab, setActiveSubTab] = useState<'alarm' | 'world' | 'stopwatch' | 'timer'>(() => {
    try {
      const hash = window.location.hash.replace(/^#\/?/, '');
      const params = new URLSearchParams(hash.split('?')[1] || '');
      const subtab = params.get('subtab') as any;
      const valid = ['alarm', 'world', 'stopwatch', 'timer'];
      if (subtab && valid.includes(subtab)) return subtab;
    } catch {}
    return 'alarm';
  });
  const [showPermissionBanner, setShowPermissionBanner] = useState<boolean>(() => {
    return localStorage.getItem('bg_alarm_banner_dismissed') !== 'true';
  });
  const [overlayGranted, setOverlayGranted] = useState<boolean>(true);
  const [exactAlarmGranted, setExactAlarmGranted] = useState<boolean>(true);
  const [batteryExempt, setBatteryExempt] = useState<boolean>(true);
  const [deviceManufacturer, setDeviceManufacturer] = useState<string>('');
  const [notificationGranted, setNotificationGranted] = useState<boolean>(true);
  const [testingPopup, setTestingPopup] = useState(false);

  useEffect(() => {
    const handleSubtab = (e: any) => {
      const subtab = e.detail?.subtab;
      const valid = ['alarm', 'world', 'stopwatch', 'timer'];
      if (subtab && valid.includes(subtab)) {
        setActiveSubTab(subtab);
      }
    };
    window.addEventListener('open-clock-subtab', handleSubtab);
    return () => window.removeEventListener('open-clock-subtab', handleSubtab);
  }, []);

  const refreshPermissions = async () => {
    const overlay = await checkOverlayPermissionNative();
    const exact = await checkExactAlarmPermissionNative();
    const exempt = await checkBatteryOptimizationExemptNative();
    const notif = await checkNotificationPermissionNative();
    setOverlayGranted(overlay);
    setExactAlarmGranted(exact);
    setBatteryExempt(exempt);
    setNotificationGranted(notif);
    try {
      const startup = await checkAllStartupPermissionsNative();
      if (startup.manufacturer && startup.manufacturer !== 'Unknown' && startup.manufacturer !== 'Browser') {
        setDeviceManufacturer(startup.manufacturer);
      }
    } catch (_) {}
  };

  useEffect(() => {
    refreshPermissions();
    window.addEventListener('focus', refreshPermissions);
    window.addEventListener('permissions-updated', refreshPermissions);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshPermissions();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', refreshPermissions);
      window.removeEventListener('permissions-updated', refreshPermissions);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleTestPopup = async () => {
    setTestingPopup(true);
    await testAlarmPopupNative();
    window.dispatchEvent(
      new CustomEvent('app-toast', {
        detail: {
          id: `test-popup-${Date.now()}`,
          type: 'info',
          title: '⏰ Test Alarm Scheduled in 1.5s!',
          description: 'Switch to home screen or another app now to see the popup appear on top.',
        },
      })
    );
    setTimeout(() => {
      setTestingPopup(false);
      refreshPermissions();
    }, 3500);
  };

  // --------------------------------------------------------------------------
  // 1. ALARMS STATE
  // --------------------------------------------------------------------------
  const [alarms, setAlarms] = useState<AlarmItem[]>(() => getStoredAlarms());
  const [expandedAlarmId, setExpandedAlarmId] = useState<string | null>(null);
  const [savedTracks, setSavedTracks] = useState<CustomAudioTrack[]>([]);
  const [playingAlarmSoundId, setPlayingAlarmSoundId] = useState<string | null>(null);

  // Add / Edit Modal State
  const [isAddAlarmOpen, setIsAddAlarmOpen] = useState(false);
  const [editingAlarmId, setEditingAlarmId] = useState<string | null>(null);
  const [alarmTime, setAlarmTime] = useState('07:00');
  const [alarmLabel, setAlarmLabel] = useState('');
  const [alarmDays, setAlarmDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [alarmSound, setAlarmSound] = useState<BuiltinAlarmSound>('twin_bell');
  const [customTrackName, setCustomTrackName] = useState<string>('');
  const [customDataUrl, setCustomDataUrl] = useState<string>('');
  const [alarmVibrate, setAlarmVibrate] = useState(true);
  const [alarmSnooze, setAlarmSnooze] = useState(10);
  const [isUploadingMusic, setIsUploadingMusic] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Prevent background page from scrolling when Add/Edit Alarm modal is open
  useEffect(() => {
    if (isAddAlarmOpen) {
      lockBodyScroll();
      return () => {
        unlockBodyScroll();
      };
    }
  }, [isAddAlarmOpen]);

  // Keep alarms synchronized if native AlarmReceiver or widget modifies them
  useEffect(() => {
    const handleAlarmsUpdated = async () => {
      try {
        const nativeAlarms = await getAlarmsFromNative();
        if (nativeAlarms && nativeAlarms.length > 0) {
          setAlarms(nativeAlarms);
          saveStoredAlarms(nativeAlarms);
        } else {
          setAlarms(getStoredAlarms());
        }
      } catch (_) {
        setAlarms(getStoredAlarms());
      }
    };
    window.addEventListener('alarms-updated', handleAlarmsUpdated);
    return () => window.removeEventListener('alarms-updated', handleAlarmsUpdated);
  }, []);

  const isFirstMountRef = useRef(true);
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    saveStoredAlarms(alarms);
    syncAlarmsToNative(alarms);
  }, [alarms]);

  useEffect(() => {
    const handleFocusSync = () => {
      refreshPermissions();
      syncAlarmsToNative(alarms);
    };
    window.addEventListener('focus', handleFocusSync);
    window.addEventListener('permissions-updated', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      window.removeEventListener('permissions-updated', handleFocusSync);
    };
  }, [alarms]);

  useEffect(() => {
    getAllCustomAudioTracks().then((tracks) => setSavedTracks(tracks));
  }, []);

  // Stop audio on unmount or tab switch
  useEffect(() => {
    return () => {
      audioAlerts.stopCurrentAlarm();
    };
  }, [activeSubTab]);

  const ensureAlarmPermissions = async () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const perms = await checkAllStartupPermissionsNative();
      if (!perms.exactAlarm) {
        await requestExactAlarmPermissionNative();
        return;
      }
      if (!perms.notifications) {
        await requestNotificationPermissionNative();
        return;
      }
      if (!perms.batteryExempt) {
        await requestBatteryOptimizationExemptionNative();
        return;
      }
      if (!perms.overlay) {
        await requestOverlayPermissionNative();
        return;
      }
      if (perms.fullScreenIntent === false) {
        await requestFullScreenIntentPermissionNative();
        return;
      }
    } catch (e) {
      console.debug('Alarm permissions check notice:', e);
    }
  };

  const handleToggleAlarm = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const alarm = alarms.find((a) => a.id === id);
    if (alarm && !alarm.isEnabled) {
      ensureAlarmPermissions();
      if (!batteryExempt) {
        window.dispatchEvent(new CustomEvent('app-toast', {
          detail: {
            id: `autostart-tip-${Date.now()}`,
            type: 'info',
            title: '⚠️ Ensure Alarm Rings Overnight',
            description: deviceManufacturer ? `Remember to enable Autostart in your ${deviceManufacturer} settings.` : 'Enable Autostart to ensure alarms ring overnight.',
          }
        }));
      }
    }
    const updated = alarms.map((a) => (a.id === id ? { ...a, isEnabled: !a.isEnabled } : a));
    setAlarms(updated);
    saveStoredAlarms(updated);
    syncAlarmsToNative(updated);
  };

  const handleDeleteAlarm = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    audioAlerts.stopCurrentAlarm();
    setPlayingAlarmSoundId(null);
    const updated = alarms.filter((a) => a.id !== id);
    setAlarms(updated);
    saveStoredAlarms(updated);
    syncAlarmsToNative(updated);
    if (expandedAlarmId === id) setExpandedAlarmId(null);
  };

  const openAddAlarm = () => {
    audioAlerts.stopCurrentAlarm();
    setPlayingAlarmSoundId(null);
    setEditingAlarmId(null);

    // Automatically initialize with a future time (5 minutes ahead) so saving immediately never schedules for tomorrow
    const in5Min = new Date(Date.now() + 5 * 60 * 1000);
    const defaultHours = String(in5Min.getHours()).padStart(2, '0');
    const defaultMinutes = String(in5Min.getMinutes()).padStart(2, '0');
    setAlarmTime(`${defaultHours}:${defaultMinutes}`);

    setAlarmLabel('');
    setAlarmDays([0, 1, 2, 3, 4, 5, 6]);
    setAlarmSound('twin_bell');
    setCustomTrackName('');
    setCustomDataUrl('');
    setAlarmVibrate(true);
    setAlarmSnooze(10);
    setIsAddAlarmOpen(true);
  };

  const openEditAlarm = (alarm: AlarmItem) => {
    audioAlerts.stopCurrentAlarm();
    setPlayingAlarmSoundId(null);
    setEditingAlarmId(alarm.id);
    setAlarmTime(alarm.time);
    setAlarmLabel(alarm.label);
    setAlarmDays(alarm.days);
    setAlarmSound(alarm.soundType || 'twin_bell');
    setCustomTrackName(alarm.customTrackName || '');
    setCustomDataUrl(alarm.customDataUrl || '');
    setAlarmVibrate(alarm.vibrate !== false);
    setAlarmSnooze(alarm.snoozeMinutes || 10);
    setIsAddAlarmOpen(true);
  };

  const handleCustomAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingMusic(true);
      const saved = await saveCustomAudioTrack(file);
      setCustomTrackName(saved.name);
      setCustomDataUrl(saved.dataUrl);
      setAlarmSound('custom_music');
      const all = await getAllCustomAudioTracks();
      setSavedTracks(all);
      // Play brief test of uploaded song
      audioAlerts.playAlarm('custom_music', saved.dataUrl, 'modal-preview');
      setPlayingAlarmSoundId('modal-preview');
    } catch (err) {
      console.warn('Failed to load custom audio file:', err);
    } finally {
      setIsUploadingMusic(false);
    }
  };

  const handleToggleSoundPreview = (soundType: BuiltinAlarmSound, dataUrl?: string, previewId?: string) => {
    const targetId = previewId || soundType;
    if (audioAlerts.isPlaying() && playingAlarmSoundId === targetId) {
      audioAlerts.stopCurrentAlarm();
      setPlayingAlarmSoundId(null);
    } else {
      audioAlerts.playAlarm(soundType, dataUrl || customDataUrl, targetId);
      setPlayingAlarmSoundId(targetId);
    }
  };

  const handleSaveAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    audioAlerts.stopCurrentAlarm();
    setPlayingAlarmSoundId(null);
    ensureAlarmPermissions();

    let updated: AlarmItem[];
    if (editingAlarmId) {
      // Update existing alarm (always re-enable on save)
      updated = alarms.map((a) =>
        a.id === editingAlarmId
          ? {
              ...a,
              time: alarmTime,
              label: alarmLabel.trim() || 'Alarm',
              days: alarmDays,
              isEnabled: true,
              soundType: alarmSound,
              customTrackName: alarmSound === 'custom_music' ? customTrackName : undefined,
              customDataUrl: alarmSound === 'custom_music' ? customDataUrl : undefined,
              vibrate: alarmVibrate,
              snoozeMinutes: alarmSnooze,
            }
          : a
      );
    } else {
      // Add new alarm
      const item: AlarmItem = {
        id: `alarm-${Date.now()}`,
        time: alarmTime,
        label: alarmLabel.trim() || 'Alarm',
        days: alarmDays,
        isEnabled: true,
        soundType: alarmSound,
        customTrackName: alarmSound === 'custom_music' ? customTrackName : undefined,
        customDataUrl: alarmSound === 'custom_music' ? customDataUrl : undefined,
        vibrate: alarmVibrate,
        snoozeMinutes: alarmSnooze,
      };
      updated = [item, ...alarms];
    }
    setAlarms(updated);
    saveStoredAlarms(updated);
    syncAlarmsToNative(updated);
    setIsAddAlarmOpen(false);
  };

  const toggleDaySelection = (dayIdx: number) => {
    if (alarmDays.includes(dayIdx)) {
      setAlarmDays(alarmDays.filter((d) => d !== dayIdx));
    } else {
      setAlarmDays([...alarmDays, dayIdx].sort());
    }
  };

  const selectQuickDays = (type: 'all' | 'weekdays' | 'weekends' | 'once') => {
    if (type === 'all') setAlarmDays([0, 1, 2, 3, 4, 5, 6]);
    else if (type === 'weekdays') setAlarmDays([1, 2, 3, 4, 5]);
    else if (type === 'weekends') setAlarmDays([0, 6]);
    else if (type === 'once') setAlarmDays([]);
  };

  const nextEarliestAlarm = useMemo(() => {
    const enabled = alarms.filter((a) => a.isEnabled);
    if (enabled.length === 0) return null;
    let earliest: { alarm: AlarmItem; details: ReturnType<typeof getNextActiveAlarmDetails> } | null = null;
    for (const a of enabled) {
      const details = getNextActiveAlarmDetails(a);
      if (!earliest || details.diffMs < earliest.details.diffMs) {
        earliest = { alarm: a, details };
      }
    }
    return earliest;
  }, [alarms]);

  const handleQuickNapAlarm = (minutes: number, label: string) => {
    ensureAlarmPermissions();
    const target = new Date(Date.now() + minutes * 60000);
    const h = target.getHours().toString().padStart(2, '0');
    const m = target.getMinutes().toString().padStart(2, '0');
    const newAlarm: AlarmItem = {
      id: `alarm-nap-${Date.now()}`,
      time: `${h}:${m}`,
      label,
      days: [], // One-off ring
      isEnabled: true,
      soundType: 'digital_siren',
      vibrate: true,
      snoozeMinutes: 5,
    };
    const updated = [newAlarm, ...alarms];
    setAlarms(updated);
    saveStoredAlarms(updated);
    syncAlarmsToNative(updated);
    window.dispatchEvent(
      new CustomEvent('app-toast', {
        detail: {
          id: `nap-${Date.now()}`,
          type: 'success',
          title: `⏰ ${label} Set for ${h}:${m}`,
          description: `Alarm rings in ${minutes} minutes with on-screen pop-up alert.`,
        },
      })
    );
  };

  // --------------------------------------------------------------------------
  // 2. WORLD CLOCK STATE
  // --------------------------------------------------------------------------
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    if (activeSubTab !== 'world') return;
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, [activeSubTab]);

  const formatCityTime = (timeZone: string) => {
    try {
      const timeStr = currentTime.toLocaleTimeString('en-US', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      const dateStr = currentTime.toLocaleDateString('en-US', {
        timeZone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      return { timeStr, dateStr };
    } catch {
      return { timeStr: '--:--', dateStr: '' };
    }
  };

  // --------------------------------------------------------------------------
  // 3. STOPWATCH STATE
  // --------------------------------------------------------------------------
  const [isStopwatchRunning, setIsStopwatchRunning] = useState(false);
  const [stopwatchElapsedMs, setStopwatchElapsedMs] = useState(0);
  const [laps, setLaps] = useState<LapTime[]>([]);
  const stopwatchStartTimeRef = useRef<number>(0);
  const stopwatchElapsedBeforeRef = useRef<number>(0);
  const stopwatchIntervalRef = useRef<any>(null);

  const startStopwatch = () => {
    setIsStopwatchRunning(true);
    stopwatchStartTimeRef.current = performance.now();
    stopwatchIntervalRef.current = setInterval(() => {
      const now = performance.now();
      const currentDelta = now - stopwatchStartTimeRef.current;
      setStopwatchElapsedMs(stopwatchElapsedBeforeRef.current + currentDelta);
    }, 25);
  };

  const pauseStopwatch = () => {
    setIsStopwatchRunning(false);
    if (stopwatchIntervalRef.current) clearInterval(stopwatchIntervalRef.current);
    stopwatchElapsedBeforeRef.current = stopwatchElapsedMs;
  };

  const resetStopwatch = () => {
    setIsStopwatchRunning(false);
    if (stopwatchIntervalRef.current) clearInterval(stopwatchIntervalRef.current);
    stopwatchElapsedBeforeRef.current = 0;
    setStopwatchElapsedMs(0);
    setLaps([]);
  };

  const recordLap = () => {
    if (!isStopwatchRunning && stopwatchElapsedMs === 0) return;
    const prevTotal = laps.length > 0 ? laps[0].totalTimeMs : 0;
    const lapDuration = stopwatchElapsedMs - prevTotal;
    const newLap: LapTime = {
      lapNumber: laps.length + 1,
      lapDurationMs: lapDuration,
      totalTimeMs: stopwatchElapsedMs,
    };
    setLaps([newLap, ...laps]);
  };

  useEffect(() => {
    return () => {
      if (stopwatchIntervalRef.current) clearInterval(stopwatchIntervalRef.current);
    };
  }, []);

  const swFormatted = formatStopwatchTime(stopwatchElapsedMs);

  // --------------------------------------------------------------------------
  // 4. TIMER STATE
  // --------------------------------------------------------------------------
  const [timerHours, setTimerHours] = useState(0);
  const [timerMinutes, setTimerMinutes] = useState(5);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(300);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const timerIntervalRef = useRef<any>(null);
  const timerTargetEndTimeRef = useRef<number>(0);
  const focusTargetEndTimeRef = useRef<number>(0);

  const startTimer = () => {
    if (Capacitor.isNativePlatform()) {
      checkAllStartupPermissionsNative().then((perms) => {
        if (!perms.exactAlarm) requestExactAlarmPermissionNative();
        if (!perms.notifications) requestNotificationPermissionNative();
      }).catch(() => {});
    }
    let targetSec = timerSecondsLeft;
    if (!isTimerActive) {
      const totalSec = timerHours * 3600 + timerMinutes * 60 + timerSeconds;
      if (totalSec <= 0) return;
      setTimerSecondsLeft(totalSec);
      setIsTimerActive(true);
      targetSec = totalSec;
    }
    timerTargetEndTimeRef.current = Date.now() + targetSec * 1000;
    setIsTimerRunning(true);
    scheduleTimerAlarmToNative(targetSec, 'Countdown Timer Finished!', 'countdown_timer');
  };

  const pauseTimer = () => {
    setIsTimerRunning(false);
    cancelTimerAlarmFromNative('countdown_timer');
  };

  const resetTimer = () => {
    setIsTimerRunning(false);
    setIsTimerActive(false);
    timerTargetEndTimeRef.current = 0;
    cancelTimerAlarmFromNative('countdown_timer');
    const totalSec = timerHours * 3600 + timerMinutes * 60 + timerSeconds;
    setTimerSecondsLeft(totalSec > 0 ? totalSec : 300);
  };

  const handleSelectTimerPreset = (mins: number) => {
    if (isTimerRunning) return; // Prevent accidental interruption during active countdown
    if (isTimerActive && timerSecondsLeft > 0) {
      if (!window.confirm(`A timer is paused with ${displayTimerMins}m ${displayTimerSecs}s remaining. Reset to ${mins} minutes?`)) {
        return;
      }
    }
    setTimerHours(0);
    setTimerMinutes(mins);
    setTimerSeconds(0);
    setTimerSecondsLeft(mins * 60);
    timerTargetEndTimeRef.current = 0;
    setIsTimerActive(false);
    setIsTimerRunning(false);
    cancelTimerAlarmFromNative('countdown_timer');
  };

  const addTimerSeconds = (sec: number) => {
    setTimerSecondsLeft((prev) => {
      const next = prev + sec;
      timerTargetEndTimeRef.current = Date.now() + next * 1000;
      scheduleTimerAlarmToNative(next, 'Countdown Timer Finished!', 'countdown_timer');
      return next;
    });
  };

  useEffect(() => {
    if (isTimerRunning) {
      timerIntervalRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.round((timerTargetEndTimeRef.current - Date.now()) / 1000));
        if (remaining <= 0) {
          clearInterval(timerIntervalRef.current);
          setIsTimerRunning(false);
          setIsTimerActive(false);
          setTimerSecondsLeft(0);
          cancelTimerAlarmFromNative('countdown_timer');
          audioAlerts.playAlarm('digital_siren');
          window.dispatchEvent(
            new CustomEvent('app-toast', {
              detail: {
                id: `timer-alert-${Date.now()}`,
                type: 'success',
                title: '⏰ Timer Finished!',
                description: 'Your countdown timer has reached zero.',
              },
            })
          );
        } else {
          setTimerSecondsLeft(remaining);
        }
      }, 1000);
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isTimerRunning]);

  const displayTimerHours = Math.floor(timerSecondsLeft / 3600);
  const displayTimerMins = Math.floor((timerSecondsLeft % 3600) / 60);
  const displayTimerSecs = timerSecondsLeft % 60;

  // --------------------------------------------------------------------------
  // 4b. FOCUS SESSION & PRODUCTIVITY HUB (Deep Work, Breaks & Audio Ambience)
  // --------------------------------------------------------------------------
  const [timerMode, setTimerMode] = useState<'timer' | 'focus'>('timer');
  const [focusCycleType, setFocusCycleType] = useState<'work' | 'short_break' | 'long_break'>('work');
  const [focusTaskGoal, setFocusTaskGoal] = useState<string>(() => {
    return localStorage.getItem('focus_task_goal') || 'Deep Work';
  });
  const [focusDurationMins, setFocusDurationMins] = useState<number>(() => {
    const saved = localStorage.getItem('focus_session_duration_mins');
    return saved ? parseInt(saved, 10) : 25;
  });
  const [focusSecondsLeft, setFocusSecondsLeft] = useState<number>(() => {
    const saved = localStorage.getItem('focus_session_duration_mins');
    const mins = saved ? parseInt(saved, 10) : 25;
    return mins * 60;
  });
  const [isFocusRunning, setIsFocusRunning] = useState<boolean>(false);
  const [isFocusZenOpen, setIsFocusZenOpen] = useState<boolean>(false);
  const [ambientSound, setAmbientSound] = useState<'none' | 'rain' | 'whitenoise' | 'binaural'>(() => {
    return (localStorage.getItem('focus_ambient_sound') as any) || 'none';
  });

  const [focusStats, setFocusStats] = useState<{ date: string; sessions: number; totalMinutes: number }>(() => {
    try {
      const todayStr = toLocalISODate();
      const raw = localStorage.getItem('focus_stats_today');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === todayStr) return parsed;
      }
      return { date: todayStr, sessions: 0, totalMinutes: 0 };
    } catch {
      return { date: toLocalISODate(), sessions: 0, totalMinutes: 0 };
    }
  });

  const [vipCallers, setVipCallers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('focus_vip_callers');
      return saved ? JSON.parse(saved) : ['Mom', 'Emergency'];
    } catch {
      return ['Mom', 'Emergency'];
    }
  });
  const [newCallerInput, setNewCallerInput] = useState<string>('');

  // Intercept back gesture / hardware button to dismiss open Zen screen or alarm edit modal
  useEffect(() => {
    const handleSubViewBack = (e: any) => {
      if (!isActive) return;
      if (e.detail?.activeModule && e.detail.activeModule !== 'clock') return;
      if (isFocusZenOpen) {
        e.preventDefault();
        setIsFocusZenOpen(false);
      } else if (isAddAlarmOpen) {
        e.preventDefault();
        setIsAddAlarmOpen(false);
        setEditingAlarmId(null);
      }
    };
    window.addEventListener('app-subview-back', handleSubViewBack);
    return () => window.removeEventListener('app-subview-back', handleSubViewBack);
  }, [isFocusZenOpen, isAddAlarmOpen]);

  // Handle deep link into Timer / Focus mode (#clock?subtab=timer&mode=focus)
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      if (hash.includes('subtab=timer')) {
        setActiveSubTab('timer');
      }
      if (hash.includes('mode=focus')) {
        setActiveSubTab('timer');
        setTimerMode('focus');
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  useEffect(() => {
    localStorage.setItem('focus_vip_callers', JSON.stringify(vipCallers));
  }, [vipCallers]);

  useEffect(() => {
    localStorage.setItem('focus_session_duration_mins', focusDurationMins.toString());
  }, [focusDurationMins]);

  useEffect(() => {
    localStorage.setItem('focus_task_goal', focusTaskGoal);
  }, [focusTaskGoal]);

  useEffect(() => {
    let interval: any;
    if (isFocusRunning) {
      interval = setInterval(() => {
        const remaining = Math.max(0, Math.round((focusTargetEndTimeRef.current - Date.now()) / 1000));
        if (remaining <= 0) {
          clearInterval(interval);
          setIsFocusRunning(false);
          audioAlerts.stopAmbientFocus();
          cancelTimerAlarmFromNative('focus_session');
          syncPomodoroToNative({ secondsLeft: 0, isRunning: false, mode: focusCycleType === 'work' ? 'work' : 'break' });
          if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);

          if (focusCycleType === 'work') {
            audioAlerts.playPomodoroComplete();
            const todayStr = toLocalISODate();
            setFocusStats((prevStats) => {
              const updated = {
                date: todayStr,
                sessions: (prevStats.date === todayStr ? prevStats.sessions : 0) + 1,
                totalMinutes: (prevStats.date === todayStr ? prevStats.totalMinutes : 0) + focusDurationMins,
              };
              try {
                localStorage.setItem('focus_stats_today', JSON.stringify(updated));
              } catch (_) {}
              return updated;
            });

            window.dispatchEvent(
              new CustomEvent('app-toast', {
                detail: {
                  id: `focus-complete-${Date.now()}`,
                  type: 'success',
                  title: '🎉 Focus Session Finished!',
                  description: `Great job on "${focusTaskGoal}"! Time for a refreshing 5-min break.`,
                },
              })
            );
            setFocusCycleType('short_break');
            setFocusDurationMins(5);
            setFocusSecondsLeft(5 * 60);
          } else {
            audioAlerts.playBreakBell();
            window.dispatchEvent(
              new CustomEvent('app-toast', {
                detail: {
                  id: `break-complete-${Date.now()}`,
                  type: 'info',
                  title: '☕ Break Complete!',
                  description: 'Ready to dive into your next focused session?',
                },
              })
            );
            setFocusCycleType('work');
            setFocusDurationMins(25);
            setFocusSecondsLeft(25 * 60);
          }
        } else {
          setFocusSecondsLeft(remaining);
          if (remaining % 15 === 0) {
            syncPomodoroToNative({ secondsLeft: remaining, isRunning: true, mode: focusCycleType === 'work' ? 'work' : 'break' });
          }
        }
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isFocusRunning, focusCycleType, focusDurationMins, focusTaskGoal]);

  // Wall-clock recovery: instantly snaps timers to accurate seconds on device unlock or tab focus
  useEffect(() => {
    const syncTimersOnWake = () => {
      if (isTimerRunning && timerTargetEndTimeRef.current > 0) {
        const remaining = Math.max(0, Math.round((timerTargetEndTimeRef.current - Date.now()) / 1000));
        setTimerSecondsLeft(remaining);
      }
      if (isFocusRunning && focusTargetEndTimeRef.current > 0) {
        const remaining = Math.max(0, Math.round((focusTargetEndTimeRef.current - Date.now()) / 1000));
        setFocusSecondsLeft(remaining);
      }
    };
    window.addEventListener('focus', syncTimersOnWake);
    document.addEventListener('visibilitychange', syncTimersOnWake);
    return () => {
      window.removeEventListener('focus', syncTimersOnWake);
      document.removeEventListener('visibilitychange', syncTimersOnWake);
    };
  }, [isTimerRunning, isFocusRunning]);

  const handleSelectCycle = (cycle: 'work' | 'short_break' | 'long_break') => {
    if (isFocusRunning) {
      if (!window.confirm('A focus timer is actively running. Switch mode?')) return;
      audioAlerts.stopAmbientFocus();
      setIsFocusRunning(false);
      cancelTimerAlarmFromNative('focus_session');
    }
    setFocusCycleType(cycle);
    const defaultMins = cycle === 'work' ? 25 : cycle === 'short_break' ? 5 : 15;
    setFocusDurationMins(defaultMins);
    setFocusSecondsLeft(defaultMins * 60);
  };

  const handleSelectFocusMins = (mins: number) => {
    if (isFocusRunning) return;
    setFocusDurationMins(mins);
    setFocusSecondsLeft(mins * 60);
  };

  const handleToggleAmbient = (sound: 'none' | 'rain' | 'whitenoise' | 'binaural') => {
    setAmbientSound(sound);
    try {
      localStorage.setItem('focus_ambient_sound', sound);
    } catch (_) {}
    if (isFocusRunning) {
      if (sound === 'none') {
        audioAlerts.stopAmbientFocus();
      } else {
        audioAlerts.playAmbientFocus(sound);
      }
    }
  };

  const startFocusSession = () => {
    if (Capacitor.isNativePlatform()) {
      checkAllStartupPermissionsNative().then((perms) => {
        if (!perms.exactAlarm) requestExactAlarmPermissionNative();
        if (!perms.notifications) requestNotificationPermissionNative();
      }).catch(() => {});
    }
    let secs = focusSecondsLeft;
    if (secs <= 0) {
      secs = focusDurationMins * 60;
      setFocusSecondsLeft(secs);
    }
    focusTargetEndTimeRef.current = Date.now() + secs * 1000;
    setIsFocusRunning(true);
    setIsFocusZenOpen(true);
    if (ambientSound !== 'none') {
      audioAlerts.playAmbientFocus(ambientSound);
    }
    scheduleTimerAlarmToNative(secs, focusCycleType === 'work' ? `Focus Session Finished: ${focusTaskGoal}` : 'Break Finished!', 'focus_session');
    syncPomodoroToNative({ secondsLeft: secs, isRunning: true, mode: focusCycleType === 'work' ? 'work' : 'break' });
    window.dispatchEvent(
      new CustomEvent('app-toast', {
        detail: {
          id: `focus-start-${Date.now()}`,
          type: 'success',
          title: focusCycleType === 'work' ? `🎯 Focusing: ${focusTaskGoal}` : '☕ Break Active',
          description: focusCycleType === 'work'
            ? `Notifications silenced. Allowed ${vipCallers.length} VIP callers.`
            : 'Relax your eyes, stretch, and take a breather!',
        },
      })
    );
  };

  const pauseFocusSession = () => {
    setIsFocusRunning(false);
    audioAlerts.stopAmbientFocus();
    cancelTimerAlarmFromNative('focus_session');
    syncPomodoroToNative({ secondsLeft: focusSecondsLeft, isRunning: false, mode: focusCycleType === 'work' ? 'work' : 'break' });
  };

  const resumeFocusSession = () => {
    focusTargetEndTimeRef.current = Date.now() + focusSecondsLeft * 1000;
    setIsFocusRunning(true);
    if (ambientSound !== 'none') {
      audioAlerts.playAmbientFocus(ambientSound);
    }
    scheduleTimerAlarmToNative(focusSecondsLeft, focusCycleType === 'work' ? `Focus Session Finished: ${focusTaskGoal}` : 'Break Finished!', 'focus_session');
    syncPomodoroToNative({ secondsLeft: focusSecondsLeft, isRunning: true, mode: focusCycleType === 'work' ? 'work' : 'break' });
  };

  const stopFocusSession = () => {
    setIsFocusRunning(false);
    setIsFocusZenOpen(false);
    focusTargetEndTimeRef.current = 0;
    audioAlerts.stopAmbientFocus();
    cancelTimerAlarmFromNative('focus_session');
    setFocusSecondsLeft(focusDurationMins * 60);
    syncPomodoroToNative({ secondsLeft: focusDurationMins * 60, isRunning: false, mode: focusCycleType === 'work' ? 'work' : 'break' });
  };

  const handleAddVipCaller = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newCallerInput.trim();
    if (!val) return;
    if (!vipCallers.includes(val)) {
      setVipCallers([...vipCallers, val]);
    }
    setNewCallerInput('');
  };

  const handleRemoveVipCaller = (name: string) => {
    setVipCallers(vipCallers.filter((c) => c !== name));
  };

  const focusHours = Math.floor(focusSecondsLeft / 3600);
  const focusMins = Math.floor((focusSecondsLeft % 3600) / 60);
  const focusSecs = focusSecondsLeft % 60;
  const focusTimeStr =
    focusHours > 0
      ? `${formatTimeDigits(focusHours)}:${formatTimeDigits(focusMins)}:${formatTimeDigits(focusSecs)}`
      : `${formatTimeDigits(focusMins)}:${formatTimeDigits(focusSecs)}`;

  const totalFocusSecs = Math.max(1, (focusDurationMins || 25) * 60);
  const focusProgressPercent = Math.min(100, Math.max(0, Math.round(((totalFocusSecs - focusSecondsLeft) / totalFocusSecs) * 100)));

  const requestAllAlarmPermissions = async () => {
    if ('Notification' in window) {
      try {
        await Notification.requestPermission();
      } catch {}
    }
    if (!overlayGranted) {
      await requestOverlayPermissionNative();
    }
    if (!exactAlarmGranted) {
      await requestExactAlarmPermissionNative();
    }
    refreshPermissions();
  };

  return (
    <div className="space-y-4 pb-24 max-w-2xl mx-auto select-none">

      {/* Sub-Tab Navigation Header */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-3xl liquid-glass-dock liquid-specular shadow-sm">
        <button
          type="button"
          onClick={() => setActiveSubTab('alarm')}
          className={`py-2.5 px-2 rounded-2xl text-xs font-bold transition-all duration-100 flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
            activeSubTab === 'alarm'
              ? 'liquid-glass-accent shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/30 dark:hover:bg-slate-800/40'
          }`}
        >
          <AlarmClock className="w-4 h-4 shrink-0" />
          <span>Alarm</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('world')}
          className={`py-2.5 px-2 rounded-2xl text-xs font-bold transition-all duration-100 flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
            activeSubTab === 'world'
              ? 'liquid-glass-accent shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/30 dark:hover:bg-slate-800/40'
          }`}
        >
          <Globe className="w-4 h-4 shrink-0" />
          <span>World</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('stopwatch')}
          className={`py-2.5 px-2 rounded-2xl text-xs font-bold transition-all duration-100 flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
            activeSubTab === 'stopwatch'
              ? 'liquid-glass-accent shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/30 dark:hover:bg-slate-800/40'
          }`}
        >
          <ClockIcon className="w-4 h-4 shrink-0" />
          <span>Stopwatch</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('timer')}
          className={`py-2.5 px-2 rounded-2xl text-xs font-bold transition-all duration-100 flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
            activeSubTab === 'timer'
              ? 'liquid-glass-accent shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/30 dark:hover:bg-slate-800/40'
          }`}
        >
          <Timer className="w-4 h-4 shrink-0" />
          <span>Timer</span>
        </button>
      </div>

      {/* 1. ALARMS VIEW */}
      {activeSubTab === 'alarm' && (
        <div className="space-y-4 animate-fade-in">
          {/* Hero Next Ringing Alarm Card or Quick Presets Banner */}
          {nextEarliestAlarm ? (
            <div className="p-4 sm:p-5 rounded-3xl liquid-glass liquid-specular border border-black/10 dark:border-white/10 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl liquid-glass-accent text-slate-900 dark:text-slate-100 flex items-center justify-center shadow-sm shrink-0">
                  <AlarmClock className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-black/10 dark:border-white/10">
                      Next Alarm
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {nextEarliestAlarm.details.isToday ? 'Today' : nextEarliestAlarm.details.isTomorrow ? 'Tomorrow' : 'Scheduled'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-3xl font-black text-slate-900 dark:text-slate-100 font-mono tracking-tight">
                      {nextEarliestAlarm.details.time12.time}
                    </span>
                    <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 text-slate-800 dark:text-slate-200 border border-black/10 dark:border-white/10">
                      {nextEarliestAlarm.details.time12.period}
                    </span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate max-w-[150px]">
                      • {nextEarliestAlarm.alarm.label || 'Alarm'}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Rings {nextEarliestAlarm.details.text}
                  </p>
                </div>
              </div>

              {/* Status Indicator */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                  ● Scheduled
                </span>
              </div>
            </div>
          ) : null}

          {/* Overnight Reliability & Battery Optimization Banner (Shown if unexempted or exact alarms missing) */}
          {Capacitor.isNativePlatform() && (!batteryExempt || !exactAlarmGranted) && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-500 shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                    Ensure Alarms Ring Overnight When Screen is Off
                  </h4>
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-tight mt-0.5">
                    {!exactAlarmGranted
                      ? "Exact Alarms permission is required so Android wakes up your phone at the exact scheduled minute."
                      : "Allow Unrestricted battery and enable Autostart so deep sleep mode doesn't silence alarms while you sleep."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                {!exactAlarmGranted && (
                  <button
                    type="button"
                    onClick={async () => {
                      await requestExactAlarmPermissionNative();
                      setTimeout(refreshPermissions, 500);
                      setTimeout(refreshPermissions, 1500);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition active:scale-95 cursor-pointer shadow-sm"
                  >
                    Allow Exact Alarms
                  </button>
                )}
                {!batteryExempt && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await openAutoStartSettingsNative();
                        window.dispatchEvent(new CustomEvent('app-toast', {
                          detail: {
                            id: `autostart-${Date.now()}`,
                            type: 'info',
                            title: '🚀 Background Autostart Settings',
                            description: 'Enable Autostart & background activity to guarantee alarms fire after hours of inactivity.',
                          }
                        }));
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition active:scale-95 cursor-pointer shadow-sm"
                    >
                      {deviceManufacturer ? `Open ${deviceManufacturer} Autostart` : 'Open Autostart Screen'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await requestBatteryOptimizationExemptionNative();
                        await requestExactAlarmPermissionNative();
                        setTimeout(refreshPermissions, 400);
                        setTimeout(refreshPermissions, 1200);
                        setTimeout(refreshPermissions, 2500);
                        window.dispatchEvent(new CustomEvent('app-toast', {
                          detail: {
                            id: `opt-${Date.now()}`,
                            type: 'success',
                            title: '⚡ Battery Optimization Settings Opened',
                            description: 'Select "Unrestricted" or "Don\'t optimize" for nTools.',
                          }
                        }));
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition active:scale-95 shadow-sm cursor-pointer"
                    >
                      Allow Unrestricted
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Notification Permission Banner for 15m Pre-Alarm & Lockscreen Controls */}
          {Capacitor.isNativePlatform() && !notificationGranted && (
            <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-xl bg-blue-500/20 text-blue-500 shrink-0 mt-0.5">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200">
                    Enable Notification Warnings &amp; Controls
                  </h4>
                  <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80 leading-tight mt-0.5">
                    Allow notifications to receive 15-minute pre-alarm heads-up warnings and dismiss or snooze alarms directly from your lockscreen and notification bar.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await requestNotificationPermissionNative();
                    setTimeout(refreshPermissions, 300);
                    setTimeout(refreshPermissions, 1000);
                    setTimeout(refreshPermissions, 2500);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-[11px] font-bold transition active:scale-95 shadow-sm cursor-pointer"
                >
                  Enable
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await openNotificationSettingsNative();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-[11px] font-bold transition active:scale-95 border border-black/10 dark:border-white/10 cursor-pointer"
                >
                  Settings
                </button>
              </div>
            </div>
          )}

          {/* Section Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 tracking-tight">
                Alarms
              </h3>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-black/10 dark:border-white/10">
                {alarms.filter((a) => a.isEnabled).length} active of {alarms.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {Capacitor.isNativePlatform() && (
                <button
                  type="button"
                  onClick={async () => {
                    await openAutoStartSettingsNative();
                    window.dispatchEvent(
                      new CustomEvent('app-toast', {
                        detail: {
                          id: `autostart-guide-${Date.now()}`,
                          type: 'info',
                          title: '⚡ Background & Autostart Settings',
                          description: deviceManufacturer
                            ? `Ensure Autostart is allowed in ${deviceManufacturer} settings for alarms to wake your phone overnight.`
                            : 'Ensure Autostart is allowed for alarms to wake your phone overnight.',
                        },
                      })
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/25 text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                  title="Configure background autostart & battery settings"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Autostart</span>
                </button>
              )}
              <button
                type="button"
                onClick={openAddAlarm}
                className="px-4 py-2 rounded-2xl liquid-glass-accent text-xs font-black flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Add Alarm</span>
              </button>
            </div>
          </div>

          {/* Alarm Items List */}
          <div className="space-y-3">
            {alarms.length === 0 ? (
              <div className="text-center py-12 rounded-3xl liquid-glass-card liquid-specular border border-slate-200/60 dark:border-slate-800/60 p-6 space-y-3">
                <AlarmClock className="w-10 h-10 mx-auto text-slate-400 stroke-[1.5]" />
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Alarms Set</h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Tap "+ Add Alarm" or choose a quick nap above to create an alarm with custom music and native pop-up ringing.
                </p>
              </div>
            ) : (
              alarms.map((alarm) => {
                const isExpanded = expandedAlarmId === alarm.id;
                const isThisPlaying = audioAlerts.isPlaying() && playingAlarmSoundId === alarm.id;
                const soundName =
                  alarm.soundType === 'custom_music'
                    ? alarm.customTrackName || 'Custom Song'
                    : BUILTIN_ALARM_SOUNDS.find((s) => s.id === alarm.soundType)?.name || 'Twin Bell Alarm';
                const time12 = formatAlarmTime12h(alarm.time);
                const nextInfo = getNextActiveAlarmDetails(alarm);

                return (
                  <div
                    key={alarm.id}
                    className={`rounded-3xl liquid-glass-card liquid-specular transition-all duration-200 overflow-hidden border ${
                      alarm.isEnabled
                        ? 'border-black/15 dark:border-white/20 shadow-sm'
                        : 'border-white/40 dark:border-white/10 opacity-70'
                    }`}
                  >
                    {/* Collapsed Header Card */}
                    <div
                      onClick={() => setExpandedAlarmId(isExpanded ? null : alarm.id)}
                      className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/20 dark:hover:bg-slate-800/20"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tight font-mono">
                            {time12.time}
                          </span>
                          <span
                            className="text-xs font-black px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-black/10 dark:border-white/10"
                          >
                            {time12.period}
                          </span>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate max-w-[140px]">
                            {alarm.label || 'Alarm'}
                          </span>
                        </div>

                        {/* Subtitle Countdown */}
                        <div className="mt-1">
                          {alarm.isEnabled ? (
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Rings {nextInfo.text} {nextInfo.isTomorrow ? '• Tomorrow' : nextInfo.isToday ? '• Today' : ''}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">
                              Alarm is turned off
                            </span>
                          )}
                        </div>

                        {/* Sound & Schedule Summary */}
                        <div className="flex items-center gap-1.5 mt-2 flex-wrap text-[10px]">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold border border-black/10 dark:border-white/10">
                            <Music className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
                            <span className="truncate max-w-[120px]">{soundName}</span>
                          </span>

                          <div className="flex items-center gap-1">
                            {DAYS_SHORT.map((day, idx) => (
                              <span
                                key={day}
                                className={`font-bold px-1.5 py-0.5 rounded-md ${
                                  alarm.days.includes(idx)
                                    ? 'bg-black/15 dark:bg-white/20 text-slate-900 dark:text-slate-100 border border-black/10 dark:border-white/10'
                                    : 'text-slate-400'
                                }`}
                              >
                                {day[0]}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Right Controls: Guaranteed Non-Overflowing Emerald Toggle + Expand */}
                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleToggleAlarm(alarm.id, e)}
                          className={`w-12 h-7 shrink-0 rounded-full transition-all duration-200 relative focus:outline-none cursor-pointer ${
                            alarm.isEnabled
                              ? 'bg-emerald-500 shadow-md shadow-emerald-500/35'
                              : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                          aria-label="Toggle alarm state"
                        >
                          <div
                            className={`w-5.5 h-5.5 rounded-full shadow-md bg-white transition-transform duration-200 absolute top-0.75 left-0.75 ${
                              alarm.isEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>

                        <div className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Detail & Customization Tray */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 border-t border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] space-y-3.5 animate-fade-in">
                        {/* Sound & Live Preview Bar */}
                        <div className="p-3 rounded-2xl liquid-glass-card border border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="p-2 rounded-xl bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 shrink-0">
                              <Volume2 className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                                Alarm Ringtone / Music
                              </span>
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate block">
                                {soundName}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleSoundPreview(
                                alarm.soundType || 'twin_bell',
                                alarm.customDataUrl,
                                alarm.id
                              );
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                              isThisPlaying
                                ? 'liquid-glass-accent shadow-md'
                                : 'liquid-glass-btn text-slate-900 dark:text-white shadow-sm'
                            }`}
                          >
                            {isThisPlaying ? (
                              <>
                                <Square className="w-3.5 h-3.5 fill-current" />
                                <span>Stop</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Test Sound</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Attribute Grid */}
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="p-2.5 rounded-2xl liquid-glass-card border border-black/10 dark:border-white/10 text-center">
                            <span className="text-[10px] text-slate-400 font-bold block">Vibration</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
                              {alarm.vibrate !== false ? 'Enabled' : 'Off'}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-2xl liquid-glass-card border border-black/10 dark:border-white/10 text-center">
                            <span className="text-[10px] text-slate-400 font-bold block">Snooze</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
                              {alarm.snoozeMinutes || 10} Mins
                            </span>
                          </div>

                          <div className="p-2.5 rounded-2xl liquid-glass-card border border-black/10 dark:border-white/10 text-center">
                            <span className="text-[10px] text-slate-400 font-bold block">Schedule</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
                              {alarm.days.length === 7
                                ? 'Everyday'
                                : alarm.days.length === 5 && !alarm.days.includes(0) && !alarm.days.includes(6)
                                ? 'Weekdays'
                                : alarm.days.length === 0
                                ? 'One-Time'
                                : `${alarm.days.length} Days`}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons: Edit & Delete */}
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => openEditAlarm(alarm)}
                            className="flex-1 py-2.5 rounded-2xl liquid-glass-btn hover:text-black dark:hover:text-white text-slate-800 dark:text-slate-200 font-bold text-xs active:scale-95 transition-all cursor-pointer"
                          >
                            Edit Sound &amp; Schedule
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDeleteAlarm(alarm.id, e)}
                            className="px-4 py-2.5 rounded-2xl liquid-glass-btn text-rose-600 hover:bg-rose-500/10 font-bold text-xs flex items-center gap-1.5 active:scale-95 transition-all shadow-sm cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Hidden File Input for Custom Audio Track Selection */}
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleCustomAudioUpload}
            className="hidden"
          />

          {/* Add / Edit Alarm Full Customization Modal — Centered, Sleek & Compact with True Viewport Portal */}
          {isAddAlarmOpen && typeof document !== 'undefined' && createPortal(
            <div
              className="fixed inset-0 z-[99999] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-4 overflow-hidden animate-fade-in touch-none"
              onClick={() => {
                audioAlerts.stopCurrentAlarm();
                setPlayingAlarmSoundId(null);
                setIsAddAlarmOpen(false);
              }}
              onTouchMove={(e) => {
                const target = e.target as HTMLElement | null;
                const scrollable = target?.closest('.overflow-y-auto');
                if (!scrollable) {
                  e.preventDefault();
                }
              }}
            >
              <form
                onSubmit={handleSaveAlarm}
                onClick={(e) => e.stopPropagation()}
                style={{ overscrollBehavior: 'contain', touchAction: 'pan-y' }}
                className="w-full max-w-sm liquid-glass liquid-specular rounded-3xl max-h-[85vh] sm:max-h-[88vh] flex flex-col shadow-2xl border border-white/60 dark:border-white/10 overflow-hidden relative m-auto my-auto animate-scale-up overscroll-contain"
              >
                {/* Header */}
                <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-black/10 dark:border-white/10 flex items-center justify-between shrink-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <AlarmClock className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                    <span>{editingAlarmId ? 'Edit Alarm' : 'Set Alarm'}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      audioAlerts.stopCurrentAlarm();
                      setPlayingAlarmSoundId(null);
                      setIsAddAlarmOpen(false);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Compact Modal Body */}
                <div
                  onTouchMove={(e) => e.stopPropagation()}
                  className="flex-1 overflow-y-auto px-4 py-3 sm:px-5 sm:py-4 space-y-3.5 overscroll-contain"
                  style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}
                >
                  {/* Time Picker */}
                  <div className="text-center">
                    <input
                      type="time"
                      value={alarmTime}
                      onChange={(e) => setAlarmTime(e.target.value)}
                      className="w-full text-center text-3xl sm:text-4xl font-mono font-black py-2.5 rounded-2xl liquid-glass-input liquid-specular text-slate-900 dark:text-slate-100 outline-none border border-black/10 dark:border-white/10"
                      required
                    />
                  </div>

                  {/* Alarm Name / Label + Quick Chips */}
                  <div>
                    <input
                      type="text"
                      placeholder="Alarm Name (e.g. Wake Up)"
                      value={alarmLabel}
                      onChange={(e) => setAlarmLabel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl liquid-glass-input text-xs font-bold text-slate-900 dark:text-slate-100 outline-none border border-black/10 dark:border-white/10 placeholder:text-slate-400"
                    />
                    <div className="flex flex-wrap items-center gap-1 pt-1.5">
                      {['☀️ Wake Up', '📚 Study', '💊 Medicine', '🏃 Workout', '💧 Water', '🌙 Bedtime'].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setAlarmLabel(chip)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold liquid-glass-btn text-slate-700 dark:text-slate-300 whitespace-nowrap hover:text-black dark:hover:text-white cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Repeat Days — Quick Selectors + 7 Pills */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5 text-[10.5px] font-bold text-slate-400">
                      <span>Repeat Schedule</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => selectQuickDays('all')}
                          className="text-[10px] text-slate-600 dark:text-slate-400 hover:underline font-bold cursor-pointer"
                        >
                          All
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => selectQuickDays('weekdays')}
                          className="text-[10px] text-slate-600 dark:text-slate-400 hover:underline font-bold cursor-pointer"
                        >
                          Weekdays
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => selectQuickDays('weekends')}
                          className="text-[10px] text-slate-600 dark:text-slate-400 hover:underline font-bold cursor-pointer"
                        >
                          Weekends
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => selectQuickDays('once')}
                          className="text-[10px] text-slate-600 dark:text-slate-400 hover:underline font-bold cursor-pointer"
                        >
                          Once
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between gap-1">
                      {DAYS_SHORT.map((day, idx) => (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDaySelection(idx)}
                          className={`flex-1 py-1.5 rounded-xl text-[10.5px] font-black transition cursor-pointer ${
                            alarmDays.includes(idx)
                              ? 'liquid-glass-accent shadow-sm'
                              : 'liquid-glass-btn text-slate-500'
                          }`}
                        >
                          {day[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ringtone Sound Selection (With Correct Sound IDs) */}
                  <div>
                    <label className="text-[10.5px] font-bold text-slate-400 block mb-1">
                      Alarm Sound &amp; Melody
                    </label>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={alarmSound}
                        onChange={(e) => {
                          const val = e.target.value as BuiltinAlarmSound;
                          setAlarmSound(val);
                          audioAlerts.stopCurrentAlarm();
                          setPlayingAlarmSoundId(null);
                        }}
                        className="flex-1 px-3 py-2 rounded-xl liquid-glass-input text-xs font-bold text-slate-900 dark:text-slate-100 outline-none border border-black/10 dark:border-white/10 cursor-pointer"
                      >
                        {BUILTIN_ALARM_SOUNDS.map((sound) => (
                          <option key={sound.id} value={sound.id}>
                            {sound.id === 'custom_music' && customTrackName
                              ? `🎵 ${customTrackName}`
                              : `${sound.name} (${sound.tag})`}
                          </option>
                        ))}
                      </select>

                      {/* Preview Button */}
                      <button
                        type="button"
                        onClick={() => {
                          if (alarmSound === 'custom_music') {
                            if (!customDataUrl) {
                              fileInputRef.current?.click();
                              return;
                            }
                            handleToggleSoundPreview('custom_music', customDataUrl, 'modal-preview');
                          } else {
                            handleToggleSoundPreview(alarmSound, undefined, 'modal-preview');
                          }
                        }}
                        className="p-2 rounded-xl liquid-glass-btn text-slate-900 dark:text-white transition active:scale-95 shrink-0 cursor-pointer"
                        title="Preview sound"
                      >
                        {playingAlarmSoundId === 'modal-preview' ? (
                          <Square className="w-4 h-4 fill-current text-rose-500" />
                        ) : (
                          <Play className="w-4 h-4 fill-current text-slate-700 dark:text-slate-300" />
                        )}
                      </button>

                      {/* Custom Upload Button */}
                      {alarmSound === 'custom_music' && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-2.5 py-2 rounded-xl liquid-glass-btn text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0 cursor-pointer"
                        >
                          {customDataUrl ? 'Change' : 'Upload'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Compact Vibrate & Snooze Settings */}
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setAlarmVibrate(!alarmVibrate)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-between cursor-pointer ${
                        alarmVibrate
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35 shadow-sm'
                          : 'liquid-glass-btn text-slate-500'
                      }`}
                    >
                      <span>Vibrate</span>
                      <span className="font-black">{alarmVibrate ? 'ON' : 'OFF'}</span>
                    </button>

                    <select
                      value={alarmSnooze}
                      onChange={(e) => setAlarmSnooze(Number(e.target.value))}
                      className="py-2 px-3 rounded-xl liquid-glass-input text-xs font-bold text-slate-900 dark:text-slate-100 outline-none border border-black/10 dark:border-white/10 cursor-pointer"
                    >
                      <option value={5}>Snooze: 5m</option>
                      <option value={10}>Snooze: 10m</option>
                      <option value={15}>Snooze: 15m</option>
                      <option value={20}>Snooze: 20m</option>
                    </select>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-3 sm:p-4 border-t border-black/10 dark:border-white/10 liquid-glass shrink-0 flex gap-2">
                  {editingAlarmId && (
                    <button
                      type="button"
                      onClick={() => {
                        handleDeleteAlarm(editingAlarmId);
                        setIsAddAlarmOpen(false);
                      }}
                      className="p-2.5 rounded-xl liquid-glass-btn text-rose-600 hover:bg-rose-500/15 transition cursor-pointer"
                      title="Delete this alarm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      audioAlerts.stopCurrentAlarm();
                      setPlayingAlarmSoundId(null);
                      setIsAddAlarmOpen(false);
                    }}
                    className="flex-1 py-2.5 rounded-xl liquid-glass-btn text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl liquid-glass-accent text-xs font-black shadow-md transition cursor-pointer"
                  >
                    {editingAlarmId ? 'Save Changes' : 'Save Alarm'}
                  </button>
                </div>
              </form>
            </div>,
            document.body
          )}
        </div>
      )}

      {/* 2. WORLD CLOCK VIEW */}
      {activeSubTab === 'world' && (
        <div className="space-y-3 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {WORLD_CITIES.map((city) => {
              const { timeStr, dateStr } = formatCityTime(city.timeZone);
              return (
                <div
                  key={city.name}
                  className="p-4 rounded-3xl liquid-glass-card liquid-specular border border-white/60 dark:border-white/10 shadow-sm flex items-center justify-between"
                >
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {city.name}
                    </h4>
                    <p className="text-[11px] text-slate-500">{city.country} • {dateStr}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-mono font-black text-slate-900 dark:text-white">
                      {timeStr}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. STOPWATCH VIEW */}
      {activeSubTab === 'stopwatch' && (
        <div className="space-y-5 animate-fade-in text-center">
          <div className="py-8 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10 shadow-sm">
            <div className="text-5xl sm:text-6xl font-mono font-black tracking-tight text-slate-900 dark:text-slate-100">
              {swFormatted.minutes}:{swFormatted.seconds}
              <span className="text-3xl sm:text-4xl text-slate-500 dark:text-slate-400">.{swFormatted.millis}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            {isStopwatchRunning ? (
              <button
                type="button"
                onClick={pauseStopwatch}
                className="px-8 py-3.5 rounded-2xl liquid-glass-btn text-slate-900 dark:text-white font-bold text-sm shadow-md active:scale-95 transition flex items-center gap-2"
              >
                <Pause className="w-5 h-5" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={startStopwatch}
                className="px-8 py-3.5 rounded-2xl liquid-glass-accent font-black text-sm shadow-md active:scale-95 transition flex items-center gap-2"
              >
                <Play className="w-5 h-5" />
                Start
              </button>
            )}

            <button
              type="button"
              onClick={recordLap}
              disabled={!isStopwatchRunning}
              className="px-5 py-3.5 rounded-2xl liquid-glass-btn text-slate-700 dark:text-slate-300 font-bold text-sm disabled:opacity-40 active:scale-95 transition flex items-center gap-1.5"
            >
              <Flag className="w-4 h-4" />
              Lap
            </button>

            <button
              type="button"
              onClick={resetStopwatch}
              disabled={stopwatchElapsedMs === 0}
              className="p-3.5 rounded-2xl liquid-glass-btn text-slate-700 dark:text-slate-300 disabled:opacity-40 active:scale-95 transition"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          {/* Lap List with Gold-Standard AOSP / iOS Fastest & Slowest Highlighting */}
          {laps.length > 0 && (() => {
            const hasMultiple = laps.length >= 2;
            let minDur = Infinity;
            let maxDur = -Infinity;
            if (hasMultiple) {
              for (const l of laps) {
                if (l.lapDurationMs < minDur) minDur = l.lapDurationMs;
                if (l.lapDurationMs > maxDur) maxDur = l.lapDurationMs;
              }
            }
            return (
              <div className="max-h-60 overflow-y-auto space-y-1.5 text-left pt-2">
                {laps.map((lap) => {
                  const lapFormatted = formatStopwatchTime(lap.lapDurationMs);
                  const totalFormatted = formatStopwatchTime(lap.totalTimeMs);
                  const isFastest = hasMultiple && lap.lapDurationMs === minDur;
                  const isSlowest = hasMultiple && lap.lapDurationMs === maxDur && minDur !== maxDur;

                  return (
                    <div
                      key={lap.lapNumber}
                      className={`flex items-center justify-between p-3 rounded-2xl liquid-glass-card text-xs font-mono transition-all ${
                        isFastest
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : isSlowest
                          ? 'border-rose-500/40 bg-rose-500/10'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-500">Lap {lap.lapNumber}</span>
                        {isFastest && (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider">
                            Fastest
                          </span>
                        )}
                        {isSlowest && (
                          <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[9px] font-black uppercase tracking-wider">
                            Slowest
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-slate-400">
                          {totalFormatted.minutes}:{totalFormatted.seconds}.{totalFormatted.millis}
                        </span>
                        <span
                          className={`font-black ${
                            isFastest
                              ? 'text-emerald-500'
                              : isSlowest
                              ? 'text-rose-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          +{lapFormatted.minutes}:{lapFormatted.seconds}.{lapFormatted.millis}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* 4. TIMER & FOCUS SESSION VIEW */}
      {activeSubTab === 'timer' && (
        <div className="space-y-4 animate-fade-in">
          {/* Sub-Mode Switcher: Countdown Timer vs Focus Session */}
          <div className="flex items-center justify-center p-1 rounded-2xl liquid-glass-dock max-w-xs mx-auto border border-black/10 dark:border-white/10 shadow-sm">
            <button
              type="button"
              onClick={() => setTimerMode('timer')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                timerMode === 'timer'
                  ? 'liquid-glass-accent shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Countdown</span>
            </button>
            <button
              type="button"
              onClick={() => setTimerMode('focus')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                timerMode === 'focus'
                  ? 'liquid-glass-accent shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Focus Session</span>
            </button>
          </div>

          {/* Active Focus Session Banner (if running and minimized) */}
          {isFocusRunning && !isFocusZenOpen && (
            <div
              onClick={() => setIsFocusZenOpen(true)}
              className="p-3.5 rounded-2xl bg-black text-white border border-white/20 shadow-xl flex items-center justify-between cursor-pointer hover:border-white/40 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <div className="text-left">
                  <span className="text-xs font-black block text-emerald-400">
                    🎯 Focus Session Active • {focusTimeStr} Remaining
                  </span>
                  <span className="text-[10px] text-slate-400">
                    🔕 Notifications Silenced • Tap to open Zen Black Screen
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-xl bg-white/20 text-xs font-bold shrink-0">
                Open Zen ➔
              </span>
            </div>
          )}

          {/* Mode A: Standard Countdown Timer */}
          {timerMode === 'timer' && (
            <div className="space-y-5 text-center">
              <div className="py-8 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10 shadow-sm">
                <div className="text-5xl sm:text-6xl font-mono font-black tracking-tight text-slate-900 dark:text-slate-100">
                  {formatTimeDigits(displayTimerHours)}:{formatTimeDigits(displayTimerMins)}:{formatTimeDigits(displayTimerSecs)}
                </div>
              </div>

              {/* Quick Presets with Active Countdown Lock & Quick Add */}
              <div className="space-y-2">
                <div className="flex justify-center gap-2 flex-wrap">
                  {[1, 3, 5, 10, 15, 25].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      disabled={isTimerRunning}
                      onClick={() => handleSelectTimerPreset(mins)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        isTimerRunning
                          ? 'opacity-35 cursor-not-allowed liquid-glass-btn text-slate-400'
                          : timerMinutes === mins && !isTimerActive
                          ? 'liquid-glass-accent shadow-sm'
                          : 'liquid-glass-btn text-slate-700 dark:text-slate-300 cursor-pointer active:scale-95'
                      }`}
                      title={isTimerRunning ? 'Timer is currently running - presets locked' : `Set timer to ${mins} minutes`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>

                {isTimerRunning && (
                  <div className="flex justify-center gap-2 pt-1 animate-fade-in">
                    <button
                      type="button"
                      onClick={() => addTimerSeconds(60)}
                      className="px-3 py-1 rounded-xl liquid-glass-btn text-xs font-bold text-slate-800 dark:text-slate-200 active:scale-95 transition cursor-pointer"
                    >
                      +1 min
                    </button>
                    <button
                      type="button"
                      onClick={() => addTimerSeconds(300)}
                      className="px-3 py-1 rounded-xl liquid-glass-btn text-xs font-bold text-slate-800 dark:text-slate-200 active:scale-95 transition cursor-pointer"
                    >
                      +5 min
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-3">
                {isTimerRunning ? (
                  <button
                    type="button"
                    onClick={pauseTimer}
                    className="px-8 py-3.5 rounded-2xl liquid-glass-btn text-slate-900 dark:text-white font-bold text-sm shadow-md active:scale-95 transition flex items-center gap-2 cursor-pointer"
                  >
                    <Pause className="w-5 h-5" />
                    Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startTimer}
                    className="px-8 py-3.5 rounded-2xl liquid-glass-accent font-black text-sm shadow-md active:scale-95 transition flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-5 h-5" />
                    Start
                  </button>
                )}

                <button
                  type="button"
                  onClick={resetTimer}
                  className="p-3.5 rounded-2xl liquid-glass-btn text-slate-700 dark:text-slate-300 active:scale-95 transition cursor-pointer"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Mode B: Enhanced Focus Session & Productivity Studio */}
          {timerMode === 'focus' && (
            <div className="space-y-4 animate-fade-in">
              {/* Daily Focus Streak Banner */}
              <div className="p-3 sm:p-3.5 rounded-2xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10 shadow-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                    <Flame className="w-4 h-4 fill-current" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate">
                      Today: {focusStats.sessions} {focusStats.sessions === 1 ? 'Session' : 'Sessions'} Completed
                    </span>
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block truncate">
                      {focusStats.totalMinutes} mins of deep, uninterrupted focus
                    </span>
                  </div>
                </div>
                {focusStats.sessions > 0 && (
                  <span className="px-2.5 py-1 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25 text-[10.5px] font-black shrink-0">
                    🔥 In Flow
                  </span>
                )}
              </div>

              {/* Cycle Mode Switcher: Work vs Short Break vs Long Break */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl liquid-glass-dock border border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => handleSelectCycle('work')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    focusCycleType === 'work'
                      ? 'liquid-glass-accent shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Deep Work</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectCycle('short_break')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    focusCycleType === 'short_break'
                      ? 'liquid-glass-accent shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Break (5m)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectCycle('long_break')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    focusCycleType === 'long_break'
                      ? 'liquid-glass-accent shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Long Break</span>
                </button>
              </div>

              {/* Main Focus Centerpiece Card */}
              <div className="py-7 px-4 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10 shadow-sm text-center space-y-4">
                {/* Active Goal / Purpose */}
                <div className="flex items-center justify-center gap-2">
                  <span className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full ${
                    focusCycleType === 'work'
                      ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  }`}>
                    {focusCycleType === 'work' ? `🎯 ${focusTaskGoal}` : focusCycleType === 'short_break' ? '☕ 5-Min Short Break' : '🌴 15-Min Refresh'}
                  </span>
                </div>

                {/* Big Digital Countdown */}
                <div className="text-6xl sm:text-7xl font-mono font-black tracking-tight text-slate-900 dark:text-slate-100">
                  {focusTimeStr}
                </div>

                {/* Visual Progress Bar */}
                <div className="max-w-xs mx-auto space-y-1">
                  <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        focusCycleType === 'work'
                          ? 'bg-gradient-to-r from-purple-500 to-indigo-500'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                      }`}
                      style={{ width: `${focusProgressPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-bold px-0.5">
                    <span>{focusProgressPercent}% completed</span>
                    <span>{focusDurationMins}m total</span>
                  </div>
                </div>

                {/* Duration Presets */}
                <div className="flex justify-center gap-2 pt-1 flex-wrap">
                  {(focusCycleType === 'work'
                    ? [15, 25, 45, 60]
                    : focusCycleType === 'short_break'
                    ? [3, 5, 10]
                    : [15, 20, 30]
                  ).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      disabled={isFocusRunning}
                      onClick={() => handleSelectFocusMins(mins)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        focusDurationMins === mins
                          ? 'liquid-glass-accent shadow-sm'
                          : isFocusRunning
                          ? 'opacity-40 cursor-not-allowed liquid-glass-btn'
                          : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>

                {/* Goal Tag Chips (when not running) */}
                {focusCycleType === 'work' && !isFocusRunning && (
                  <div className="pt-1 flex items-center justify-center gap-1.5 flex-wrap">
                    {['💻 Coding', '📚 Study', '✍️ Writing', '🎨 Design', '⚡ Deep Work', '📈 Planning'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setFocusTaskGoal(tag)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition cursor-pointer ${
                          focusTaskGoal === tag
                            ? 'liquid-glass-accent shadow-sm'
                            : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}

                {/* Main Launch Button: Opens Minimalist Zen Pitch Black Screen */}
                <div className="pt-2 max-w-sm mx-auto">
                  <button
                    type="button"
                    onClick={startFocusSession}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-black text-sm shadow-xl shadow-indigo-500/25 flex items-center justify-center gap-2.5 active:scale-95 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Focus Session (Zen Screen)</span>
                  </button>
                </div>
              </div>

              {/* Ambient Audio Sounds (Web Audio Synthesized, 100% Offline) */}
              <div className="p-4 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-purple-500" />
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      Ambient Focus Audio
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold">100% Offline</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'none', label: 'Mute' },
                    { id: 'rain', label: '🌧️ Rain' },
                    { id: 'whitenoise', label: '🌊 Pink Noise' },
                    { id: 'binaural', label: '🧘 432Hz Theta' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleToggleAmbient(s.id as any)}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition text-center truncate ${
                        ambientSound === s.id
                          ? 'liquid-glass-accent shadow-sm'
                          : 'liquid-glass-btn text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* DND & VIP Callers Protection Card */}
              <div className="p-4 sm:p-5 rounded-3xl liquid-glass-card liquid-specular border border-black/10 dark:border-white/10 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2 border-b border-black/10 dark:border-white/10 pb-3">
                  <div className="space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <VolumeX className="w-4 h-4 text-rose-500" />
                      <span>Do Not Disturb (Silence All Notifications)</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Notifications suppressed during sessions. Only specified VIP callers can ring through.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[10px] font-black uppercase shrink-0">
                    Active
                  </span>
                </div>

                {/* VIP Callers List & Input */}
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                    Allowed Important Callers ({vipCallers.length})
                  </span>

                  <div className="flex flex-wrap gap-1.5">
                    {vipCallers.map((caller) => (
                      <span
                        key={caller}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-bold text-slate-800 dark:text-slate-200 border border-black/10 dark:border-white/10"
                      >
                        <PhoneCall className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>{caller}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveVipCaller(caller)}
                          className="p-0.5 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                          title="Remove caller"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  {/* Add VIP Form */}
                  <form onSubmit={handleAddVipCaller} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newCallerInput}
                      onChange={(e) => setNewCallerInput(e.target.value)}
                      placeholder="Add contact name or phone number..."
                      className="flex-1 px-3 py-2 rounded-xl liquid-glass-input text-xs font-bold text-slate-900 dark:text-slate-100 outline-none border border-black/10 dark:border-white/10 placeholder:text-slate-400"
                    />
                    <button
                      type="submit"
                      disabled={!newCallerInput.trim()}
                      className="px-4 py-2 rounded-xl liquid-glass-accent text-xs font-bold disabled:opacity-40 transition active:scale-95 cursor-pointer shrink-0"
                    >
                      + Add VIP
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MINIMALIST ZEN LIQUID GLASS SCREEN (Viewport Portalled) */}
      {isFocusZenOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-2xl text-white flex flex-col items-center justify-between p-6 sm:p-10 select-none animate-fade-in overflow-hidden">
          {/* Ambient background light orbs */}
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Top Liquid Glass Status Pill */}
          <div className="w-full flex items-center justify-between text-xs text-slate-400 max-w-md pt-2 z-10">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full liquid-glass-capsule border border-white/15">
              <span className={`w-2 h-2 rounded-full ${isFocusRunning ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
              <span className="font-bold tracking-wider uppercase text-[11px] text-slate-200">
                {focusCycleType === 'work' ? focusTaskGoal : 'Break Time'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 px-3 py-1.5 rounded-full liquid-glass-capsule border border-white/15">
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              <span>🔕 Suppressed</span>
            </div>
          </div>

          {/* Center: HUGE glowing time remaining inside a Liquid Glass Container */}
          <div className="flex-1 flex flex-col items-center justify-center my-auto z-10">
            <div className="p-8 sm:p-12 rounded-[40px] liquid-glass-dock liquid-specular flex flex-col items-center justify-center border border-white/20 shadow-2xl backdrop-blur-3xl">
              <div className="text-7xl sm:text-8xl md:text-9xl font-mono font-black tracking-tight text-white drop-shadow-[0_0_35px_rgba(255,255,255,0.3)]">
                {focusTimeStr}
              </div>
              <div className="mt-3 text-xs sm:text-sm font-semibold text-slate-300 tracking-wide text-center">
                {isFocusRunning
                  ? focusCycleType === 'work'
                    ? `In the flow • ${focusProgressPercent}% complete`
                    : 'Recharging and resting your mind'
                  : 'Session Paused'}
              </div>

              {/* Progress bar inside Zen */}
              <div className="w-48 sm:w-64 h-1.5 rounded-full bg-white/15 mt-4 overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-500 rounded-full"
                  style={{ width: `${focusProgressPercent}%` }}
                />
              </div>

              {/* Allowed VIP Callers Summary Chip */}
              {vipCallers.length > 0 && (
                <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-[11px] text-slate-300">
                  <PhoneCall className="w-3 h-3 text-emerald-400" />
                  <span>VIP Callers: {vipCallers.join(', ')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom: Pause and Stop Controls */}
          <div className="w-full max-w-xs flex flex-col items-center gap-3 pb-6 z-10">
            <div className="w-full flex items-center justify-center gap-3">
              {isFocusRunning ? (
                <button
                  type="button"
                  onClick={pauseFocusSession}
                  className="flex-1 py-4 rounded-2xl liquid-glass-btn text-white font-bold text-sm transition flex items-center justify-center gap-2 border border-white/20 cursor-pointer active:scale-95"
                >
                  <Pause className="w-5 h-5" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resumeFocusSession}
                  className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 border border-white/30 cursor-pointer active:scale-95"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Resume</span>
                </button>
              )}

              <button
                type="button"
                onClick={stopFocusSession}
                className="flex-1 py-4 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-sm transition flex items-center justify-center gap-2 border border-rose-500/40 backdrop-blur-md cursor-pointer active:scale-95"
              >
                <Square className="w-5 h-5 fill-current" />
                <span>Stop</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsFocusZenOpen(false)}
              className="text-[11px] text-slate-400 hover:text-slate-200 transition py-1 cursor-pointer"
            >
              Minimize &amp; Keep Running in Background
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
