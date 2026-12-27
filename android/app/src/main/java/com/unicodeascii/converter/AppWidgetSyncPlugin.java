package com.unicodeascii.converter;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

@CapacitorPlugin(name = "AppWidgetSyncPlugin")
public class AppWidgetSyncPlugin extends Plugin {

    public static final String PREFS_NAME = "kannada_suite_widget_prefs";
    public static final String KEY_TASKS = "widget_tasks_json";
    public static final String KEY_NOTES = "widget_notes_json";
    public static final String KEY_CALENDAR = "widget_calendar_json";
    public static final String KEY_POMODORO = "widget_pomodoro_json";
    public static final String KEY_ALARMS = "widget_alarms_json";
    public static final String KEY_WIDGET_CONFIG = "widget_custom_config_json";

    @PluginMethod
    public void syncTasks(PluginCall call) {
        try {
            String tasksJson = call.getString("tasksJson", "[]");
            savePref(KEY_TASKS, tasksJson);
            Context context = getContext();
            if (context != null) {
                BootReceiver.rescheduleAllTaskAlarms(context);
            }
            updateAllWidgets();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncAlarms(PluginCall call) {
        try {
            String alarmsJson = call.getString("alarmsJson", "[]");
            savePref(KEY_ALARMS, alarmsJson);
            Context context = getContext();
            if (context != null) {
                BootReceiver.rescheduleAllClockAlarms(context);
            }
            updateAllWidgets();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void getAlarms(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            Context context = getContext();
            if (context != null) {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                String alarmsJson = prefs.getString(KEY_ALARMS, "[]");
                ret.put("alarmsJson", alarmsJson);
            } else {
                ret.put("alarmsJson", "[]");
            }
        } catch (Exception e) {
            ret.put("alarmsJson", "[]");
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void getTasks(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            Context context = getContext();
            if (context != null) {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                String tasksJson = prefs.getString(KEY_TASKS, "[]");
                ret.put("tasksJson", tasksJson);
            } else {
                ret.put("tasksJson", "[]");
            }
        } catch (Exception e) {
            ret.put("tasksJson", "[]");
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void syncNotes(PluginCall call) {
        try {
            String notesJson = call.getString("notesJson", "[]");
            savePref(KEY_NOTES, notesJson);
            updateAllWidgets();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncCalendar(PluginCall call) {
        try {
            String eventsJson = call.getString("eventsJson", "[]");
            savePref(KEY_CALENDAR, eventsJson);
            Context context = getContext();
            if (context != null) {
                BootReceiver.rescheduleAllCalendarReminders(context);
            }
            updateAllWidgets();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncPomodoro(PluginCall call) {
        try {
            String stateJson = call.getString("stateJson", "{}");
            savePref(KEY_POMODORO, stateJson);
            updateAllWidgets();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncWidgetConfig(PluginCall call) {
        try {
            String configJson = call.getString("configJson", "{}");
            savePref(KEY_WIDGET_CONFIG, configJson);
            updateAllWidgets();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncAll(PluginCall call) {
        try {
            Context context = getContext();
            if (context != null) {
                BootReceiver.rescheduleAllTaskAlarms(context);
                BootReceiver.rescheduleAllClockAlarms(context);
                BootReceiver.rescheduleAllCalendarReminders(context);
            }
            updateAllWidgets();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkOverlayPermission(PluginCall call) {
        boolean canDraw = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Context ctx = getContext();
            canDraw = ctx != null && Settings.canDrawOverlays(ctx);
        }
        JSObject ret = new JSObject();
        ret.put("granted", canDraw);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Activity act = getActivity();
            Context ctx = act != null ? act : getContext();
            String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
            boolean started = false;
            try {
                Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + pkg));
                if (act != null) {
                    act.startActivity(intent);
                } else if (ctx != null) {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                }
                started = true;
            } catch (Exception e) {
                try {
                    Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                    if (act != null) {
                        act.startActivity(intent);
                    } else if (ctx != null) {
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(intent);
                    }
                    started = true;
                } catch (Exception ignored) {}
            }
            if (!started) {
                try {
                    Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
                    if (act != null) {
                        act.startActivity(intent);
                    } else if (ctx != null) {
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(intent);
                    }
                } catch (Exception ignored) {}
            }
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkExactAlarmPermission(PluginCall call) {
        boolean canSchedule = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Context ctx = getContext();
            if (ctx != null) {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                canSchedule = (am != null) && am.canScheduleExactAlarms();
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", canSchedule);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Activity act = getActivity();
            Context ctx = act != null ? act : getContext();
            String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + pkg));
                if (act != null) {
                    act.startActivity(intent);
                } else if (ctx != null) {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                }
            } catch (Exception e) {
                try {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                    if (act != null) {
                        act.startActivity(intent);
                    } else if (ctx != null) {
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(intent);
                    }
                } catch (Exception ignored) {}
            }
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkBatteryOptimizationExempt(PluginCall call) {
        boolean isExempt = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Context ctx = getContext();
            String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
            PowerManager pm = ctx != null ? (PowerManager) ctx.getSystemService(Context.POWER_SERVICE) : null;
            isExempt = (pm != null) && pm.isIgnoringBatteryOptimizations(pkg);
        }
        JSObject ret = new JSObject();
        ret.put("isExempt", isExempt);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBatteryOptimizationExemption(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Activity act = getActivity();
            Context ctx = act != null ? act : getContext();
            String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
            try {
                PowerManager pm = ctx != null ? (PowerManager) ctx.getSystemService(Context.POWER_SERVICE) : null;
                if (pm != null && !pm.isIgnoringBatteryOptimizations(pkg)) {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + pkg));
                    if (act != null) {
                        act.startActivity(intent);
                    } else if (ctx != null) {
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(intent);
                    }
                }
            } catch (Exception e) {
                try {
                    Intent fallbackIntent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    if (act != null) {
                        act.startActivity(fallbackIntent);
                    } else if (ctx != null) {
                        fallbackIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(fallbackIntent);
                    }
                } catch (Exception ignored) {}
            }
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    public static boolean isOemAutostartRecommended() {
        String m = Build.MANUFACTURER != null ? Build.MANUFACTURER.toLowerCase(Locale.US) : "";
        String b = Build.BRAND != null ? Build.BRAND.toLowerCase(Locale.US) : "";
        return m.contains("xiaomi") || m.contains("redmi") || m.contains("poco")
            || m.contains("oppo") || m.contains("realme") || m.contains("oneplus")
            || m.contains("vivo") || m.contains("iqoo")
            || m.contains("huawei") || m.contains("honor")
            || m.contains("samsung") || m.contains("transsion")
            || m.contains("infinix") || m.contains("tecno") || m.contains("itel")
            || m.contains("asus")
            || b.contains("xiaomi") || b.contains("redmi") || b.contains("poco")
            || b.contains("oppo") || b.contains("realme") || b.contains("oneplus")
            || b.contains("vivo") || b.contains("iqoo");
    }

    @PluginMethod
    public void checkAllStartupPermissions(PluginCall call) {
        Context ctx = getContext();
        boolean exactAlarm = true;
        boolean batteryExempt = true;
        boolean overlay = true;
        boolean notifications = true;
        boolean audioRecord = true;

        boolean fullScreenIntent = true;
        if (ctx != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                exactAlarm = (am != null) && am.canScheduleExactAlarms();
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                batteryExempt = (pm != null) && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
                overlay = Settings.canDrawOverlays(ctx);
                audioRecord = ctx.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                notifications = ctx.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    fullScreenIntent = nm.canUseFullScreenIntent();
                }
            }
            try {
                androidx.core.app.NotificationManagerCompat nm = androidx.core.app.NotificationManagerCompat.from(ctx);
                notifications = notifications && nm.areNotificationsEnabled();
            } catch (Exception ignored) {}
        }

        JSObject ret = new JSObject();
        ret.put("exactAlarm", exactAlarm);
        ret.put("batteryExempt", batteryExempt);
        ret.put("overlay", overlay);
        ret.put("notifications", notifications);
        ret.put("audioRecord", audioRecord);
        ret.put("fullScreenIntent", fullScreenIntent);
        boolean allEssential = exactAlarm && batteryExempt && overlay && notifications && audioRecord && fullScreenIntent;
        ret.put("allEssentialGranted", allEssential);
        ret.put("manufacturer", Build.MANUFACTURER != null ? Build.MANUFACTURER : "Unknown");
        ret.put("brand", Build.BRAND != null ? Build.BRAND : "Unknown");
        ret.put("isOemAutostartRecommended", isOemAutostartRecommended());
        call.resolve(ret);
    }

    @PluginMethod
    public void checkFullScreenIntentPermission(PluginCall call) {
        boolean canUse = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            Context ctx = getContext();
            if (ctx != null) {
                NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
                canUse = nm != null && nm.canUseFullScreenIntent();
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", canUse);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestFullScreenIntentPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            Activity act = getActivity();
            Context ctx = act != null ? act : getContext();
            String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
            try {
                Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + pkg));
                if (act != null) {
                    act.startActivity(intent);
                } else if (ctx != null) {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                }
            } catch (Exception e) {
                try {
                    Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
                    if (act != null) {
                        act.startActivity(intent);
                    } else if (ctx != null) {
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(intent);
                    }
                } catch (Exception ignored) {}
            }
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkNotificationPermission(PluginCall call) {
        boolean granted = true;
        Context ctx = getContext();
        if (ctx != null) {
            try {
                androidx.core.app.NotificationManagerCompat nm = androidx.core.app.NotificationManagerCompat.from(ctx);
                granted = nm.areNotificationsEnabled();
                if (granted && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    granted = ctx.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED;
                }
            } catch (Exception e) {
                granted = true;
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Activity act = getActivity();
            Context ctx = act != null ? act : getContext();
            String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
            } else {
                intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
            }
            if (act != null) {
                act.startActivity(intent);
            } else if (ctx != null) {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            }
        } catch (Exception e) {
            try {
                Activity act = getActivity();
                Context ctx = act != null ? act : getContext();
                String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
                Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
                if (act != null) {
                    act.startActivity(fallback);
                } else if (ctx != null) {
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                }
            } catch (Exception ignored) {}
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            Activity act = getActivity();
            if (act != null) {
                act.requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 102);
            }
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestAudioPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Activity act = getActivity();
            if (act != null) {
                act.requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 103);
            }
        }
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void getPendingRoute(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("route", MainActivity.pendingRoute != null ? MainActivity.pendingRoute : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void clearPendingRoute(PluginCall call) {
        MainActivity.pendingRoute = null;
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openAppDetailsSettings(PluginCall call) {
        try {
            Activity act = getActivity();
            Context ctx = act != null ? act : getContext();
            String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
            if (act != null) {
                act.startActivity(intent);
            } else if (ctx != null) {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            }
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openAutoStartSettings(PluginCall call) {
        Activity act = getActivity();
        Context ctx = act != null ? act : getContext();
        String pkg = ctx != null ? ctx.getPackageName() : "com.unicodeascii.converter";
        boolean launched = false;
        String m = Build.MANUFACTURER != null ? Build.MANUFACTURER.toLowerCase(Locale.US) : "";
        String b = Build.BRAND != null ? Build.BRAND.toLowerCase(Locale.US) : "";

        java.util.List<Intent> prioritizedIntents = new java.util.ArrayList<>();

        // 1. Xiaomi / Redmi / POCO / MIUI / HyperOS
        if (m.contains("xiaomi") || m.contains("redmi") || m.contains("poco") || b.contains("xiaomi") || b.contains("redmi") || b.contains("poco")) {
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.powercenter.PowerSettings")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity")));
            prioritizedIntents.add(new Intent("miui.intent.action.OP_AUTO_START").addCategory(Intent.CATEGORY_DEFAULT));
        }

        // 2. Vivo / iQOO / FuntouchOS / OriginOS
        if (m.contains("vivo") || m.contains("iqoo") || b.contains("vivo") || b.contains("iqoo")) {
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.PurviewTabActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.vivo.abe", "com.vivo.applicationbehaviorengine.ui.ExcessivePowerManagerActivity")));
        }

        // 3. Oppo / Realme / OnePlus / ColorOS / RealmeUI / OxygenOS
        if (m.contains("oppo") || m.contains("realme") || m.contains("oneplus") || b.contains("oppo") || b.contains("realme") || b.contains("oneplus")) {
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.oplus.safecenter", "com.oplus.safecenter.permission.startup.StartupAppListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.oplus.battery", "com.oplus.battery.AppListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.oneplus.security", "com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.oneplus.security", "com.oneplus.security.chainlaunch.view.StartupAppListActivity")));
        }

        // 4. Samsung OneUI
        if (m.contains("samsung") || b.contains("samsung")) {
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.samsung.android.lool", "com.samsung.android.sm.battery.ui.BatteryActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.samsung.android.sm", "com.samsung.android.sm.ui.battery.BatteryActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.samsung.android.lool", "com.samsung.android.sm.ui.battery.AppSleepListActivity")));
        }

        // 5. Huawei / Honor
        if (m.contains("huawei") || m.contains("honor") || b.contains("huawei") || b.contains("honor")) {
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity")));
        }

        // 6. Transsion (Infinix / Tecno / itel)
        if (m.contains("transsion") || m.contains("infinix") || m.contains("tecno") || m.contains("itel")) {
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.transsion.phonemanager", "com.transsion.phonemanager.view.AppAutoStartListActivity")));
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.transsion.phonemanager", "com.transsion.phonemanager.view.AutoStartAppListActivity")));
        }

        // 7. Asus / ROG
        if (m.contains("asus")) {
            prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.asus.mobilemanager", "com.asus.mobilemanager.autostart.AutoStartActivity")));
        }

        // Add standard OEM fallbacks
        prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")));
        prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity")));
        prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity")));
        prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity")));
        prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.samsung.android.lool", "com.samsung.android.sm.battery.ui.BatteryActivity")));
        prioritizedIntents.add(new Intent().setComponent(new ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity")));

        for (Intent intent : prioritizedIntents) {
            try {
                if (act != null) {
                    act.startActivity(intent);
                    launched = true;
                    break;
                } else if (ctx != null) {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                    launched = true;
                    break;
                }
            } catch (Exception ignored) {}
        }

        if (!launched) {
            try {
                Intent fallback = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + pkg));
                if (act != null) {
                    act.startActivity(fallback);
                    launched = true;
                } else if (ctx != null) {
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                    launched = true;
                }
            } catch (Exception ignored) {}
        }

        if (!launched) {
            try {
                Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                if (act != null) {
                    act.startActivity(fallback);
                    launched = true;
                } else if (ctx != null) {
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                    launched = true;
                }
            } catch (Exception e) {
                try {
                    Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
                    if (act != null) act.startActivity(details);
                    else if (ctx != null) {
                        details.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(details);
                    }
                    launched = true;
                } catch (Exception ignored) {}
            }
        }

        JSObject retVal = new JSObject();
        retVal.put("success", true);
        retVal.put("launched", launched);
        retVal.put("manufacturer", Build.MANUFACTURER != null ? Build.MANUFACTURER : "Unknown");
        call.resolve(retVal);
    }

    @PluginMethod
    public void scheduleTimerAlarm(PluginCall call) {
        try {
            int seconds = call.getInt("seconds", 0);
            String label = call.getString("label", "Timer Finished!");
            String id = call.getString("id", "timer_native_alarm");
            Context ctx = getContext();
            if (ctx != null && seconds > 0) {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                if (am != null) {
                    Intent intent = new Intent(ctx, AlarmReceiver.class);
                    intent.setAction(AlarmReceiver.ACTION_ALARM_TRIGGER);
                    intent.setData(Uri.parse("ntools://alarm/" + id));
                    intent.setPackage(ctx.getPackageName());
                    intent.putExtra("alarmId", id);
                    intent.putExtra("alarmLabel", label);
                    intent.putExtra("alarmTime", new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date(System.currentTimeMillis() + ((long) seconds * 1000))));
                    intent.putExtra("alarmSound", "digital_siren");

                    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
                    PendingIntent pi = PendingIntent.getBroadcast(ctx, id.hashCode() & 0x7FFFFFFF, intent, flags);

                    long triggerAt = System.currentTimeMillis() + ((long) seconds * 1000);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        am.setAlarmClock(new AlarmManager.AlarmClockInfo(triggerAt, pi), pi);
                    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    }
                }
            }
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelTimerAlarm(PluginCall call) {
        try {
            String id = call.getString("id", "timer_native_alarm");
            Context ctx = getContext();
            if (ctx != null) {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                if (am != null) {
                    Intent intent = new Intent(ctx, AlarmReceiver.class);
                    intent.setAction(AlarmReceiver.ACTION_ALARM_TRIGGER);
                    intent.setData(Uri.parse("ntools://alarm/" + id));
                    intent.setPackage(ctx.getPackageName());
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
                    PendingIntent pi = PendingIntent.getBroadcast(ctx, id.hashCode() & 0x7FFFFFFF, intent, flags);
                    am.cancel(pi);
                }
            }
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void testAlarmPopup(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx != null) {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                if (am != null) {
                    Intent intent = new Intent(ctx, AlarmReceiver.class);
                    intent.setAction(AlarmReceiver.ACTION_ALARM_TRIGGER);
                    intent.setData(Uri.parse("ntools://alarm/test"));
                    intent.setPackage(ctx.getPackageName());
                    intent.putExtra("alarmId", "test_alarm_" + System.currentTimeMillis());
                    intent.putExtra("alarmLabel", "Test Alarm Popup");
                    intent.putExtra("alarmTime", new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date()));
                    intent.putExtra("alarmSound", "twin_bell");

                    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
                    PendingIntent pi = PendingIntent.getBroadcast(ctx, 99999, intent, flags);

                    long triggerAt = System.currentTimeMillis() + 1500; // 1.5 seconds
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        am.setAlarmClock(new AlarmManager.AlarmClockInfo(triggerAt, pi), pi);
                    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    }
                }
            }
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void dismissAlarm(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx != null) {
                AlarmService.stopAlarm(ctx);
                AlarmReceiver.stopReceiverPlayback();
                AlarmReceiver.releaseWakeLock();
                NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.cancel(AlarmService.NOTIFICATION_ID);
                }
            }
            AlarmAlertOverlayActivity.dismissActiveOverlay();
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void snoozeAlarm(PluginCall call) {
        try {
            int minutes = call.getInt("minutes", 10);
            Context ctx = getContext();
            if (ctx != null) {
                AlarmService.stopAlarm(ctx);
                AlarmReceiver.stopReceiverPlayback();
                AlarmReceiver.releaseWakeLock();
                NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.cancel(AlarmService.NOTIFICATION_ID);
                }
            }
            AlarmAlertOverlayActivity.snoozeActiveOverlay((long) minutes * 60 * 1000);
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    private void savePref(String key, String value) {
        try {
            Context context = getContext();
            if (context != null) {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                prefs.edit().putString(key, value).commit();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    try {
                        Context dpsCtx = context.createDeviceProtectedStorageContext();
                        if (dpsCtx != null) {
                            dpsCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                                  .edit().putString(key, value).commit();
                        }
                    } catch (Exception ignored) {}
                }
            }
        } catch (Exception ignored) {}
    }

    public void updateAllWidgets() {
        Context context = getContext();
        if (context != null) {
            updateAllWidgets(context);
        }
    }

    @PluginMethod
    public void getPendingExternalMarkdown(PluginCall call) {
        JSObject ret = new JSObject();
        if (MainActivity.pendingExternalMdContent != null) {
            ret.put("fileName", MainActivity.pendingExternalMdName != null ? MainActivity.pendingExternalMdName : "document.md");
            ret.put("content", MainActivity.pendingExternalMdContent);
            MainActivity.pendingExternalMdName = null;
            MainActivity.pendingExternalMdContent = null;
        } else {
            ret.put("fileName", "");
            ret.put("content", "");
        }
        call.resolve(ret);
    }

    public static void updateAllWidgets(Context context) {
        try {
            if (context == null) return;

            AppWidgetManager manager = AppWidgetManager.getInstance(context);

            // 1. Update Tasks Widget
            try {
                int[] taskIds = manager.getAppWidgetIds(new ComponentName(context, TasksWidget.class));
                if (taskIds != null && taskIds.length > 0) {
                    manager.notifyAppWidgetViewDataChanged(taskIds, R.id.widget_tasks_list);
                    for (int id : taskIds) {
                        TasksWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 2. Update Clock Widget
            try {
                int[] clockIds = manager.getAppWidgetIds(new ComponentName(context, ClockWidget.class));
                if (clockIds != null && clockIds.length > 0) {
                    for (int id : clockIds) {
                        ClockWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 3. Update Transparent Clock Widget
            try {
                int[] transClockIds = manager.getAppWidgetIds(new ComponentName(context, ClockTransparentWidget.class));
                if (transClockIds != null && transClockIds.length > 0) {
                    for (int id : transClockIds) {
                        ClockTransparentWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 4. Update Alarm Widget
            try {
                int[] alarmIds = manager.getAppWidgetIds(new ComponentName(context, AlarmWidget.class));
                if (alarmIds != null && alarmIds.length > 0) {
                    for (int id : alarmIds) {
                        AlarmWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 4b. Update Vertical Clock Widget
            try {
                int[] vertClockIds = manager.getAppWidgetIds(new ComponentName(context, ClockVerticalWidget.class));
                if (vertClockIds != null && vertClockIds.length > 0) {
                    for (int id : vertClockIds) {
                        ClockVerticalWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 5. Update Notes Widget
            try {
                int[] noteIds = manager.getAppWidgetIds(new ComponentName(context, NotesWidget.class));
                if (noteIds != null && noteIds.length > 0) {
                    for (int id : noteIds) {
                        NotesWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 6. Update Calendar Month Widget
            try {
                int[] calIds = manager.getAppWidgetIds(new ComponentName(context, CalendarWidget.class));
                if (calIds != null && calIds.length > 0) {
                    for (int id : calIds) {
                        CalendarWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 7. Update Calendar Today & Agenda Widget
            try {
                int[] calTodayIds = manager.getAppWidgetIds(new ComponentName(context, CalendarTodayWidget.class));
                if (calTodayIds != null && calTodayIds.length > 0) {
                    for (int id : calTodayIds) {
                        CalendarTodayWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 8. Update Pomodoro Widget
            try {
                int[] pomoIds = manager.getAppWidgetIds(new ComponentName(context, PomodoroWidget.class));
                if (pomoIds != null && pomoIds.length > 0) {
                    for (int id : pomoIds) {
                        PomodoroWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 9. Update Calculator Widget
            try {
                int[] calcIds = manager.getAppWidgetIds(new ComponentName(context, CalculatorWidget.class));
                if (calcIds != null && calcIds.length > 0) {
                    for (int id : calcIds) {
                        CalculatorWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 10. Update Quick Launch Widget
            try {
                int[] quickIds = manager.getAppWidgetIds(new ComponentName(context, QuickLaunchWidget.class));
                if (quickIds != null && quickIds.length > 0) {
                    for (int id : quickIds) {
                        QuickLaunchWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}

            // 11. Update Single Tool Widget
            try {
                int[] singleIds = manager.getAppWidgetIds(new ComponentName(context, SingleToolWidget.class));
                if (singleIds != null && singleIds.length > 0) {
                    for (int id : singleIds) {
                        SingleToolWidget.updateAppWidget(context, manager, id);
                    }
                }
            } catch (Exception ignored) {}
        } catch (Exception ignored) {}
    }
}
