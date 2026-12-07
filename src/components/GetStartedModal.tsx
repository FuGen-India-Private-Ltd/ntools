import React, { useState } from 'react';
import {
  Sparkles,
  Check,
  ShieldCheck,
  Zap,
  Clock,
  Layers,
  FileText,
  Lock,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  AlarmClock,
  BatteryCharging,
  Bell,
  Mic,
  Sliders,
  ExternalLink,
} from 'lucide-react';
import {
  requestExactAlarmPermissionNative,
  requestBatteryOptimizationExemptionNative,
  requestOverlayPermissionNative,
  requestNotificationPermissionNative,
  requestAudioPermissionNative,
  openAutoStartSettingsNative,
} from '../lib/widgetSyncBridge';

export interface GetStartedModalProps {
  isOpen: boolean;
  isUpdate?: boolean;
  version: string;
  onAccept: () => void;
  startupPerms?: {
    exactAlarm: boolean;
    batteryExempt: boolean;
    overlay: boolean;
    notifications: boolean;
    audioRecord: boolean;
    fullScreenIntent?: boolean;
    allEssentialGranted: boolean;
    manufacturer?: string;
    brand?: string;
    isOemAutostartRecommended?: boolean;
  };
  onRequestPermission?: (action: () => Promise<any>) => void;
}

type ModalTab = 'welcome' | 'terms' | 'privacy' | 'permissions';

export function GetStartedModal({
  isOpen,
  isUpdate = false,
  version,
  onAccept,
  startupPerms,
  onRequestPermission,
}: GetStartedModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('welcome');
  const [agreed, setAgreed] = useState(true);

  if (!isOpen) return null;

  const handleRequest = (action: () => Promise<any>) => {
    if (onRequestPermission) {
      onRequestPermission(action);
    } else {
      action().catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 select-none animate-fadeIn overflow-y-auto">
      <div className="w-full max-w-lg my-auto rounded-3xl liquid-glass liquid-specular border border-white/30 dark:border-white/15 shadow-2xl overflow-hidden p-5 sm:p-7 space-y-4 max-h-[94vh] flex flex-col text-slate-900 dark:text-slate-100 animate-scaleUp">
        
        {/* Top Header & Navigation */}
        <div className="flex items-center justify-between pb-2 border-b border-black/10 dark:border-white/10 shrink-0">
          {activeTab !== 'welcome' ? (
            <button
              type="button"
              onClick={() => setActiveTab('welcome')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-glass-btn text-xs font-bold transition active:scale-95 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center font-black text-sm shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  ASCII Studio / nTools
                </span>
                <span className="text-[10px] text-slate-400 block font-mono">
                  v{version} • 100% Offline
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            {isUpdate ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold">
                Update Installed
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold">
                Welcome
              </span>
            )}
          </div>
        </div>

        {/* Tab Content Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          {/* VIEW 1: WELCOME / OVERVIEW */}
          {activeTab === 'welcome' && (
            <div className="space-y-4 animate-fadeIn">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  {isUpdate ? "What's New & Terms Update" : 'Welcome to ASCII Studio'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Your private, ultra-fast productivity suite and Kannada typography workspace. Built with zero cloud dependencies for total data sovereignty.
                </p>
              </div>

              {/* Core Pillars */}
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      100% Offline &amp; Private Guarantee
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal mt-0.5">
                      Zero cloud uploads. All PDF conversions, Kannada text transformations, notes, audio recordings, and calculations stay safely on your device.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      12 High-Speed Integrated Modules
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal mt-0.5">
                      Kannada Sanka, PDF Hub (merge, compress, split, edit), Smart Calculator, Rich Notes, Tasks Checklist, Voice Recorder, and Compass.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Punctual Alarms &amp; Sticky Reminders
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal mt-0.5">
                      Full-screen lockscreen alarm overlay, 12:00 AM sticky birthday alerts, and zero-battery-drain Android widgets.
                    </p>
                  </div>
                </div>
              </div>

              {/* Legal & Permissions Quick Links */}
              <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block px-1">
                  Legal &amp; System Transparency
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('terms')}
                    className="p-2.5 rounded-xl liquid-glass-btn text-left flex items-center justify-between transition active:scale-95 cursor-pointer"
                  >
                    <span className="font-bold text-xs">Terms of Service</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('privacy')}
                    className="p-2.5 rounded-xl liquid-glass-btn text-left flex items-center justify-between transition active:scale-95 cursor-pointer"
                  >
                    <span className="font-bold text-xs">Privacy Policy</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('permissions')}
                    className="p-2.5 rounded-xl liquid-glass-btn text-left flex items-center justify-between transition active:scale-95 cursor-pointer"
                  >
                    <span className="font-bold text-xs">Permissions</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: TERMS OF SERVICE */}
          {activeTab === 'terms' && (
            <div className="space-y-3.5 animate-fadeIn leading-relaxed">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                  Terms and Conditions
                </h3>
                <span className="text-[11px] text-slate-500 block">
                  Last Updated: October 2026 • ASCII Studio / nTools
                </span>
              </div>

              <div className="p-4 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 space-y-3 text-[11.5px] text-slate-700 dark:text-slate-300">
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    1. Acceptance of Terms
                  </h4>
                  <p>
                    By downloading, installing, accessing, or using ASCII Studio (&quot;the Application&quot;), you acknowledge that you have read, understood, and agreed to be bound by these Terms and Conditions. If you do not agree to these terms, do not use the application.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    2. 100% Offline Architecture &amp; Fair Use
                  </h4>
                  <p>
                    The Application is built as a self-contained, offline-first client. All text conversions (Kannada ASCII, Nudi, Baraha, Unicode), document conversions (Word/PowerPoint/Excel to PDF), image compression, and calculations execute entirely on your device. You are granted a personal, non-exclusive, non-transferable license to use the Application.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    3. Ownership of Content
                  </h4>
                  <p>
                    You retain exclusive and complete ownership of any files, documents, notes, audio recordings, tasks, and calendar events you process or create with the Application. ASCII Studio does not claim any intellectual property rights over your user content.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    4. System Permissions &amp; Hardware Access
                  </h4>
                  <p>
                    Certain native features (exact alarms, lockscreen alert overlays, microphone recording, notification banners) require explicit Android system privileges. These permissions are requested solely to fulfill local functionality and are never leveraged for telemetry or tracking.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    5. Disclaimer of Warranties (&quot;AS-IS&quot;)
                  </h4>
                  <p>
                    The Application is provided on an &quot;AS-IS&quot; and &quot;AS-AVAILABLE&quot; basis, without warranties of any kind. While every effort has been made to ensure mathematical accuracy, reliable alarm ringing, and robust document conversion, the developers shall not be liable for any missed alarms caused by system power management, device termination, or conversion errors.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    6. Revisions &amp; Updates
                  </h4>
                  <p>
                    These terms may be updated periodically to reflect new features or regulatory requirements. Whenever a new version is released, the updated terms will be presented for review.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: PRIVACY POLICY */}
          {activeTab === 'privacy' && (
            <div className="space-y-3.5 animate-fadeIn leading-relaxed">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                  Privacy Policy
                </h3>
                <span className="text-[11px] text-slate-500 block">
                  Commitment to Zero Telemetry &amp; Local Processing
                </span>
              </div>

              <div className="p-4 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 space-y-3 text-[11.5px] text-slate-700 dark:text-slate-300">
                <div className="space-y-1">
                  <h4 className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Zero Data Collection
                  </h4>
                  <p>
                    ASCII Studio does not collect, record, track, transmit, share, or sell any personal data, device identifiers (IMEI, Android ID, MAC address), location data, or usage habits.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    No Remote Servers or Analytics SDKs
                  </h4>
                  <p>
                    There are no third-party tracking libraries (Google Analytics, Firebase, Facebook SDK, or ad networks) embedded within the Application. The app performs zero network calls during normal operation.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    Local Device Storage
                  </h4>
                  <p>
                    All settings, notes, alarms, and task records are persisted locally inside the device&apos;s private sandbox. If you clear app data in Android Settings or uninstall the app, all local data is purged immediately.
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    Audio &amp; File Safety
                  </h4>
                  <p>
                    Voice recordings made in the Voice Recorder tab remain encoded exclusively on your device storage. Documents chosen for PDF merge, split, or compression are processed in memory and never uploaded.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 4: PERMISSIONS TRANSPARENCY & SETUP */}
          {activeTab === 'permissions' && (
            <div className="space-y-3.5 animate-fadeIn">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                  System Permissions Guide
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Why each native permission is requested and how it helps the app function reliably.
                </p>
              </div>

              <div className="space-y-2">
                {/* 1. Exact Alarms */}
                <div className="p-3 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                      <AlarmClock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        Exact Alarms &amp; Timers
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Required for to-the-second alarms and 12:00 AM birthday notifications
                      </span>
                    </div>
                  </div>
                  {startupPerms?.exactAlarm ? (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold shrink-0">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequest(requestExactAlarmPermissionNative)}
                      className="px-3 py-1 rounded-xl liquid-glass-accent text-xs font-bold shrink-0 active:scale-95 transition"
                    >
                      Enable
                    </button>
                  )}
                </div>

                {/* 1b. Autostart & Background Protection (OEM Critical) */}
                <div className="p-3 rounded-2xl liquid-glass-card border border-amber-500/30 bg-amber-500/[0.04] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        {startupPerms?.manufacturer && startupPerms.manufacturer !== 'Unknown' && startupPerms.manufacturer !== 'Browser'
                          ? `${startupPerms.manufacturer} Autostart`
                          : 'Background Autostart'}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight">
                        Required by phone battery killers so morning alarms ring overnight
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRequest(openAutoStartSettingsNative)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 active:scale-95 transition shadow-sm"
                  >
                    Open Autostart
                  </button>
                </div>

                {/* 1c. Battery Optimization Exemption */}
                <div className="p-3 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                      <BatteryCharging className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        Unrestricted Battery
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Exempts alarms from Android Doze mode
                      </span>
                    </div>
                  </div>
                  {startupPerms?.batteryExempt ? (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold shrink-0">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequest(requestBatteryOptimizationExemptionNative)}
                      className="px-3 py-1 rounded-xl liquid-glass-accent text-xs font-bold shrink-0 active:scale-95 transition"
                    >
                      Enable
                    </button>
                  )}
                </div>

                {/* 2. Lockscreen Overlay */}
                <div className="p-3 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        Full-Screen Alarm Overlay
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Displays ringing screen over lockscreen and active apps
                      </span>
                    </div>
                  </div>
                  {startupPerms?.overlay ? (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold shrink-0">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequest(requestOverlayPermissionNative)}
                      className="px-3 py-1 rounded-xl liquid-glass-accent text-xs font-bold shrink-0 active:scale-95 transition"
                    >
                      Enable
                    </button>
                  )}
                </div>

                {/* 3. Notifications */}
                <div className="p-3 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        Alerts &amp; Notifications
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Upcoming alarm heads-up and sticky calendar reminder cards
                      </span>
                    </div>
                  </div>
                  {startupPerms?.notifications ? (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold shrink-0">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequest(requestNotificationPermissionNative)}
                      className="px-3 py-1 rounded-xl liquid-glass-accent text-xs font-bold shrink-0 active:scale-95 transition"
                    >
                      Enable
                    </button>
                  )}
                </div>

                {/* 4. Microphone */}
                <div className="p-3 rounded-2xl liquid-glass-card border border-white/20 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                      <Mic className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        Microphone Audio
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Used solely when you record voice notes inside the Voice Recorder
                      </span>
                    </div>
                  </div>
                  {startupPerms?.audioRecord ? (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold shrink-0">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequest(requestAudioPermissionNative)}
                      className="px-3 py-1 rounded-xl liquid-glass-accent text-xs font-bold shrink-0 active:scale-95 transition"
                    >
                      Enable
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer & Actions */}
        <div className="pt-3 border-t border-black/10 dark:border-white/10 space-y-3 shrink-0">
          {activeTab === 'welcome' ? (
            <>
              <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-black/20 dark:border-white/20"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('terms')}
                    className="text-indigo-600 dark:text-indigo-400 font-bold underline"
                  >
                    Terms of Service
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('privacy')}
                    className="text-indigo-600 dark:text-indigo-400 font-bold underline"
                  >
                    Privacy Policy
                  </button>
                </span>
              </label>

              <button
                type="button"
                onClick={onAccept}
                disabled={!agreed}
                className={`w-full py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-95 cursor-pointer ${
                  agreed
                    ? 'liquid-glass-accent text-white shadow-indigo-500/25 ring-2 ring-indigo-500/30'
                    : 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed opacity-60'
                }`}
              >
                <span>{isUpdate ? 'Accept & Continue' : 'Get Started'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('welcome')}
              className="w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 liquid-glass-btn text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 shadow-sm transition active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
