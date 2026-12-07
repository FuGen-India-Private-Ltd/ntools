package com.unicodeascii.converter;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

public class AlarmWidget extends AppWidgetProvider {

    public static final String ACTION_TOGGLE_ALARM = "com.unicodeascii.converter.ACTION_TOGGLE_ALARM";

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);

        if (ACTION_TOGGLE_ALARM.equals(intent.getAction())) {
            if (!WidgetSecurityHelper.isIntentAuthorized(context, intent)) {
                return;
            }
            toggleAlarm(context);
        }
    }

    public static int findTargetAlarmIndex(JSONArray arr) {
        if (arr == null || arr.length() == 0) return -1;
        // Priority 1: First enabled alarm
        for (int i = 0; i < arr.length(); i++) {
            JSONObject obj = arr.optJSONObject(i);
            if (obj != null && obj.optBoolean("isEnabled", false)) {
                return i;
            }
        }
        // Priority 2: First alarm in list
        return 0;
    }

    public static String formatTime12h(String time24) {
        if (time24 == null || !time24.contains(":")) return time24;
        try {
            String[] parts = time24.split(":");
            int h = Integer.parseInt(parts[0].trim());
            int m = Integer.parseInt(parts[1].trim());
            String ampm = h >= 12 ? "PM" : "AM";
            int h12 = h % 12;
            if (h12 == 0) h12 = 12;
            return String.format(java.util.Locale.US, "%d:%02d %s", h12, m, ampm);
        } catch (Exception e) {
            return time24;
        }
    }

    public static String formatDaysLabel(JSONObject alarm) {
        if (alarm == null) return "Once";
        JSONArray daysArr = alarm.optJSONArray("days");
        if (daysArr == null || daysArr.length() == 0) {
            return "Once";
        }
        if (daysArr.length() == 7) {
            return "Everyday";
        }
        java.util.Set<Integer> set = new java.util.HashSet<>();
        for (int i = 0; i < daysArr.length(); i++) {
            set.add(daysArr.optInt(i));
        }
        if (set.size() == 5 && set.contains(1) && set.contains(2) && set.contains(3) && set.contains(4) && set.contains(5)) {
            return "Weekdays";
        }
        if (set.size() == 2 && set.contains(0) && set.contains(6)) {
            return "Weekends";
        }
        String[] shortNames = {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i <= 6; i++) {
            if (set.contains(i)) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(shortNames[i]);
            }
        }
        return sb.toString();
    }

    private void toggleAlarm(Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            String alarmsJson = prefs.getString(AppWidgetSyncPlugin.KEY_ALARMS, "[]");

            JSONArray arr = new JSONArray(alarmsJson);
            int targetIdx = findTargetAlarmIndex(arr);
            if (targetIdx >= 0 && targetIdx < arr.length()) {
                JSONObject target = arr.getJSONObject(targetIdx);
                boolean current = target.optBoolean("isEnabled", true);
                target.put("isEnabled", !current);
                arr.put(targetIdx, target);
                prefs.edit().putString(AppWidgetSyncPlugin.KEY_ALARMS, arr.toString()).apply();

                BootReceiver.rescheduleAllClockAlarms(context);
                MainActivity.dispatchJsEvent("alarms-updated");
            }

            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            ComponentName cn = new ComponentName(context, AlarmWidget.class);
            int[] ids = manager.getAppWidgetIds(cn);
            if (ids != null) {
                for (int id : ids) {
                    updateAppWidget(context, manager, id);
                }
            }
            ComponentName clockCn = new ComponentName(context, ClockWidget.class);
            int[] clockIds = manager.getAppWidgetIds(clockCn);
            if (clockIds != null) {
                for (int id : clockIds) {
                    ClockWidget.updateAppWidget(context, manager, id);
                }
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        try {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_alarm);

            int immutableFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                immutableFlags |= PendingIntent.FLAG_IMMUTABLE;
            }

            // Click root opens clock/alarms tab
            Intent openAppIntent = new Intent(context, MainActivity.class);
            openAppIntent.setAction(Intent.ACTION_VIEW);
            openAppIntent.setData(Uri.parse("app://unicodeascii.converter/#clock"));
            openAppIntent.putExtra("route", "clock");
            openAppIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

            PendingIntent openPending = PendingIntent.getActivity(context, 820, openAppIntent, immutableFlags);
            views.setOnClickPendingIntent(R.id.widget_alarm_root, openPending);

            // Toggle button
            Intent toggleIntent = new Intent(context, AlarmWidget.class);
            toggleIntent.setAction(ACTION_TOGGLE_ALARM);
            WidgetSecurityHelper.secureIntent(context, toggleIntent);
            PendingIntent togglePending = PendingIntent.getBroadcast(context, 821, toggleIntent, immutableFlags);
            views.setOnClickPendingIntent(R.id.btn_widget_toggle_alarm_action, togglePending);

            // Read next alarm
            SharedPreferences prefs = context.getSharedPreferences(AppWidgetSyncPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            String alarmsJson = prefs.getString(AppWidgetSyncPlugin.KEY_ALARMS, "[]");

            try {
                JSONArray arr = new JSONArray(alarmsJson);
                int targetIdx = findTargetAlarmIndex(arr);
                if (targetIdx >= 0 && targetIdx < arr.length()) {
                    JSONObject nextAlarm = arr.getJSONObject(targetIdx);
                    String rawTime = nextAlarm.optString("time", "07:00");
                    String time = formatTime12h(rawTime);
                    String label = nextAlarm.optString("label", "Alarm").trim();
                    if (label.isEmpty()) label = "Alarm";
                    String daysFormatted = formatDaysLabel(nextAlarm);
                    boolean isEnabled = nextAlarm.optBoolean("isEnabled", true);

                    views.setTextViewText(R.id.widget_alarm_time_text, time);
                    views.setTextViewText(R.id.widget_alarm_label_text, label + " • " + daysFormatted);

                    if (isEnabled) {
                        views.setTextViewText(R.id.btn_widget_toggle_alarm_action, "ON");
                        views.setTextColor(R.id.btn_widget_toggle_alarm_action, Color.parseColor("#34D399"));
                        views.setTextViewText(R.id.widget_alarm_status_tag, "● Active");
                        views.setTextColor(R.id.widget_alarm_status_tag, Color.parseColor("#34D399"));
                    } else {
                        views.setTextViewText(R.id.btn_widget_toggle_alarm_action, "OFF");
                        views.setTextColor(R.id.btn_widget_toggle_alarm_action, Color.parseColor("#94A3B8"));
                        views.setTextViewText(R.id.widget_alarm_status_tag, "○ Disabled");
                        views.setTextColor(R.id.widget_alarm_status_tag, Color.parseColor("#94A3B8"));
                    }
                } else {
                    views.setTextViewText(R.id.widget_alarm_time_text, "--:--");
                    views.setTextViewText(R.id.widget_alarm_label_text, "No alarms set • Tap to add");
                    views.setTextViewText(R.id.btn_widget_toggle_alarm_action, "+");
                    views.setTextColor(R.id.btn_widget_toggle_alarm_action, Color.parseColor("#F59E0B"));
                    views.setTextViewText(R.id.widget_alarm_status_tag, "Idle");
                    views.setTextColor(R.id.widget_alarm_status_tag, Color.parseColor("#94A3B8"));
                }
            } catch (Exception e) {
                views.setTextViewText(R.id.widget_alarm_time_text, "07:00 AM");
                views.setTextViewText(R.id.widget_alarm_label_text, "Alarms");
            }

            // Apply Theme Customization
            WidgetThemeHelper.applyTheme(
                context,
                views,
                R.id.widget_alarm_root,
                null,
                new int[]{R.id.btn_widget_toggle_alarm_action}
            );

            appWidgetManager.updateAppWidget(appWidgetId, views);
        } catch (Exception ignored) {}
    }
}
